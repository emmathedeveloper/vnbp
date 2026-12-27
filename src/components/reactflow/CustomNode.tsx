import { Card , CardContent } from "../ui/card";
import InputAndOutputHandleRenderer from "./InputAndOutputHandleRenderer";
import ExecutionFlowHandleRenederer from "./ExecutionFlowHandleRenederer";
import { VInput, VNodeData, VNodeType, VOutput } from "@/workflow/types";
import { useSelector } from "@tanstack/react-store";
import { workflowExecutionStateStore } from "@/lib/store";
import { cn } from "@/lib/utils"
import { Node, NodeProps } from "@xyflow/react";


type CustomNodeProps = Node<{
  name: string,
  type: VNodeType,
  inputs?: Record<string , VInput<any>>
  output?: VOutput<'runtime'>
} & VNodeData, 'custom-node'>

export default function CustomNode(
  {
    id,
    selected,
    data: { name , type , inputs , output }
  } : NodeProps<CustomNodeProps>
) {

  const { currentNodeId , isExecuting } = useSelector(workflowExecutionStateStore)

  return (
    <Card size="sm" className={cn(
      "min-w-25 p-0! overflow-visible! transition-opacity transition-shadow",
      { "border-primary": selected },
      { "opacity-50" : isExecuting && currentNodeId != id }
    )}>
      <CardContent className="p-0 overflow-visible!">
      <ExecutionFlowHandleRenederer nodeId={id} type={type}/>
      <div className="bg-primary px-2 w-full h-5 overflow-visible! flex items-center">
        <b className="text-[8px] text-primary-foreground">{name.toUpperCase() || 'NODE'}</b>
      </div>
      {type != 'start-node' && type != 'end-node' && type != 'break-node' && type != 'continue-node' && (
        <div className="h-15 w-full overflow-visible! relative">
          <InputAndOutputHandleRenderer nodeId={id} inputs={inputs} output={output}/>
          
        </div>
      )}
      </CardContent>
    </Card>
  );
}
