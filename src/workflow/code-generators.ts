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
    "number-node": {
        python: (data) => `${Number(data.inputs.a.value ?? 0)}`,
        javascript: (data) => `${Number(data.inputs.a.value ?? 0)}`,
    },
    "string-node": {
        python: (data) => JSON.stringify(String(data.inputs.a.value ?? '')),
        javascript: (data) => JSON.stringify(String(data.inputs.a.value ?? '')),
    },
    "boolean-node": {
        python: (data) => (data.inputs.a.value ? 'True' : 'False'),
        javascript: (data) => (data.inputs.a.value ? 'true' : 'false'),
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
    "loop-node": {
        python: (data) => `for _i in range(int(${data.inputs.count.value})):`,
        javascript: (data) => `for (let _i = 0; _i < ${data.inputs.count.value}; _i++) {}`,
    },
    "break-node": {
        python: () => `break`,
        javascript: () => `break;`,
    },
    "continue-node": {
        python: () => `continue`,
        javascript: () => `continue;`,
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
        const loopVars = {} as Record<string, string>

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

            if (n.data.type === 'loop-node') {
                const safeId = n.id.replace(/[^a-zA-Z0-9_]/g, '')
                const loopVar = `i_${safeId}`
                loopVars[n.id] = loopVar
                // When child nodes reference this loop node's index output handle, substitute the loop variable name
                blocks[n.id] = { node: n, address: stringToHex(`addr:${n.id}`), code: loopVar }
            } else {
                blocks[n.id] = { node: n , address: stringToHex(`addr:${n.id}`) , code: CODE_GENERATOR[n.data.type]?.[lang](parsedData as any) }
            }
        })

        //Generate code following execution flow (handles nested loop bodies)
        generated.code = this.#generateExecutionSequence(startNode.id, mappedNodes, blocks, loopVars, lang, 0)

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

    #generateExecutionSequence(
        nodeId: string,
        nodes: WorkflowVNode[],
        blocks: { [x: string]: { node: WorkflowVNode; code: string; address: string } },
        loopVars: Record<string, string>,
        lang: SupportedLanguages,
        indentLevel: number
    ): string {
        const lines: string[] = []
        const indent = '    '.repeat(indentLevel)
        let currentId: string | undefined = nodeId
        const visited = new Set<string>()

        while (currentId && !visited.has(currentId)) {
            visited.add(currentId)
            const node = nodes.find(n => n.id == currentId)
            if (!node) break

            if (node.data.type == 'loop-node') {
                const loopVar = loopVars[node.id] || 'i'
                const countInput = node.data.inputs.count
                const countExpr = countInput.isReference
                    ? stringToHex(`addr:${countInput.value}`)
                    : String(countInput.value ?? countInput.defaultValue ?? 0)

                const bodyCode = node.data.bodyNode
                    ? this.#generateExecutionSequence(node.data.bodyNode, nodes, blocks, loopVars, lang, indentLevel + 1)
                    : ''

                if (lang === 'python') {
                    lines.push(`${indent}for ${loopVar} in range(int(${countExpr})):`)
                    lines.push(bodyCode || `${indent}    pass`)
                } else {
                    lines.push(`${indent}for (let ${loopVar} = 0; ${loopVar} < ${countExpr}; ${loopVar}++) {`)
                    if (bodyCode) lines.push(bodyCode)
                    lines.push(`${indent}}`)
                }

                currentId = node.data.nextNode
            } else if (node.data.type == 'if-node') {
                const foundCodeSegment = blocks[node.id]?.code
                if (foundCodeSegment) {
                    const indentedSegment = foundCodeSegment
                        .split('\n')
                        .map(line => (line ? `${indent}${line}` : line))
                        .join('\n')
                    lines.push(indentedSegment)
                }
                break
            } else {
                const foundCodeSegment = blocks[node.id]?.code
                if (foundCodeSegment) {
                    lines.push(`${indent}${foundCodeSegment}`)
                }
                currentId = node.data.nextNode
            }
        }

        return lines.join('\n')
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

            if (node.data.type == 'loop-node') {
                const bodyEdge = edges.find(e => e.sourceHandle == `${node.id}:body:flow:out`)
                node.data.bodyNode = bodyEdge?.target
            }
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