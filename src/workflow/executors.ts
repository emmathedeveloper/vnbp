import { WorkflowLogTags, type WorkflowRunnerProps } from "./types"


export const workflowNodeExecutors: WorkflowRunnerProps['executors'] = {
  'add-node': ({ node, data, log }) => {

    if (!data) return

    const { a, b } = data.inputs

    const parsedA = Number(a.value)
    const parsedB = Number(b.value)

    if (isNaN(parsedA) || isNaN(parsedB)) return

    const result = parsedA + parsedB

    log({
      tag: WorkflowLogTags.INFO,
      text: `${node.data.name.toUpperCase()} - ${parsedA} + ${parsedB} = ${result}`,
      timestamp: new Date().getTime(),
      extras: data
    })

    return result
  },
  'subtract-node': ({ node, data, log }) => {

    if (!data) return

    const { a, b } = data.inputs

    const parsedA = Number(a.value)
    const parsedB = Number(b.value)

    if (isNaN(parsedA) || isNaN(parsedB)) return

    const result = parsedA - parsedB

    log({
      tag: WorkflowLogTags.INFO,
      text: `${node.data.name.toUpperCase()} - ${parsedA} - ${parsedB} = ${result}`,
      timestamp: new Date().getTime(),
      extras: data
    })

    return result
  },
  'divide-node': ({ node, data, log }) => {

    if (!data) return

    const { a, b } = data.inputs

    const parsedA = Number(a.value)
    const parsedB = Number(b.value)

    if (isNaN(parsedA) || isNaN(parsedB)) return

    const result = parsedA / parsedB

    log({
      tag: WorkflowLogTags.INFO,
      text: `${node.data.name.toUpperCase()} - ${parsedA} / ${parsedB} = ${result}`,
      timestamp: new Date().getTime(),
      extras: data
    })

    return result
  },
  'multiply-node': ({ node, data, log }) => {
    if (!data) return

    const { a, b } = data.inputs

    const parsedA = Number(a.value)
    const parsedB = Number(b.value)

    if (isNaN(parsedA) || isNaN(parsedB)) return

    const result = parsedA * parsedB

    log({
      tag: WorkflowLogTags.INFO,
      text: `${node.data.name.toUpperCase()} - ${parsedA} x ${parsedB} = ${result}`,
      timestamp: new Date().getTime(),
      extras: data
    })

    return result
  },
  'modulus-node': ({ node, data, log }) => {
    if (!data) return

    const { a, b } = data.inputs

    const parsedA = Number(a.value)
    const parsedB = Number(b.value)

    if (isNaN(parsedA) || isNaN(parsedB)) return

    const result = parsedA % parsedB

    log({
      tag: WorkflowLogTags.INFO,
      text: `${node.data.name.toUpperCase()} - ${parsedA} % ${parsedB} = ${result}`,
      timestamp: new Date().getTime(),
      extras: data
    })

    return result
  },
  'convert-to-integer-node': ({ node, data, log }) => {
    if (!data || !data.inputs.a.value) return
    const result = parseInt(data.inputs.a.value)

    if (isNaN(result)) return

    log({
      tag: WorkflowLogTags.INFO,
      text: `${node.data.name.toUpperCase()} - converted '${result}' to integer`,
      timestamp: new Date().getTime(),
      extras: data
    })

    return result
  },
  'convert-to-float-node': ({ node, data, log }) => {
    if (!data || !data.inputs.a.value) return
    const result = parseFloat(data.inputs.a.value)

    if (isNaN(result)) return

    log({
      tag: WorkflowLogTags.INFO,
      text: `${node.data.name.toUpperCase()} - converted '${result}' to float`,
      timestamp: new Date().getTime(),
      extras: data
    })

    return result
  },
  'output-node': ({ node , data, log }) => {
    if (!data) return
    log({
      tag: WorkflowLogTags.INFO,
      text: `${node.data.name.toUpperCase()} - ${data.inputs.a.value}`,
      timestamp: new Date().getTime(),
      extras: data
    })
    return data.inputs.a.value
  },
  'input-node': ({ }) => {
    // console.log(data.inputs.a)
    // seeds initial values into the graph; no-op for now
    return Math.floor(Math.random() * 10).toString()
  },
  'start-node': () => {
    console.log(`[start]`)
    return
  },
  'end-node': () => {
    console.log(`[end]`)
    return
  },
  'if-node': ({ data, log }) => {

    // console.log(data?.inputs)

    if (!data || typeof data.inputs.a.value != 'boolean') return

    const result = data.inputs.a.value ? data.trueNode : data.falseNode

    log?.({
      tag: WorkflowLogTags.INFO,
      text: `${data.name.toUpperCase()} - condition evaluated to ${String(data.inputs.a.value)}`,
      timestamp: new Date().getTime(),
      extras: { data, result }
    })

    return result
  },
  "create-variable-node": ({ node, data, variables }) => {
    if (!data || !node) return

    variables.set(data.inputs.a.value, data.inputs.b.value)

    return data.inputs.a.value
  },
  "set-variable-node": ({ node, data, variables }) => {
    if (!data || !node) return

    variables.set(data.inputs.a.value, data.inputs.b.value)

    return data.inputs.a.value
  },
  "get-variable-node": ({ data, variables }) => {
    if (!data) return

    return variables.get(data.inputs.a.value)
  },
  "strict-eq-node": ({ data, log }) => {
    if (!data) return

    const result = data.inputs.a.value === data.inputs.b.value
    log?.({
      tag: WorkflowLogTags.INFO,
      text: `${data.name.toUpperCase()} - ${String(data.inputs.a.value)} === ${String(data.inputs.b.value)} = ${String(result)}`,
      timestamp: new Date().getTime(),
      extras: { data, result }
    })
    return result
  },
  "greater-than-node": ({ data, log }) => {
    if (!data) return
    const { a, b } = data.inputs

    if (isNaN(Number(a.value)) || isNaN(Number(b.value))) return

    const result = Number(a.value) > Number(b.value)
    log?.({
      tag: WorkflowLogTags.INFO,
      text: `${data.name.toUpperCase()} - ${Number(a.value)} > ${Number(b.value)} = ${String(result)}`,
      timestamp: new Date().getTime(),
      extras: { data, result }
    })
    return result
  },
  "less-than-node": ({ data, log }) => {
    if (!data) return
    const { a, b } = data.inputs

    if (isNaN(Number(a.value)) || isNaN(Number(b.value))) return

    const result = Number(a.value) < Number(b.value)
    log?.({
      tag: WorkflowLogTags.INFO,
      text: `${data.name.toUpperCase()} - ${Number(a.value)} < ${Number(b.value)} = ${String(result)}`,
      timestamp: new Date().getTime(),
      extras: { data, result }
    })
    return result
  },
  "eq-node": () => { }

}
