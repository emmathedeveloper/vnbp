import { createContext, ReactNode, useContext, useEffect, useRef } from "react";
import WorkflowRunner from "@/workflow/runner";
import { useSelector } from "@tanstack/react-store";
import { currentWorkflowStore } from "@/lib/store";
import { workflowNodeExecutors } from "@/workflow/executors";

interface WorkflowRunnerProviderProps {
  children?: ReactNode
}

type WorkflowRunnerContextProps = {
  runner: React.MutableRefObject<WorkflowRunner | null | undefined>
}

const WorkflowRunnerContext = createContext<WorkflowRunnerContextProps>({} as any)

export default function WorkflowRunnerProvider({ children }: WorkflowRunnerProviderProps) {

  const runner = useRef<WorkflowRunner | null>()

  const currentWorkflowData = useSelector(currentWorkflowStore, s => s?.data)

  useEffect(() => {

    if (!currentWorkflowData) return

    const { nodes, edges } = currentWorkflowData

    runner.current = new WorkflowRunner({
      nodes,
      edges,
      executors: workflowNodeExecutors
    })
  }, [])

  useEffect(() => {

    if (!currentWorkflowData) return

    const { nodes, edges } = currentWorkflowData

    if (runner.current) {
      runner.current.edges = edges
      runner.current.nodes = nodes
    }
  }, [currentWorkflowData])

  return (
    <WorkflowRunnerContext.Provider value={{
      runner
    }}>
      {children}
    </WorkflowRunnerContext.Provider>
  );
}

export const useWorkflowRunner = () => useContext<WorkflowRunnerContextProps>(WorkflowRunnerContext)
