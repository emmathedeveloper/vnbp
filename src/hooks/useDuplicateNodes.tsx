import { useCallback } from 'react';
import { useReactFlow } from '@xyflow/react';

const remapHandle = (
  handle: string | null | undefined,
  oldNodeId: string,
  newNodeId: string
) =>
  handle && handle.startsWith(`${oldNodeId}:`)
    ? newNodeId + handle.slice(oldNodeId.length)
    : handle;

export function useDuplicateSelection(offset = { x: 40, y: 40 }) {
  const { getNodes, getEdges, setNodes, setEdges } = useReactFlow();

  return useCallback(() => {
    const nodes = getNodes() as any[];
    const edges = getEdges();

    const selectedNodes = nodes.filter(
      (n) => n.selected && !n.data.isStartNode && !n.data.isEndNode
    );
    if (selectedNodes.length === 0) return;

    const stamp = Date.now();
    const idMap = new Map<string, string>();
    selectedNodes.forEach((n, i) => idMap.set(n.id, `n${stamp}_${i}`));

    const newNodes = selectedNodes.map((n) => {
      const data = structuredClone(n.data);

      // references to other duplicated nodes -> point at the copies
      for (const input of Object.values<any>(data.inputs ?? {})) {
        if (input.isReference && typeof input.value === 'string' && idMap.has(input.value)) {
          input.value = idMap.get(input.value)!;
        }
      }

      return {
        ...n,
        id: idMap.get(n.id)!,
        position: { x: n.position.x + offset.x, y: n.position.y + offset.y },
        parentId: n.parentId && idMap.has(n.parentId) ? idMap.get(n.parentId) : n.parentId,
        data,
        selected: true,
      };
    });

    const newEdges = edges
      .filter((e) => idMap.has(e.source) && idMap.has(e.target))
      .map((e) => {
        const source = idMap.get(e.source)!;
        const target = idMap.get(e.target)!;
        return {
          ...e,
          id: crypto.randomUUID(),
          source,
          target,
          sourceHandle: remapHandle(e.sourceHandle, e.source, source),
          targetHandle: remapHandle(e.targetHandle, e.target, target),
          selected: true,
        };
      });

    setNodes((nds) => [...nds.map((n) => ({ ...n, selected: false })), ...newNodes]);
    setEdges((eds) => [...eds.map((e) => ({ ...e, selected: false })), ...newEdges]);
  }, [getNodes, getEdges, setNodes, setEdges, offset.x, offset.y]);
}