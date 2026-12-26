import { Edge } from "@xyflow/react";
import { NodeShapeMap, VNodeType, WorkflowVNode } from "./types";
import { dereference, stringToHex } from "@/lib/utils";

export type SupportedLanguages = 'python' | 'javascript'

export const CODE_WRAPPER: Record<SupportedLanguages, (data: { code: string, imports: string , preloads: string }) => string> = {
    javascript: ({ code , imports , preloads }) => `

    ${imports}

    ${preloads}

    async function MyProgram(){
        ${code}
    }

    MyProgram()
    `,
    python: ({ code , imports }) => `
    ${imports}

    ${code}
    `
}

export const PRELOAD_CODE: {
    [T in VNodeType]: Record<SupportedLanguages, { imports?: string, functions?: string }>
} = {
    "input-node" : {
        javascript: {
            imports: `
            import readline from 'node:readline/promises';
            `,
            functions: `
export async function input(prompt: string): Promise<string> {
  const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    return await rl.question(prompt);
  } finally {
    rl.close();
  }
}
            `
        }
    }
}

export const CODE_GENERATOR: {
    [T in VNodeType]: Record<SupportedLanguages, (data: NodeShapeMap[T]) => string>
} = {
    'convert-to-float-node': {
        python: (data) => `float("${data.inputs.a.value}")`,
        javascript: (data) => `parseFloat("${data.inputs.a.value}")`,
    },
    'convert-to-integer-node': {
        python: (data) => `int(${data.inputs.a.isReference ? `${data.inputs.a.value}` : `"${data.inputs.a.value}"`})`,
        javascript: (data) => `parseInt(${data.inputs.a.isReference ? `${data.inputs.a.value}` : `"${data.inputs.a.value}"`})`,
    },
    'create-variable-node': {
        python: (data) => `${data.inputs.a.value} = ${data.inputs.b.value}`,
        javascript: (data) => `let ${data.inputs.a.value} = ${data.inputs.b.value}`,
    },
    'set-variable-node': {
        python: (data) => `${data.inputs.a.value} = ${data.inputs.b.value}`,
        javascript: (data) => `let ${data.inputs.a.value} = ${data.inputs.b.value}`,
    },
    'get-variable-node': {
        python: (data) => `${data.inputs.a.value}`,
        javascript: (data) => `${data.inputs.a.value}`,
    },
    'output-node': {
        python: (data) => `print(${data.inputs.a.isReference ? `${data.inputs.a.value}` : `"${data.inputs.a.value}"`})`,
        javascript: (data) => `console.log(${data.inputs.a.isReference ? `${data.inputs.a.value}` : `"${data.inputs.a.value}"`})`,
    },
    "add-node" : {
        python: (data) => `${data.inputs.a.value} + ${data.inputs.b.value}`,
        javascript: (data) => `${data.inputs.a.value} + ${data.inputs.b.value}`,
    },
    "subtract-node" : {
        python: (data) => `${data.inputs.a.value} - ${data.inputs.b.value}`,
        javascript: (data) => `${data.inputs.a.value} - ${data.inputs.b.value}`,
    },
    "multiply-node" : {
        python: (data) => `${data.inputs.a.value} * ${data.inputs.b.value}`,
        javascript: (data) => `${data.inputs.a.value} * ${data.inputs.b.value}`,
    },
    "divide-node" : {
        python: (data) => `${data.inputs.a.value} / ${data.inputs.b.value}`,
        javascript: (data) => `${data.inputs.a.value} / ${data.inputs.b.value}`,
    },
    "modulus-node" : {
        python: (data) => `${data.inputs.a.value} % ${data.inputs.b.value}`,
        javascript: (data) => `${data.inputs.a.value} % ${data.inputs.b.value}`,
    },
    "strict-eq-node" : {        
        python: (data) => `${data.inputs.a.value} == ${data.inputs.b.value}`,
        javascript: (data) => `${data.inputs.a.value} === ${data.inputs.b.value}`,
    },
    "greater-than-node" : {        
        python: (data) => `${data.inputs.a.value} > ${data.inputs.b.value}`,
        javascript: (data) => `${data.inputs.a.value} > ${data.inputs.b.value}`,
    },
    "less-than-node" : {        
        python: (data) => `${data.inputs.a.value} < ${data.inputs.b.value}`,
        javascript: (data) => `${data.inputs.a.value} < ${data.inputs.b.value}`,
    },
    "input-node": {        
        python: (data) => `input("${data.inputs.a.value}")`,
        javascript: (data) => `await input("${data.inputs.a.value}")`,
    },
    "if-node": {        
        python: (data) => {

            return `
if ${data.inputs.a.value}:
    ${data.trueNode ? stringToHex(`addr:${data.trueNode}`) : 'pass'}
else:
    ${data.falseNode ? stringToHex(`addr:${data.falseNode}`) : 'pass'}
            `
        },
        javascript: (data) => {

            return `
if (${data.inputs.a.value}){
    ${data.trueNode ? stringToHex(`addr:${data.trueNode}`) : ''}
} else {
    ${data.falseNode ? stringToHex(`addr:${data.falseNode}`) : ''}
}
            `
        },
    },
    "end-node": {
        python: () => ``,
        javascript: () => ``,
    },
    "start-node": {
        python: () => ``,
        javascript: () => ``,
    },
    "eq-node": {
        python: () => ``,
        javascript: () => ``,
    }
}

