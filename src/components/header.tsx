import { useWorkflowRunner } from "./workflow-runner-provider";
import { Button } from "./ui/button";
import { Blocks, ChevronLeftIcon, CodeIcon, PlayIcon } from "lucide-react";
import { useSelector } from "@tanstack/react-store";
import { currentWorkflowStore, currentWorkflowView, workflowExecutionStateStore } from "@/lib/store";
import { Link } from "@tanstack/react-router";

export default function WorkflowHeader() {

  const { runner } = useWorkflowRunner()

  const workflow = useSelector(currentWorkflowStore)

  const { isExecuting } = useSelector(workflowExecutionStateStore)

  const currentView = useSelector(currentWorkflowView)

  if (!workflow) return

  const { name } = workflow

  return (
    <header className="w-full flex items-center justify-between p-2">
      <div className="flex items-center gap-2">
        <Link to="/" search={{ view: 'main' }} replace>
          <ChevronLeftIcon />
        </Link>
        <h1>{name}</h1>
      </div>

      <div className="flex items-center gap-2">
        <Button
          onClick={_ => currentWorkflowView.setState(_ => 'graph')}
          variant={currentView == 'graph' ? 'default' : 'ghost'}
        >
          <Blocks />
        </Button>
        <Button
          onClick={_ => currentWorkflowView.setState(_ => 'code')}
          variant={currentView == 'code' ? 'default' : 'ghost'}
        >
          <CodeIcon />
        </Button>
      </div>

      <div className="flex items-center gap-2">
        {/* <Button disabled={isExecuting} onClick={handleClick}>
          EXPORT CODE
          <CodeIcon />
        </Button> */}
        <Button disabled={isExecuting} onClick={() => runner.current?.run()}>
          RUN
          <PlayIcon />
        </Button>
      </div>
    </header>
  );
}
