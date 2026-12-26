import { WorkflowVNode } from "./types";


export const defaultNodes: Omit<WorkflowVNode , 'id' | 'position'>[] = [
  {
    type: 'custom-node',
    deletable: false,
    data: {
      type: 'start-node',
      name: 'start',
      isStartNode: true
    },
  },
  {
    type: 'custom-node',
    deletable: false,
    data: {
      type: 'end-node',
      name: 'end',
      isEndNode: true
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'add-node',
      name: 'add',
      inputs: {
        a: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
        b: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
      },
      output: { type: 'number' , storage: 'runtime' , showAt: 'both' },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'subtract-node',
      name: 'subtract',
      inputs: {
        a: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
        b: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
      },
      output: { type: 'number' , storage: 'runtime' , showAt: 'both' },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'divide-node',
      name: 'divide',
      inputs: {
        a: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
        b: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
      },
      output: { type: 'number' , storage: 'runtime' , showAt: 'both' },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'multiply-node',
      name: 'multiply',
      inputs: {
        a: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
        b: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
      },
      output: { type: 'number' , storage: 'runtime' , showAt: 'both' },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'modulus-node',
      name: 'modulus',
      inputs: {
        a: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
        b: { type: 'number', value: 0 , showAt: 'both' , defaultValue: 0 },
      },
      output: { type: 'number' , storage: 'runtime' , showAt: 'both' },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'convert-to-integer-node',
      name: 'to integer',
      inputs: { a: { type: 'string', value: '0' , showAt: 'both' } },
      output: { type: 'number' , storage: 'runtime' , showAt: 'graph' },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'convert-to-float-node',
      name: 'to float',
      inputs: { a: { type: 'string', value: '0' , showAt: 'both' } },
      output: { type: 'number' , storage: 'runtime' , showAt: 'graph' },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'output-node',
      name: 'print',
      inputs: { a: { type: 'any' , name: 'text' , showAt: 'both' } },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'input-node',
      name: 'input',
      inputs: {
        a: { type: 'string' , showAt: 'inspector' , name: 'prompt' }
      },
      output: { type: 'string' , storage: 'runtime' , showAt: 'graph' },
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'if-node',
      name: 'if',
      inputs: {
        a: { type: 'boolean' , showAt: 'both' }
      }
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'create-variable-node',
      name: 'create var',
      inputs: {
        a: { type: 'any', name: 'variable name', showAt: 'inspector' },
        b: { type: 'any' , name: 'value' , showAt: 'both' }
      },
      output: { type: 'any' , storage: 'variable', showAt: 'none' }
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'set-variable-node',
      name: 'set var',
      inputs: {
        a: { type: 'any' , name: 'variable name' , showAt: 'inspector' },
        b: { type: 'any' , name: 'value', showAt: 'graph' },
      },
      output: { type: 'any' , storage: 'variable', showAt: 'none' }
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'get-variable-node',
      name: 'get var',
      inputs: {
        a: { type: 'any' , name: 'variable name' , showAt: 'inspector' }
      },
      output: { type: 'any' , storage: 'runtime' , showAt: 'graph' }
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'strict-eq-node',
      name: 'eq',
      inputs: {
        a: { type: 'any' , name: 'first' , showAt: 'both' },
        b: { type: 'any' , name: 'second' , showAt: 'both' },
      },
      output: { type: 'boolean' , storage: 'runtime' , showAt: 'graph' }
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'greater-than-node',
      name: 'greater than',
      inputs: {
        a: { type: 'number' , name: 'first' , showAt: 'both' },
        b: { type: 'number' , name: 'second' , showAt: 'both' },
      },
      output: { type: 'boolean' , storage: 'runtime' , showAt: 'graph' }
    },
  },
  {
    type: 'custom-node',
    data: {
      type: 'less-than-node',
      name: 'less than',
      inputs: {
        a: { type: 'number' , name: 'first' , showAt: 'both' },
        b: { type: 'number' , name: 'second' , showAt: 'both' },
      },
      output: { type: 'boolean' , storage: 'runtime' , showAt: 'graph' }
    },
  },
]