export class CodeGenerator {

    constructor() {

    }

    generate(lang: SupportedLanguages , nodes: WorkflowVNode[], edges: Edge[]) {
        const startNode = nodes.find(n => n.data.isStartNode)

        if (!startNode) throw new Error("Start node is required")

        const generated = {
            imports: '',
            functions: '',
            code: ''
        }
        
        //Map all the dependencies (referenced inputs and all)
        const { nodes: mappedNodes } = this.#buildWorkflow(nodes, edges)

        //Create a unique hex identifier for each block and also replace referenced values with their hex equivalent
        const blocks = {} as {[x: string] : { node: WorkflowVNode , code: string, address: string }}

        mappedNodes.forEach(n => {

            if(PRELOAD_CODE[n.data.type]?.[lang]){
                let { [lang]: { imports , functions } } = PRELOAD_CODE[n.data.type]
    
                if(imports && !generated.imports.includes(imports)) generated.imports += imports
    
                if(functions && !generated.functions.includes(functions)) generated.functions += functions
            }

            let parsedData = {...n.data}
            
            if('inputs' in parsedData){
                for(const [key , payload] of Object.entries(parsedData.inputs)) {
                    if(payload.isReference){
                        //@ts-ignore
                        parsedData = {
                            ...parsedData,
                            //@ts-ignore
                            inputs: {
                                //@ts-ignore
                                ...parsedData.inputs,
                                [key]: {
                                    //@ts-ignore
                                    ...parsedData.inputs[key] , 
                                    value: `${stringToHex(`addr:${payload.value}`)}`
                                }
                            }
                        }
                    }
                }
            }

            blocks[n.id] = { node: n , address: stringToHex(`addr:${n.id}`) , code: CODE_GENERATOR[n.data.type]?.[lang](parsedData as any) }
        })

        //Populate an execution flow list which will be used to get the order of execution for the program
        const executionFlowList: { 
            id: string,
            type: VNodeType , 
            data: { nextNode?: string , trueNode?: string , falseNode?: string }
        }[]  = []

        this.#populateExecutionFlowList(startNode.id , mappedNodes , executionFlowList)

        for(const node of executionFlowList){
            const foundCodeSegment = blocks[node.id]?.code

            if(foundCodeSegment) generated.code += foundCodeSegment + '\n'
        }

        const blockData = Object.values(blocks).map(b => b)

        //Loop runs as long as code text still holds references to hex values
        while (blockData.some(b => generated.code.includes(b.address))) {
            for(const b of blockData){
                generated.code = generated.code.replace(`${b.address}` , b.code)
            }
        }

        const code = CODE_WRAPPER[lang]({ ...generated , preloads: generated.functions })

        return code.trim()
    }

    #populateExecutionFlowList(
        nodeId: string,
        nodes: WorkflowVNode[],
        list: { 
            id: string,
            type: string , 
            data: any
        }[]
    ){

        const node = nodes.find(n => n.id == nodeId)

        if(node) {

            if(node.data.type == 'if-node') {
                const { type , trueNode , falseNode } = node.data
                list.push({ id: node.id , type , data: { trueNode , falseNode } })

            }else {
                const { type , nextNode } = node.data
                list.push({ id: node.id ,type , data: { nextNode } })
    
                if(nextNode) this.#populateExecutionFlowList(nextNode , nodes , list)
            }
        }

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

    #populateDependencyArray(
        startKey: string,
        nodes: WorkflowVNode[],
        dependencyMap: Map<string, string>,
        dependencyArray: WorkflowVNode[]
    ) {
        const nodeId = dependencyMap.get(startKey)

        if (nodeId) {

            const node = nodes.find(n => n.id == nodeId)

            if (!node) return

            dependencyArray.unshift(node)

            if ('inputs' in node.data) {
                for (const [name, payload] of Object.entries(node.data.inputs)) {
                    if (!payload.isReference) continue

                    this.#populateDependencyArray(`${node.id}:${name}`, nodes, dependencyMap, dependencyArray)
                }
            }

        }
    }
}