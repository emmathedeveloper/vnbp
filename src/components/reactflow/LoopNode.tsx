import { COLOR_TYPE_MAP } from "@/workflow/extras";
import { VInput, VNodeData, VOutput } from "@/workflow/types";
import { useSelector } from "@tanstack/react-store";
import { workflowExecutionStateStore } from "@/lib/store";
import { cn } from "@/lib/utils";
import { Handle, Node, NodeProps, NodeResizer, Position, useNodeConnections } from "@xyflow/react";

type LoopNodeProps = Node<{
  name: string;
  type: "loop-node";
  bodyNode?: string;
  inputs: { count: VInput<number> };
  output: VOutput<"runtime">;
} & VNodeData<"loop-node">, "loop-node">;

export default function LoopNode({
  id,
  selected,
  data: { name, inputs, output },
}: NodeProps<LoopNodeProps>) {
  const { currentNodeId, isExecuting } = useSelector(workflowExecutionStateStore);

  const countHandleId = `${id}:input:count:${inputs.count.type}`;
  const countConnections = useNodeConnections({
    id,
    handleType: "target",
    handleId: countHandleId,
  });
  const countConnected = countConnections.length > 0;

  const indexHandleId = `${id}:output:${output.type}:${output.storage}`;
  const indexConnections = useNodeConnections({
    id,
    handleType: "source",
    handleId: indexHandleId,
  });
  const indexConnected = indexConnections.length > 0;

  const countLabel = countConnected ? "connected" : String(inputs.count.value ?? inputs.count.defaultValue ?? 0);

  return (
    <div
      className={cn(
        "relative size-full rounded-none border bg-card/40 transition-opacity transition-shadow flex flex-col",
        selected ? "border-primary ring-1 ring-primary/40" : "border-border",
        isExecuting && currentNodeId !== id && "opacity-70"
      )}
    >
      <NodeResizer
        isVisible={selected}
        minWidth={280}
        minHeight={180}
        lineClassName="!border-primary"
        handleClassName="!w-2 !h-2 !bg-primary !border-primary-foreground"
      />

      {/* Outer execution flow input (top) */}
      <Handle
        id={`${id}:flow:in`}
        type="target"
        position={Position.Top}
        style={{
          background: "var(--secondary)",
          border: "solid 2px black",
          width: "10px",
          height: "10px",
        }}
      />

      {/* Outer execution flow output (bottom) */}
      <Handle
        id={`${id}:flow:out`}
        type="source"
        position={Position.Bottom}
        style={{
          background: "var(--secondary)",
          border: "solid 2px black",
          width: "10px",
          height: "10px",
        }}
      />

      {/* Header bar */}
      <div className="relative bg-primary px-2 h-6 w-full flex items-center justify-between shrink-0">
        <b className="text-[9px] text-primary-foreground tracking-wide">
          {(name || "loop").toUpperCase()}
        </b>
        <span className="text-[8px] text-primary-foreground/80 font-mono">
          ×{countLabel}
        </span>

        {/* Internal body execution flow output handle (pointing down into the loop body) */}
        <Handle
          id={`${id}:body:flow:out`}
          type="source"
          position={Position.Bottom}
          style={{
            background: "var(--secondary)",
            border: "solid 2px black",
            width: "10px",
            height: "10px",
            left: "50%",
          }}
        >
          <span className="text-[8px] text-muted-foreground absolute top-3 left-1/2 -translate-x-1/2 whitespace-nowrap pointer-events-none">
            body
          </span>
        </Handle>
      </div>

      {/* Body container area where child nodes live */}
      <div className="relative flex-1 w-full p-2 border-t border-dashed border-border/60">
        {/* Count input handle positioned above the index handle */}
        <Handle
          id={countHandleId}
          type="target"
          position={Position.Left}
          style={{
            background: countConnected ? COLOR_TYPE_MAP.number : "var(--card)",
            border: `${!inputs.count.isReference && inputs.count.value != undefined ? "dashed" : "solid"} 1px ${COLOR_TYPE_MAP.number}`,
            width: "10px",
            height: "10px",
            top: 16,
            left: -5,
            transform: "none",
          }}
        >
          <span className="text-[8px] text-muted-foreground absolute top-1/2 -translate-y-1/2 left-3 whitespace-nowrap pointer-events-none">
            count
          </span>
        </Handle>

        {/* Internal loop index output handle inside the container so child nodes can wire to it */}
        <Handle
          id={indexHandleId}
          type="source"
          position={Position.Right}
          style={{
            background: indexConnected ? COLOR_TYPE_MAP.number : "var(--card)",
            border: `solid 1px ${COLOR_TYPE_MAP.number}`,
            width: "10px",
            height: "10px",
            left: 6,
            right: "auto",
            top: 40,
            transform: "none",
          }}
        >
          <span className="text-[8px] text-muted-foreground absolute top-1/2 -translate-y-1/2 left-3 whitespace-nowrap pointer-events-none">
            index
          </span>
        </Handle>

        <span className="text-[9px] text-muted-foreground/50 select-none pointer-events-none absolute bottom-1.5 right-2">
          Drop nodes inside
        </span>
      </div>
    </div>
  );
}
