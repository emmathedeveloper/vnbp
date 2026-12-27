import { addEdge, applyEdgeChanges, applyNodeChanges, Connection, Edge, EdgeChange, ReactFlow, useKeyPress, useReactFlow } from "@xyflow/react";
import { DragEvent, useCallback, useEffect } from "react";
import nodeTypes, { edgeTypes } from "@/components/reactflow/node-types";
import { executionLogsStore, currentWorkflowStore, workflowExecutionStateStore } from "@/lib/store";
import { useSelector } from "@tanstack/react-store";
import { useWorkflowRunner } from "./workflow-runner-provider";
import { defaultNodes } from "@/workflow/default-nodes";
import { VNodeType, WorkflowLogTags, WorkflowVNode } from "@/workflow/types";
import { useDuplicateSelection } from "@/hooks/useDuplicateNodes";
import { toast } from "sonner";

const TYPE_EXAMPLES: Record<string, string> = {
  number: "e.g. 42",
  string: 'e.g. "hello"',
  boolean: "e.g. true or false",
};

const describeType = (type: string) =>
  TYPE_EXAMPLES[type] ? `${type} (${TYPE_EXAMPLES[type]})` : type;

const getConnectionValidationError = (
  connection: Connection | Edge,
  nodes: WorkflowVNode[]
): string | null => {
  if (connection.source === connection.target) {
    return "You can't connect a node to itself.";
  }

  const { sourceHandle, targetHandle } = connection;
  if (!sourceHandle || !targetHandle) return null;

  const sourceIsFlow = sourceHandle.includes(":flow:");
  const targetIsFlow = targetHandle.includes(":flow:");
  const sourceIsData = sourceHandle.includes(":output:");
  const targetIsData = targetHandle.includes(":input:");

  if ((sourceIsFlow && targetIsData) || (sourceIsData && targetIsFlow)) {
    return "Flow handles (top/bottom) can only connect to other flow handles, not data inputs or outputs.";
  }

  if (sourceIsFlow || targetIsFlow) {
    if (!sourceHandle.includes("flow:out") || !targetHandle.includes(":flow:in")) {
      return "Connect an outgoing flow handle (bottom) to an incoming flow handle (top).";
    }
    return null;
  }

  if (sourceIsData && targetIsData) {
    const outputType = sourceHandle.split(":")[2];
    const inputType = targetHandle.split(":")[3];

    if (outputType === "untyped") {
      const sourceNode = nodes.find((n) => n.id === connection.source);
      if (sourceNode?.data.type === "create-variable-node") {
        return "Choose a type (number, string, or boolean) for this variable in the Inspector before connecting it.";
      }
      return "Select a typed variable in the Inspector before connecting this node.";
    }

    if (inputType === "untyped") {
      const targetNode = nodes.find((n) => n.id === connection.target);
      if (targetNode?.data.type === "create-variable-node") {
        return "Choose a type (number, string, or boolean) for this variable in the Inspector before connecting a value to it.";
      }
      if (targetNode?.data.type === "strict-eq-node") {
        return "Choose a compare type (number, string, or boolean) for this eq node in the Inspector before connecting a value to it.";
      }
      return "Select a typed variable in the Inspector before connecting a value to this node.";
    }

    if (outputType !== inputType && inputType !== "any" && outputType !== "any") {
      return `Can't connect a ${describeType(outputType)} to a ${describeType(inputType)} input. Both sides need to use the same type.`;
    }
  }

  return null;
};

const DEFAULT_LOOP_WIDTH = 420;
const DEFAULT_LOOP_HEIGHT = 260;

const getNodeSize = (node: WorkflowVNode) => {
  const width =
    node.measured?.width ??
    (typeof node.style?.width === 'number' ? node.style.width : undefined) ??
    node.width ??
    (node.data.type === 'loop-node' ? DEFAULT_LOOP_WIDTH : 120);
  const height =
    node.measured?.height ??
    (typeof node.style?.height === 'number' ? node.style.height : undefined) ??
    node.height ??
    (node.data.type === 'loop-node' ? DEFAULT_LOOP_HEIGHT : 80);

  return { width, height };
};

const getAbsolutePosition = (node: WorkflowVNode, nodes: WorkflowVNode[]) => {
  let x = node.position.x;
  let y = node.position.y;
  let currentParentId = node.parentId;
  const visited = new Set<string>([node.id]);

  while (currentParentId && !visited.has(currentParentId)) {
    visited.add(currentParentId);
    const parent = nodes.find((n) => n.id === currentParentId);
    if (!parent) break;
    x += parent.position.x;
    y += parent.position.y;
    currentParentId = parent.parentId;
  }

  return { x, y };
};

const isDescendantOf = (candidateId: string, ancestorId: string, nodes: WorkflowVNode[]) => {
  let current = nodes.find((n) => n.id === candidateId);
  const visited = new Set<string>();

  while (current?.parentId && !visited.has(current.parentId)) {
    if (current.parentId === ancestorId) return true;
    visited.add(current.parentId);
    current = nodes.find((n) => n.id === current?.parentId);
  }

  return false;
};

const sortNodesParentFirst = (nodes: WorkflowVNode[]) => {
  const byId = new Map(nodes.map((n) => [n.id, n]));
  const depthCache = new Map<string, number>();

  const getDepth = (node: WorkflowVNode, visiting = new Set<string>()): number => {
    if (depthCache.has(node.id)) return depthCache.get(node.id)!;
    if (!node.parentId || visiting.has(node.id)) {
      depthCache.set(node.id, 0);
      return 0;
    }
    const parent = byId.get(node.parentId);
    if (!parent) {
      depthCache.set(node.id, 0);
      return 0;
    }
    visiting.add(node.id);
    const depth = 1 + getDepth(parent, visiting);
    depthCache.set(node.id, depth);
    return depth;
  };

  return [...nodes].sort((a, b) => getDepth(a) - getDepth(b));
};

