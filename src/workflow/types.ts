import { Edge, Node } from "@xyflow/react";

export type VVariableType = 'number' | 'string' | 'boolean'

export type VInput<T = any> = { type: string; name?: string, showAt: 'inspector' | 'graph' | 'both' | 'none', isReference?: boolean, value?: string | T , defaultValue?: T }

export type VOutput<S extends 'runtime' | 'variable' | 'none'> = { type: string; storage?: S  , showAt: 'inspector' | 'graph' | 'both' | 'none' }

export interface NodeShapeMap {
  'start-node': {},
  'end-node': {},
  'if-node': {
    trueNode?: string
    falseNode?: string,
    inputs: { a: VInput<boolean> }
  },
  'loop-node': {
    bodyNode?: string
    inputs: { count: VInput<number> }
    output: VOutput<'runtime'>
  },
  'break-node': {},
  'continue-node': {},
  'eq-node': {
    valueType?: VVariableType,
    inputs: { a: VInput<any> , b: VInput<any> },
    output: VOutput<'runtime'>,
  },
  'strict-eq-node': {
    valueType?: VVariableType,
    inputs: { a: VInput<any> , b: VInput<any> },
    output: VOutput<'runtime'>,
  },
  'greater-than-node': {
    inputs: { a: VInput<number> , b: VInput<number> },
    output: VOutput<'runtime'>,
  },
  'less-than-node': {
    inputs: { a: VInput<number> , b: VInput<number> },
    output: VOutput<'runtime'>,
  },
  'add-node': {
    inputs: { a: VInput<number>; b: VInput<number> }
    output: VOutput<'runtime'>
  }
  'subtract-node': {
    inputs: { a: VInput<number>; b: VInput<number> }
    output: VOutput<'runtime'>
  }
  'multiply-node': {
    inputs: { a: VInput<number>; b: VInput<number> }
    output: VOutput<'runtime'>
  }
  'divide-node': {
    inputs: { a: VInput<number>; b: VInput<number> }
    output: VOutput<'runtime'>
  }
  'modulus-node': {
    inputs: { a: VInput<number>; b: VInput<number> }
    output: VOutput<'runtime'>
  }
  'convert-to-integer-node': {
    inputs: { a: VInput<string> }
    output: VOutput<'runtime'>
  }
  'convert-to-float-node': {
    inputs: { a: VInput<string> }
    output: VOutput<'runtime'>
  }
  'output-node': {
    inputs: { a: VInput<any> }
    output?: never
  }
  'input-node': {
    inputs: { a: VInput<string> }
    output: VOutput<'runtime'>
  }
  'number-node': {
    inputs: { a: VInput<number> }
    output: VOutput<'runtime'>
  }
  'string-node': {
    inputs: { a: VInput<string> }
    output: VOutput<'runtime'>
  }
  'boolean-node': {
    inputs: { a: VInput<boolean> }
    output: VOutput<'runtime'>
  }
  'create-variable-node': {
    variableType?: VVariableType,
    inputs: {
      a: VInput<any>,
      b: VInput<any>,
    },
    output: VOutput<'variable'>
  },
  'set-variable-node': {
    variableType?: VVariableType,
    inputs: {
      a: VInput<any>,
      b: VInput<any>,
    },
    output: VOutput<'variable'>
  },
  'get-variable-node': {
    variableType?: VVariableType,
    inputs: {
      a: VInput<any>
    },
    output: VOutput<'runtime'>
  }
}

export type VNodeType = keyof NodeShapeMap

// Discriminated union: data's shape depends on `type`
export type VNodeData<T extends VNodeType = VNodeType> = {
  [K in T]: { type: K; name: string , config?: any } & NodeShapeMap[K]
}[T]

// A node that is currently in a workflow
export type WorkflowVNode = Node<VNodeData & {
  nextNode?: string,
  isStartNode?: boolean
  isEndNode?: boolean
}>

export type VNodeExecutorParams<T extends VNodeType> = {
  node: WorkflowVNode
  data?: Extract<VNodeData, { type: T }>,
  runtimeOutputs: Map<string , any>,
  variables: Map<string , any>,
  log: (payload: WorkflowLog) => void
  // dataDependencyGraphMap: Map<string , string>
}

export type WorkflowRunnerProps = {
  nodes: WorkflowVNode[],
  edges: Edge[],
  executors: {
    [K in VNodeType]: (p: VNodeExecutorParams<K>) => any | undefined
  },
}

export type WorkflowRunnerEventsAndDataMap = {
  "error" : Error,
  "build-start" : void,
  "build-end" : { nodes: WorkflowVNode[] , dependencyMap: Map<string , string> },
  "start" : void,
  "end" : void,
  "node-execution-start" : { node: WorkflowVNode , flow: "executionflow" | "dataflow" },
  "node-execution-end" : { node: WorkflowVNode, flow: "executionflow" | "dataflow" },
  "memory-update": { type: 'runtime' | 'variable' , data: Map<string , any> },
  "data-dependecy-resolution-start": { nodeId: string , values: any },
  "data-dependecy-resolution": { nodeId: string , inputKey: string, dependencyArray: string[] }
  "data-dependecy-resolution-end": { nodeId: string , values: any },
  "flow-change": { flow: "executionflow" | "dataflow" }
  "log": WorkflowLog
}


export type Workflow = {
  id: string,
  name: string,
  data: WorkflowData
  createdAt: number
}

export type WorkflowData = {
  nodes: WorkflowVNode[],
  edges: Edge[]
}

export enum WorkflowLogTags {
  INFO = 'INFO',
  ERROR = 'ERROR',
  SUCCESS = 'SUCCESS'
}

export type WorkflowLog<T = any> = {
  tag: WorkflowLogTags,
  text: string
  timestamp: number,
  extras?: T
}
