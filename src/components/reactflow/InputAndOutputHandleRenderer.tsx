import { COLOR_TYPE_MAP } from "@/workflow/extras";
import { VOutput } from "@/workflow/types";
import { Handle, Position, useNodeConnections } from "@xyflow/react";

interface InputAndOutputHandleRendererProps {
  nodeId: string,
  inputs?: Record<string, any>
  output?: VOutput<'runtime'>,
}

export default function InputAndOutputHandleRenderer(
  { nodeId, inputs, output }: InputAndOutputHandleRendererProps
) {
  return (
    <>
      {inputs && Object.entries(inputs).filter(([_, { showAt }]) => showAt == 'both' || showAt == 'graph').map(([key, { type , isReference , value , name }], i, arr) => {

        const handleId = `${nodeId}:input:${key}:${type}`;
        return (
          <InputHandle
            key={key}
            nodeId={nodeId}
            handleId={handleId}
            name={name || key}
            type={type}
            isReference={isReference}
            value={value}
            top={`calc(${((i + 1) / (arr.length + 1)) * 100}%)`}
          />
        );
      })}
      {output && (output.showAt == 'both' || output.showAt == 'graph') && (
        <OutputHandle
          nodeId={nodeId}
          type={output.type as any}
          handleId={`${nodeId}:output:${output.type}:${output.storage}`}
        />
      )}
    </>
  );
}

function InputHandle({ nodeId, handleId, type, name, top , isReference , value }: { nodeId: string; handleId: string; name: string; top: string, type: keyof typeof COLOR_TYPE_MAP , isReference?: boolean , value?: any }) {
  const connections = useNodeConnections({ id: nodeId, handleType: 'target', handleId });
  const connected = connections.length > 0;

  return (
    <Handle
      id={handleId}
      type="target"
      position={Position.Left}
      style={{
        background: connected ? COLOR_TYPE_MAP[type] : 'var(--card)',
        border: `${!isReference && value != undefined ? 'dashed' : 'solid'} 1px ${COLOR_TYPE_MAP[type]}`,
        width: '10px',
        height: '10px',
        top,
        // opacity: connected ? 1 : 0.5,
      }}
    >
      <p className="text-[8px] absolute top-1/2 -translate-y-1/2 left-2.5">{name}</p>
    </Handle>
  );
}

function OutputHandle({ nodeId, handleId , type }: { nodeId: string; handleId: string , type: keyof typeof COLOR_TYPE_MAP }) {
  const connections = useNodeConnections({ id: nodeId, handleType: 'source', handleId });
  const connected = connections.length > 0;

  return (
    <Handle
      id={handleId}
      type="source"
      position={Position.Right}
      style={{
        background: connected ? COLOR_TYPE_MAP[type] : 'var(--card)',
        border: `solid 1px ${COLOR_TYPE_MAP[type]}`,
        width: '10px',
        height: '10px',
      }}
    >
      <p className="text-[8px] absolute top-1/2 -translate-y-1/2 left-0 -translate-x-full pointer-events-none"></p>
    </Handle>
  );
}
