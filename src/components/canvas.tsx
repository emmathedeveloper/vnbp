import { addEdge, applyEdgeChanges, applyNodeChanges, Connection, Edge, EdgeChange, ReactFlow, useKeyPress, useReactFlow } from "@xyflow/react";
import { DragEvent, useCallback, useEffect } from "react";
import nodeTypes, { edgeTypes } from "@/components/reactflow/node-types";
import { executionLogsStore, currentWorkflowStore, workflowExecutionStateStore } from "@/lib/store";
import { useSelector } from "@tanstack/react-store";
import { useWorkflowRunner } from "./workflow-runner-provider";
import { defaultNodes } from "@/workflow/default-nodes";
import { VNodeType, WorkflowLogTags, WorkflowVNode } from "@/workflow/types";
import { useDuplicateSelection } from "@/hooks/useDuplicateNodes";

const syncWorkflowNodes = (nodes: WorkflowVNode[], edges: Edge[]) => {
  return nodes.map((node) => {
    if (!('inputs' in node.data)) return node;

    const inputs = Object.fromEntries(
      Object.entries(node.data.inputs ?? {}).map(([inputKey, input]) => {
        const targetHandle = `${node.id}:input:${inputKey}:${input.type}`;
        const connectedEdge = edges.find(
          (edge) => edge.target === node.id && edge.targetHandle === targetHandle
        );
        const isReference = !!connectedEdge;

        return [
          inputKey,
          {
            ...input,
            isReference,
            value: isReference
              ? connectedEdge.source
              : input.isReference
                ? undefined
                : input.value,
          },
        ];
      })
    );

    //Sync If Node state
    const ifNodes = {} as any

    const isIfNode = node.data.type == 'if-node'

    if (isIfNode) {
      const falseHandleId = `${node.id}:false:flow:out`
      const falseEdge = edges.find(e => e.sourceHandle == falseHandleId && e.targetHandle)
      const trueHandleId = `${node.id}:true:flow:out`
      const trueEdge = edges.find(e => e.sourceHandle == trueHandleId && e.targetHandle)

      if (falseEdge) {
        ifNodes.falseNode = falseEdge.targetHandle?.split(':')[0]
      } else {
        ifNodes.falseNode = undefined
      }

      if (trueEdge) {
        ifNodes.trueNode = trueEdge.targetHandle?.split(':')[0]
      } else {
        ifNodes.trueNode = undefined
      }
    }

    return {
      ...node,
      data: {
        ...node.data,
        ...(isIfNode ? ifNodes : {}),
        inputs,
      },
    };
  });
};

