import BottomPane from '@/components/bottom-pane'
import Canvas from '@/components/canvas'
import CodeView from '@/components/code-view'
import WorkflowHeader from '@/components/header'
import NodeInspectorArea from '@/components/node-inspector-area'
import NodePickerArea from '@/components/node-picker-area'
import WorkflowRunnerProvider from '@/components/workflow-runner-provider'
import { allWorkflowsStore, currentWorkflowStore, currentWorkflowView, executionLogsStore } from '@/lib/store'
import { createFileRoute, redirect } from '@tanstack/react-router'
import { useSelector } from '@tanstack/react-store'

export const Route = createFileRoute('/workflow/$id/')({
    component: RouteComponent,
    loader: ({ params }) => {
        const found = allWorkflowsStore.get().find(w => w.id == params.id)

        if(!found) return redirect({ to: '/' })

        executionLogsStore.setState(() => ({ logs: [] }))

        currentWorkflowStore.setState(() => found)
    }
})

function RouteComponent() {

    const currentView = useSelector(currentWorkflowView)

    return (
        <WorkflowRunnerProvider>
            <div className="size-full flex flex-col">
                <WorkflowHeader />
                <div className="flex-1 flex w-full min-h-0">
                    <NodePickerArea />
                    <div className="flex-1 relative h-full overflow-hidden">
                        {currentView == 'graph' && <Canvas />}
                        {currentView == 'code' && <CodeView />}
                        <BottomPane />
                    </div>
                    <NodeInspectorArea />
                </div>
            </div>
        </WorkflowRunnerProvider>
    )
}
