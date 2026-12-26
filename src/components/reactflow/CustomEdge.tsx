import { COLOR_TYPE_MAP } from '@/workflow/extras';
import { getSimpleBezierPath, BaseEdge, type EdgeProps, type Edge } from '@xyflow/react';

type CustomEdge = Edge<{ value: number }, 'custom'>;

export default function CustomEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  markerEnd,
  sourceHandleId,
  selected
}: EdgeProps<CustomEdge>) {
  const [edgePath] = getSimpleBezierPath({ sourceX, sourceY, targetX, targetY });

  const type = sourceHandleId?.split(':')[2];

  return (
    <>
    <BaseEdge
      id={id}
      path={edgePath}
      markerEnd={markerEnd}
      style={{
        stroke: selected ? 'yellow' : sourceHandleId?.includes(':flow:out') ? 'var(--secondary)' : COLOR_TYPE_MAP[type as keyof typeof COLOR_TYPE_MAP],
        strokeWidth: sourceHandleId?.includes(':flow:out') ? 3 : 1,
        strokeDasharray: 5,
        animation: 'dashdraw 0.5s linear infinite',
      }}
    />
  </>
  );
}