export default function Canvas() {

  const currentWorkflowData = useSelector(currentWorkflowStore , s => s?.data)

  const { runner } = useWorkflowRunner()

  const { screenToFlowPosition } = useReactFlow()

  const onNodesChange = useCallback((changes: any[]) => {
    currentWorkflowStore.setState(prev => (!prev ? null : {
      ...prev,
      data: {
        ...prev.data,
        nodes: applyNodeChanges(changes, prev.data.nodes)
      }
    }))
  }, [])

  const onEdgesChange = useCallback((changes: EdgeChange[]) => {
    currentWorkflowStore.setState(prev => {

      if(!prev) return prev

      const nextEdges = applyEdgeChanges(changes, prev.data.edges);

      return {
        ...prev,
        data: {
          edges: nextEdges,
          nodes: syncWorkflowNodes(prev.data.nodes, nextEdges) as WorkflowVNode[],
        }
      };
    })
  }, [])

  const onConnect = useCallback(
    (connection: Connection) => {
      currentWorkflowStore.setState((prev) => {

        if(!prev) return prev

        const filtered = prev.data.edges.filter(
          (edge) =>
            !(edge.source === connection.source && edge.sourceHandle === connection.sourceHandle) &&
            !(edge.target === connection.target && edge.targetHandle === connection.targetHandle && !edge.targetHandle?.includes(':flow:'))
        );

        const nextEdges = addEdge({
          ...connection,
          type: 'custom-edge',
        }, filtered);

        return {
          ...prev,
          data: {
            ...prev.data,
            edges: nextEdges,
            nodes: syncWorkflowNodes(prev.data.nodes, nextEdges) as WorkflowVNode[],
          }
        };
      });
    },
    []
  )

  const isValidConnection = (connection: Connection | Edge) => {

    const testList: boolean[] = []

    const sourceIsTarget = connection.source == connection.target

    if (connection.sourceHandle && connection.targetHandle) {

      //Execution flow check
      if (connection.sourceHandle.includes(':flow:') || connection.targetHandle.includes(':flow:')) {
        testList.push(
          connection.sourceHandle.includes('flow:out') && connection.targetHandle.includes(':flow:')
        )
      }

      // Data type check
      if (
        connection.sourceHandle.includes(':output:') || connection.targetHandle.includes(':input:')
      ) {
        const [outputType, inputType] = [
          connection.sourceHandle.split(':')[2] as string,
          connection.targetHandle.split(':')[3] as string,
        ]

        testList.push(outputType == inputType || inputType == 'any' || outputType == 'any')
      }
    }
    return [...testList, !sourceIsTarget].every(t => t)
  };

  const onDragOver = useCallback((event: DragEvent) => {
    event.preventDefault();
    event.dataTransfer.dropEffect = 'move';
  }, []);

  const onDrop = useCallback(
    (event: DragEvent) => {

      const c = currentWorkflowStore.state

      if(!c) return

      event.preventDefault();

      const type = event.dataTransfer.getData('application/reactflow') as VNodeType;

      if (!type) return;

      //We can only have one start and end node
      if ((type == 'start-node' || type == 'end-node') && c.data.nodes.find(n => n.data.type == type)) return

      const found = defaultNodes.find(n => n.data.type == type)

      if (!found) return

      // Convert screen coords to flow coords (accounts for zoom/pan)
      const position = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const newNode = {
        id: `n${(new Date()).getTime()}`,
        position,
        ...found,
      };

      currentWorkflowStore.setState(prev => {

        if(!prev) return prev

        return {
          ...prev,
          data: {
            ...prev.data,
            nodes: [...prev.data.nodes, newNode],
          }
        };
      });
    },
    [screenToFlowPosition, currentWorkflowData]
  );

  const listenToRunner = async () => {

    runner.current?.on('error', e => {
      const message = e?.message ?? 'Unknown workflow error'
      executionLogsStore.setState(prev => ({
        logs: [...prev.logs, {
          tag: WorkflowLogTags.ERROR,
          text: message,
          timestamp: Date.now(),
          extras: e,
        }]
      }))
      console.log(message)
    })

    runner.current?.on('start', _ => {
      executionLogsStore.setState(() => ({ logs: [] }))
      workflowExecutionStateStore.setState(prev => ({ ...prev, isExecuting: true }))
    })

    runner.current?.on('log', payload => {
      executionLogsStore.setState(prev => ({
        logs: [...prev.logs, payload]
      }))
    })

    runner.current?.on('node-execution-start', ({ node }) => {
      workflowExecutionStateStore.setState(prev => ({ ...prev, currentNodeId: node.id }))
    })

    runner.current?.on('end', _ => {
      workflowExecutionStateStore.setState(prev => ({ ...prev, currentNodeId: null, isExecuting: false }))
    })
  }

  const duplicate = useDuplicateSelection();
  const ctrlD = useKeyPress(['Meta+d', 'Control+d']);

  useEffect(() => {
    if (ctrlD) duplicate();
  }, [ctrlD, duplicate]);


  useEffect(() => {
    listenToRunner()
  }, [runner.current])

  useEffect(() => {
    const sub = currentWorkflowStore.subscribe((s) => {
      localStorage.setItem('workflow', JSON.stringify(s))
    })

    return sub.unsubscribe
  }, [])

  if(!currentWorkflowData) return

  return (
    <div className="size-full">
      <ReactFlow
        fitView
        colorMode="dark"
        nodes={currentWorkflowData.nodes}
        edges={currentWorkflowData.edges}
        nodeTypes={nodeTypes}
        edgeTypes={edgeTypes}
        isValidConnection={isValidConnection}
        onNodesChange={onNodesChange}
        onEdgesChange={onEdgesChange}
        onConnect={onConnect}
        onDragOver={onDragOver}
        onDrop={onDrop}
        multiSelectionKeyCode={'Shift'}
        deleteKeyCode={['Delete', 'x']}
      />
    </div>
  )
}
