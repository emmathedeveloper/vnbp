import { createStore } from "@tanstack/react-store"
import { Workflow, WorkflowLog } from "../workflow/types"
// import { testNodes } from "@/workflow/default-nodes"

export const allWorkflowsStore = createStore<Workflow[]>([])

export const currentWorkflowStore = createStore<Workflow|null>(null)

export const currentWorkflowView = createStore<'code' | 'graph'>('graph')

export const workflowExecutionStateStore = createStore<{
  isExecuting: boolean,
  currentNodeId: string | null,
}>({
  isExecuting: false,
  currentNodeId: null,
})

export const executionLogsStore = createStore<{ logs: WorkflowLog[] }>({
  logs: []
})

function initializeStores() {
  let [allWorkflows] = [localStorage.getItem('workflows')]

  allWorkflows = allWorkflows ? JSON.parse(allWorkflows) : []

  allWorkflowsStore.setState(allWorkflows as any)

  currentWorkflowStore.subscribe(c => {
    if(c) allWorkflowsStore.setState(p => ([c , ...p.filter(v => v.id != c.id)]))
  })

  allWorkflowsStore.subscribe(v => localStorage.setItem('workflows', JSON.stringify(v)))
}

export function createNewWorkflow(name: string) {
  const newWorkflow = { id: crypto.randomUUID() , name , data: { nodes: [] , edges: [] } , createdAt: Date.now() } as Workflow

  allWorkflowsStore.setState(p => ([newWorkflow , ...p]))

  return newWorkflow
}

initializeStores()