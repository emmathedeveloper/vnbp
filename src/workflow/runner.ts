import { Edge } from "@xyflow/react";
import { WorkflowRunnerProps, WorkflowVNode, WorkflowRunnerEventsAndDataMap, WorkflowLog } from "./types";
import { dereference, stringToHex } from "@/lib/utils";




export default class WorkflowRunner {

  nodes: WorkflowVNode[]
  edges: Edge[]
  executors: WorkflowRunnerProps['executors']

  #eventMap: Map<string, (data?: any) => void>

  #runtimeOutputs: Map<string, any>

  #variables: Map<string, any>

  #currentFlow: 'executionflow' | 'dataflow' | undefined

  constructor({ nodes, edges, executors }: WorkflowRunnerProps) {
    this.nodes = nodes
    this.edges = edges
    this.executors = executors

    this.#runtimeOutputs = new Map()

    this.#variables = new Map()

    this.#eventMap = new Map()

    this.#currentFlow = undefined
  }

  on<T extends keyof WorkflowRunnerEventsAndDataMap>(
    event: T,
    callback: (data: WorkflowRunnerEventsAndDataMap[T]) => void
  ) {
    const uniqueEvent = `${event}:${Math.floor(Math.random() * 1000000)}`

    this.#eventMap.set(uniqueEvent, callback)

    return () => this.#eventMap.delete(uniqueEvent)
  }