const findContainingLoopNode = (
  point: { x: number; y: number },
  nodes: WorkflowVNode[],
  excludeNodeId?: string
) => {
  const candidates = nodes.filter((n) => {
    if (n.data.type !== 'loop-node') return false;
    if (excludeNodeId && (n.id === excludeNodeId || isDescendantOf(n.id, excludeNodeId, nodes))) {
      return false;
    }
    const abs = getAbsolutePosition(n, nodes);
    const { width, height } = getNodeSize(n);
    return (
      point.x >= abs.x &&
      point.x <= abs.x + width &&
      point.y >= abs.y &&
      point.y <= abs.y + height
    );
  });

  if (candidates.length === 0) return undefined;

  // Prefer the deepest / smallest containing loop when loops are nested
  return candidates.sort((a, b) => {
    const sizeA = getNodeSize(a);
    const sizeB = getNodeSize(b);
    return sizeA.width * sizeA.height - sizeB.width * sizeB.height;
  })[0];
};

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

    //Sync Loop Node state
    const loopNodes = {} as { bodyNode?: string }
    const isLoopNode = node.data.type == 'loop-node'

    if (isLoopNode) {
      const bodyHandleId = `${node.id}:body:flow:out`
      const bodyEdge = edges.find(e => e.sourceHandle == bodyHandleId && e.targetHandle)
      loopNodes.bodyNode = bodyEdge ? bodyEdge.targetHandle?.split(':')[0] : undefined
    }

    return {
      ...node,
      data: {
        ...node.data,
        ...(isIfNode ? ifNodes : {}),
        ...(isLoopNode ? loopNodes : {}),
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
    currentWorkflowStore.setState(prev => {
      if (!prev) return null

      const removedIds = new Set(
        changes.filter(c => c.type === 'remove').map(c => c.id)
      )

      const unparented = removedIds.size > 0
        ? prev.data.nodes.map(node => {
            if (!node.parentId || !removedIds.has(node.parentId)) return node
            return {
              ...node,
              parentId: undefined,
              position: getAbsolutePosition(node, prev.data.nodes),
            }
          })
        : prev.data.nodes

      return {
        ...prev,
        data: {
          ...prev.data,
          nodes: sortNodesParentFirst(applyNodeChanges(changes, unparented))
        }
      }
    })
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
      const nodes = currentWorkflowStore.state?.data.nodes ?? [];
      const validationError = getConnectionValidationError(connection, nodes);
      if (validationError) {
        toast.error(validationError);
        return;
      }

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

  // Allow drops through to onConnect so incompatible type attempts show a clear error toast
  const isValidConnection = () => true;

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
      const flowPosition = screenToFlowPosition({
        x: event.clientX,
        y: event.clientY,
      });

      const canBeChild = type !== 'start-node' && type !== 'end-node';
      const parentLoop = canBeChild
        ? findContainingLoopNode(flowPosition, c.data.nodes)
        : undefined;

      const position = parentLoop
        ? (() => {
            const parentAbs = getAbsolutePosition(parentLoop, c.data.nodes);
            return {
              x: flowPosition.x - parentAbs.x,
              y: flowPosition.y - parentAbs.y,
            };
          })()
        : flowPosition;

      const newNode: WorkflowVNode = {
        id: `n${(new Date()).getTime()}`,
        position,
        ...(parentLoop ? { parentId: parentLoop.id } : {}),
        ...found,
      };

      currentWorkflowStore.setState(prev => {

        if(!prev) return prev

        return {
          ...prev,
          data: {
            ...prev.data,
            nodes: sortNodesParentFirst([...prev.data.nodes, newNode]),
          }
        };
      });
    },
    [screenToFlowPosition, currentWorkflowData]
  );

  const onNodeDragStop = useCallback((_event: any, draggedNode: WorkflowVNode) => {
    if (draggedNode.data.type === 'start-node' || draggedNode.data.type === 'end-node') {
      return;
    }

    currentWorkflowStore.setState(prev => {
      if (!prev) return prev;

      const nodes = prev.data.nodes;
      const current = nodes.find(n => n.id === draggedNode.id);
      if (!current) return prev;

      const absPos = getAbsolutePosition(current, nodes);
      const { width, height } = getNodeSize(current);
      const center = { x: absPos.x + width / 2, y: absPos.y + height / 2 };

      const targetLoop = findContainingLoopNode(center, nodes, current.id);
      const nextParentId = targetLoop?.id;

      if (current.parentId === nextParentId) return prev;

      const nextPosition = targetLoop
        ? (() => {
            const parentAbs = getAbsolutePosition(targetLoop, nodes);
            return {
              x: absPos.x - parentAbs.x,
              y: absPos.y - parentAbs.y,
            };
          })()
        : absPos;

      const updatedNodes = nodes.map(n =>
        n.id === current.id
          ? { ...n, parentId: nextParentId, position: nextPosition }
          : n
      );

      return {
        ...prev,
        data: {
          ...prev.data,
          nodes: sortNodesParentFirst(updatedNodes),
        },
      };
    });
  }, []);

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
        onNodeDragStop={onNodeDragStop}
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
