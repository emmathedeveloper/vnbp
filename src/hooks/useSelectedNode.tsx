import { Edge, Node, useOnSelectionChange } from "@xyflow/react";
import { useState, useCallback } from "react";



export default function useSelectedNode() {
    const [selectedNodes, setSelectedNodes] = useState<Node[]>([]);

    const onChange = useCallback(({ nodes }: { nodes: Node[]; edges: Edge[] }) => {
        setSelectedNodes(nodes);
    }, []);

    useOnSelectionChange({ onChange });

    return selectedNodes.length > 0 ? selectedNodes[0] : undefined;
}