  #emit<T extends keyof WorkflowRunnerEventsAndDataMap>(
    event: T,
    payload?: WorkflowRunnerEventsAndDataMap[T]
  ) {
    for (const key of [...this.#eventMap.keys()]) {
      if (key.startsWith(`${event}:`)) {
        this.#eventMap.get(key)?.(payload)
      }
    }
  }

  async run() {

    this.clearMemory()

    const startNode = this.nodes.find(n => n.data.isStartNode)

    if (!startNode) {
      this.#emit('error', new Error("No start node found"))
      return
    }

    this.#emit("build-start")

    const { nodes: buildNodes, dependencyMap } = this.#buildWorkflow(this.nodes, this.edges)

    this.#emit("build-end", { nodes: buildNodes, dependencyMap })

    this.#emit("start")
    await this.#executeNode(
      startNode.id,
      buildNodes,
      this.#runtimeOutputs,
      this.#variables,
      dependencyMap,
      'executionflow',
    )

    this.#emit('end')
  }

  clearMemory() {
    this.#runtimeOutputs.clear()
    this.#variables.clear()
  }

  #log(payload: WorkflowLog) {
    this.#emit("log", payload)
  }

  #buildWorkflow(nds: WorkflowVNode[], eds: Edge[]) {

    const [nodes, edges] = [dereference<WorkflowVNode[]>(nds), dereference<Edge[]>(eds)]

    //This graph is a map of nodes to all other nodes that they depend on to get their inputs
    const nodeDataDependencyGraph: Map<string, string> = new Map()

    //Sort out execution flow
    for (const node of nodes) {
      let found = edges.find(e => e.sourceHandle == `${node.id}:flow:out`)

      if (found) node.data.nextNode = found.target
    }

    //Sort out data flow
    for (const edge of edges) {
      if (edge.targetHandle && edge.sourceHandle && edge.targetHandle?.includes(':input:')) {

        const [fromNodeId] = edge.sourceHandle.split(':')

        const [toNodeId, _, inputKey] = edge.targetHandle.split(':')

        const toNode = nodes.find(n => n.id == toNodeId)

        if (toNode && 'inputs' in toNode.data && edge.sourceHandle) {
          toNode.data.inputs[inputKey as 'a'].isReference = true
          toNode.data.inputs[inputKey as 'a'].value = fromNodeId

          //Update dependency graph
          nodeDataDependencyGraph.set(`${toNodeId}:${inputKey}`, fromNodeId)
        }
      }
    }

    return { nodes, dependencyMap: nodeDataDependencyGraph }
  }

  async #executeNode(
    nodeId: string,
    nodes: WorkflowVNode[],
    runtimeOutputs: Map<string, any>,
    variables: Map<string, any>,
    dataDependencyMap: Map<string, string>,
    executionType: 'dataflow' | 'executionflow',
    onNodeEnter?: (node: WorkflowVNode, mode: string) => void
  ) {

    await new Promise(res => setTimeout(res, 1000))

    if (executionType != this.#currentFlow) {
      this.#emit("flow-change", { flow: executionType })
      this.#currentFlow = executionType
    }

    //find node
    const node = nodes.find(n => n.id == nodeId)

    if (!node) return

    this.#emit("node-execution-start", { node, flow: executionType })

    //check inputs of node. if no input, just execute and go to next node if any
    if (!('inputs' in node.data)) {

      //Execute node
      const data = this.executors[node.data.type]({ node, variables, runtimeOutputs, log: this.#log.bind(this) })

      //Store output data
      if (data && 'output' in node.data) {
        const storage = node.data.output.storage
        storage == 'runtime' ? runtimeOutputs.set(stringToHex(node.id), data) : variables.set(stringToHex(node.id), data)

        this.#emit("memory-update", {
          type: storage || 'runtime',
          data: storage == 'runtime' ? runtimeOutputs : variables
        })
      }

      this.#emit("node-execution-end", { node, flow: executionType })

      //Move to the next node if it exists and the flow is in execution mode
      if (executionType == 'executionflow' && node.data.nextNode) {
        await this.#executeNode(
          node.data.nextNode,
          nodes,
          runtimeOutputs,
          variables,
          dataDependencyMap,
          executionType,
          onNodeEnter
        )
      }

      return

    } else {

      let inputs = node.data.inputs

      this.#emit("data-dependecy-resolution-start", { nodeId: node.id, values: inputs })

      //Resolve data dependencies
      for await (const [name, payload] of Object.entries(inputs)) {

        //Check if that particular input is a reference to data in memory
        if (!payload.isReference) continue

        //Check if the value has already been saved in memory
        const storedValue = runtimeOutputs.get(stringToHex(payload.value)) ?? variables.get(stringToHex(payload.value))

        if (storedValue != undefined) continue

        const dependencyArray: string[] = []

        this.#populateDependencyArray(`${node.id}:${name}`, nodes, dataDependencyMap, dependencyArray)

        this.#emit('data-dependecy-resolution',
          { nodeId: node.id, inputKey: name, dependencyArray }
        )

        for (const nodeId of dependencyArray) {
          await this.#executeNode(
            nodeId,
            nodes,
            runtimeOutputs,
            variables,
            dataDependencyMap,
            'dataflow',
            onNodeEnter,
          )
        }
      }

      if (node.data.type == 'if-node') console.log(inputs)

      //After dependency graph has been resolved get inputs and executed node
      inputs = Object.entries(inputs).reduce((prev, [key, payload]) => {
        prev[key] = {
          ...payload,
          value: payload.isReference ? runtimeOutputs.get(stringToHex(payload.value)) ?? variables.get(stringToHex(payload.value)) : payload.value
        }
        return prev
      }, {} as any)

      this.#emit('data-dependecy-resolution-end', { nodeId: node.id, values: inputs })

      //Execute node
      const data = this.executors[node.data.type]({
        node,
        variables,
        runtimeOutputs,
        data: { ...node.data, inputs } as any,
        log: this.#log.bind(this),
      })

      //If node is if-node, it doesn't have to store any output so execution logic is different
      if (node.data.type == 'if-node') {

        this.#emit("node-execution-end", { node, flow: executionType })

        //Move to the next node if it exists and the flow is in execution mode
        if (executionType == 'executionflow' && data) {
          await this.#executeNode(
            data,
            nodes,
            runtimeOutputs,
            variables,
            dataDependencyMap,
            executionType,
            onNodeEnter
          )
        }

        return

      } else {
        //Store output data
        if ('output' in node.data) {
          const storage = node.data.output?.storage
          // storage == 'runtime' ? runtimeOutputs.set(stringToHex(node.id), data) : variables.set(stringToHex(node.id), data)

          if (storage == 'runtime') {
            runtimeOutputs.set(stringToHex(node.id), data)
          }

          this.#emit("memory-update", {
            type: storage || 'runtime',
            data: storage == 'runtime' ? runtimeOutputs : variables
          })
        }
      }



      this.#emit("node-execution-end", { node, flow: executionType })

      //Move to the next node if it exists and the flow is in execution mode
      if (executionType == 'executionflow' && node.data.nextNode) {
        await this.#executeNode(
          node.data.nextNode,
          nodes,
          runtimeOutputs,
          variables,
          dataDependencyMap,
          executionType,
          onNodeEnter
        )
      }
    }
  }

  #populateDependencyArray(
    startKey: string,
    nodes: WorkflowVNode[],
    dependencyMap: Map<string, string>,
    dependencyArray: string[]
  ) {
    const nodeId = dependencyMap.get(startKey)

    if (nodeId) {

      const node = nodes.find(n => n.id == nodeId)

      if (!node) return

      dependencyArray.unshift(nodeId)

      if ('inputs' in node.data) {
        for (const [name, payload] of Object.entries(node.data.inputs)) {
          if (!payload.isReference) continue

          this.#populateDependencyArray(`${node.id}:${name}`, nodes, dependencyMap, dependencyArray)
        }
      }

    }
  }
}
