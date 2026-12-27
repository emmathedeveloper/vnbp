import { VNodeType } from "@/workflow/types";
import { Handle, Position } from "@xyflow/react";

interface ExecutionFlowHandleRenedererProps {
  nodeId: string,
  type: VNodeType
}

export default function ExecutionFlowHandleRenederer(
  { nodeId, type }: ExecutionFlowHandleRenedererProps
) {
  return (
    <>
      {type != 'start-node' && (
        <Handle
          id={`${nodeId}:flow:in`}
          type="target"
          position={Position.Top}
          style={{
            background: 'var(--secondary)',
            border: 'solid 2px black',
            width: '10px',
            height: '10px',
          }}
        />
      )}

      {type != 'end-node' && type != 'break-node' && type != 'continue-node' && (
        <>
          {type != 'if-node' && (
            <Handle
              id={`${nodeId}:flow:out`}
              type="source"
              position={Position.Bottom}
              style={{
                background: 'var(--secondary)',
                border: 'solid 2px black',
                width: '10px',
                height: '10px',
              }}
            />
          )}

          {type == 'if-node' && (
            <>
              <Handle
                id={`${nodeId}:true:flow:out`}
                type="source"
                position={Position.Bottom}
                style={{
                  background: 'var(--secondary)',
                  border: 'solid 2px black',
                  width: '10px',
                  height: '10px',
                  left: `calc(${((0 + 1) / (2 + 1)) * 100}%)`,
                }}
              >
                <p className="text-[8px] absolute -translate-y-full">T</p>
              </Handle>

              <Handle
                id={`${nodeId}:false:flow:out`}
                type="source"
                position={Position.Bottom}
                style={{
                  background: 'var(--secondary)',
                  border: 'solid 2px black',
                  width: '10px',
                  height: '10px',
                  left: `calc(${((1 + 1) / (2 + 1)) * 100}%)`,
                }}
              >
                <p className="text-[8px] absolute -translate-y-full">F</p>
              </Handle>
            </>
          )}
        </>
      )}
    </>
  );
}
