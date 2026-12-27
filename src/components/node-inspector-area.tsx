import useSelectedNode from "@/hooks/useSelectedNode";
import { VVariableType, WorkflowVNode } from "@/workflow/types";
import { Edge } from "@xyflow/react";
import { XIcon } from "lucide-react";
import { currentWorkflowStore } from "@/lib/store";
import VariableNameSelect from "./node-inspector-area/variable-name-select";
import VariableNameInput from "./node-inspector-area/variable-name-input";
import VariableTypeSelect from "./node-inspector-area/variable-type-select";
import RegularInput from "./node-inspector-area/regular-input";
import { Select, SelectContent, SelectGroup, SelectItem, SelectTrigger, SelectValue } from "./ui/select";
import { COLOR_TYPE_MAP } from "@/workflow/extras";
import { stringToHex } from "@/lib/utils";
import { useSelector } from "@tanstack/react-store";
import { useEffect, useState } from "react";
import { toast } from "sonner";

const isDataEdgeIncompatible = (edge: Edge, nodeId: string, nextType: VVariableType | "untyped") => {
    const isSource = edge.source === nodeId && edge.sourceHandle?.includes(":output:");
    const isTarget = edge.target === nodeId && edge.targetHandle?.includes(":input:");
    if (!isSource && !isTarget) return false;

    if (nextType === "untyped") return true;

    if (isSource && edge.targetHandle?.includes(":input:")) {
        const inputType = edge.targetHandle.split(":")[3];
        return inputType !== "any" && inputType !== nextType;
    }

    if (isTarget && edge.sourceHandle?.includes(":output:")) {
        const outputType = edge.sourceHandle.split(":")[2];
        return outputType !== "any" && outputType !== nextType;
    }

    return false;
};

const NodeInspectorArea = () => {
    const [selectedNode, setSelectedNode] = useState<WorkflowVNode | null>(null);
    const currentWorkflowNodes = useSelector(currentWorkflowStore, (s) => s?.data.nodes);
    const selectedOnCanvas = useSelectedNode() as WorkflowVNode;

    const handleVariableTypeChange = (newType: VVariableType) => {
        if (!selectedNode || selectedNode.data.type !== "create-variable-node") return;

        let disconnectedCount = 0;

        currentWorkflowStore.setState((prev) => {
            if (!prev) return null;

            const targetVarName = selectedNode.data.type === "create-variable-node"
                ? selectedNode.data.inputs.a.value
                : undefined;

            const affectedNodeIds = new Set<string>([selectedNode.id]);

            const nextNodes = prev.data.nodes.map((node) => {
                if (node.id === selectedNode.id && node.data.type === "create-variable-node") {
                    const prevValue = node.data.inputs.b.isReference
                        ? node.data.inputs.b.value
                        : undefined;
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            variableType: newType,
                            inputs: {
                                ...node.data.inputs,
                                b: {
                                    ...node.data.inputs.b,
                                    type: newType,
                                    value: prevValue,
                                },
                            },
                            output: {
                                ...node.data.output,
                                type: newType,
                            },
                        },
                    };
                }

                if (
                    targetVarName &&
                    node.data.type === "set-variable-node" &&
                    node.data.inputs.a.value === targetVarName
                ) {
                    affectedNodeIds.add(node.id);
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            variableType: newType,
                            inputs: {
                                ...node.data.inputs,
                                b: {
                                    ...node.data.inputs.b,
                                    type: newType,
                                },
                            },
                            output: {
                                ...node.data.output,
                                type: newType,
                            },
                        },
                    };
                }

                if (
                    targetVarName &&
                    node.data.type === "get-variable-node" &&
                    node.data.inputs.a.value === targetVarName
                ) {
                    affectedNodeIds.add(node.id);
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            variableType: newType,
                            output: {
                                ...node.data.output,
                                type: newType,
                            },
                        },
                    };
                }

                return node;
            }) as WorkflowVNode[];

            // Remove incompatible edges and rewrite handle IDs on edges that remain compatible
            const nextEdges = prev.data.edges.reduce<Edge[]>((acc, edge) => {
                let updated = edge;

                for (const nodeId of affectedNodeIds) {
                    if (isDataEdgeIncompatible(updated, nodeId, newType)) {
                        disconnectedCount++;
                        return acc;
                    }

                    if (updated.source === nodeId && updated.sourceHandle?.includes(":output:")) {
                        const parts = updated.sourceHandle.split(":");
                        parts[2] = newType;
                        updated = { ...updated, sourceHandle: parts.join(":") };
                    }

                    if (updated.target === nodeId && updated.targetHandle?.includes(":input:b:")) {
                        const parts = updated.targetHandle.split(":");
                        parts[3] = newType;
                        updated = { ...updated, targetHandle: parts.join(":") };
                    }
                }

                acc.push(updated);
                return acc;
            }, []);

            return {
                ...prev,
                data: {
                    nodes: nextNodes,
                    edges: nextEdges,
                },
            };
        });

        if (disconnectedCount > 0) {
            toast.warning(
                `Variable type changed to ${newType}. Disconnected ${disconnectedCount} incompatible connection${disconnectedCount === 1 ? "" : "s"}.`
            );
        }
    };

    const handleEqValueTypeChange = (newType: VVariableType) => {
        if (!selectedNode || selectedNode.data.type !== "strict-eq-node") return;

        let disconnectedCount = 0;

        currentWorkflowStore.setState((prev) => {
            if (!prev) return null;

            const nextNodes = prev.data.nodes.map((node) => {
                if (node.id === selectedNode.id && node.data.type === "strict-eq-node") {
                    return {
                        ...node,
                        data: {
                            ...node.data,
                            valueType: newType,
                            inputs: {
                                a: {
                                    ...node.data.inputs.a,
                                    type: newType,
                                    value: node.data.inputs.a.isReference ? node.data.inputs.a.value : undefined,
                                },
                                b: {
                                    ...node.data.inputs.b,
                                    type: newType,
                                    value: node.data.inputs.b.isReference ? node.data.inputs.b.value : undefined,
                                },
                            },
                        },
                    };
                }
                return node;
            }) as WorkflowVNode[];

            const nextEdges = prev.data.edges.reduce<Edge[]>((acc, edge) => {
                if (isDataEdgeIncompatible(edge, selectedNode.id, newType)) {
                    disconnectedCount++;
                    return acc;
                }

                let updated = edge;
                if (
                    updated.target === selectedNode.id &&
                    (updated.targetHandle?.includes(":input:a:") || updated.targetHandle?.includes(":input:b:"))
                ) {
                    const parts = updated.targetHandle.split(":");
                    parts[3] = newType;
                    updated = { ...updated, targetHandle: parts.join(":") };
                }

                acc.push(updated);
                return acc;
            }, []);

            return {
                ...prev,
                data: {
                    nodes: nextNodes,
                    edges: nextEdges,
                },
            };
        });

        if (disconnectedCount > 0) {
            toast.warning(
                `Comparison type changed to ${newType}. Disconnected ${disconnectedCount} incompatible connection${disconnectedCount === 1 ? "" : "s"}.`
            );
        }
    };

    const handleInputChange = (inputName: string, newValue: any) => {
        if (!selectedNode) return;

        let disconnectedCount = 0;
        let resolvedType: VVariableType | "untyped" | undefined;

        currentWorkflowStore.setState((prev) => {
            if (!prev) return null;

            const isSelectingVar =
                inputName === "a" &&
                (selectedNode.data.type === "get-variable-node" ||
                    selectedNode.data.type === "set-variable-node");

            if (isSelectingVar) {
                const creator = prev.data.nodes.find(
                    (n) =>
                        n.data.type === "create-variable-node" &&
                        n.data.inputs.a.value === newValue
                );
                resolvedType =
                    creator && creator.data.type === "create-variable-node"
                        ? creator.data.variableType ?? "untyped"
                        : "untyped";
            }

            const nextNodes = prev.data.nodes.map((node) => {
                if (
                    node.id === selectedNode.id &&
                    "inputs" in node.data &&
                    node.data.inputs &&
                    inputName in node.data.inputs
                ) {
                    if (isSelectingVar && node.data.type === "set-variable-node") {
                        const nextType = resolvedType ?? "untyped";
                        return {
                            ...node,
                            data: {
                                ...node.data,
                                variableType: nextType === "untyped" ? undefined : nextType,
                                inputs: {
                                    ...node.data.inputs,
                                    a: { ...node.data.inputs.a, value: newValue },
                                    b: { ...node.data.inputs.b, type: nextType },
                                },
                                output: { ...node.data.output, type: nextType },
                            },
                        };
                    }

                    if (isSelectingVar && node.data.type === "get-variable-node") {
                        const nextType = resolvedType ?? "untyped";
                        return {
                            ...node,
                            data: {
                                ...node.data,
                                variableType: nextType === "untyped" ? undefined : nextType,
                                inputs: {
                                    ...node.data.inputs,
                                    a: { ...node.data.inputs.a, value: newValue },
                                },
                                output: { ...node.data.output, type: nextType },
                            },
                        };
                    }

                    return {
                        ...node,
                        data: {
                            ...node.data,
                            inputs: {
                                ...node.data.inputs,
                                [inputName]: {
                                    ...(node.data.inputs as Record<string, any>)[inputName],
                                    value: newValue,
                                },
                            },
                        },
                    };
                }
                return node;
            }) as WorkflowVNode[];

            let nextEdges = prev.data.edges;
            if (isSelectingVar && resolvedType) {
                nextEdges = prev.data.edges.reduce<Edge[]>((acc, edge) => {
                    if (isDataEdgeIncompatible(edge, selectedNode.id, resolvedType!)) {
                        disconnectedCount++;
                        return acc;
                    }

                    let updated = edge;
                    if (updated.source === selectedNode.id && updated.sourceHandle?.includes(":output:")) {
                        const parts = updated.sourceHandle.split(":");
                        parts[2] = resolvedType!;
                        updated = { ...updated, sourceHandle: parts.join(":") };
                    }
                    if (updated.target === selectedNode.id && updated.targetHandle?.includes(":input:b:")) {
                        const parts = updated.targetHandle.split(":");
                        parts[3] = resolvedType!;
                        updated = { ...updated, targetHandle: parts.join(":") };
                    }
                    acc.push(updated);
                    return acc;
                }, []);
            }

            return {
                ...prev,
                data: {
                    ...prev.data,
                    nodes: nextNodes,
                    edges: nextEdges,
                },
            };
        });

        if (disconnectedCount > 0) {
            toast.warning(
                `Disconnected ${disconnectedCount} incompatible connection${disconnectedCount === 1 ? "" : "s"} after switching variable.`
            );
        }
    };

    useEffect(() => {
        if (currentWorkflowNodes) {
            const found = currentWorkflowNodes.find((n) => n.id == selectedOnCanvas?.id);
            found ? setSelectedNode({ ...found }) : setSelectedNode(null);
        }
    }, [selectedOnCanvas, currentWorkflowNodes]);

    const isVariableNode =
        selectedNode &&
        (selectedNode.data.type === "create-variable-node" ||
            selectedNode.data.type === "set-variable-node" ||
            selectedNode.data.type === "get-variable-node");

    return (
        <div className="w-75 h-full flex flex-col p-2">
            {selectedNode && (
                <>
                    <h2 className="text-lg font-bold mb-2 uppercase">{selectedNode.data.name}</h2>
                    <p className="text-sm text-gray-500 mb-4">Type: {selectedNode.data.type}</p>
                    <div className="flex flex-col gap-2">
                        {selectedNode.data.type === "create-variable-node" && (
                            <div className="w-full flex flex-col gap-1 border border-accent p-2 pb-3">
                                <span className="font-semibold">variable type</span>
                                <VariableTypeSelect
                                    value={selectedNode.data.variableType}
                                    onChange={handleVariableTypeChange}
                                />
                                {!selectedNode.data.variableType && (
                                    <small className="text-muted-foreground">
                                        Choose a type before connecting or using this variable.
                                    </small>
                                )}
                            </div>
                        )}

                        {selectedNode.data.type === "strict-eq-node" && (
                            <div className="w-full flex flex-col gap-1 border border-accent p-2 pb-3">
                                <span className="font-semibold">compare type</span>
                                <VariableTypeSelect
                                    value={selectedNode.data.valueType}
                                    onChange={handleEqValueTypeChange}
                                />
                                {!selectedNode.data.valueType && (
                                    <small className="text-muted-foreground">
                                        Choose a type before connecting values to compare.
                                    </small>
                                )}
                            </div>
                        )}

                        {isVariableNode &&
                            selectedNode.data.type !== "create-variable-node" &&
                            !selectedNode.data.variableType && (
                                <small className="text-muted-foreground border border-dashed border-accent p-2">
                                    Select a typed variable below before connecting this node.
                                </small>
                            )}

                        {"inputs" in selectedNode.data &&
                            Object.entries(selectedNode.data.inputs || {})
                                .filter(([_, input]) => input.showAt === "inspector" || input.showAt === "both")
                                .map(([inputName, input]) => (
                                    <div
                                        key={selectedNode.id + inputName + input.isReference + input.type}
                                        className="w-full flex flex-col gap-1 border border-accent p-2 pb-4"
                                    >
                                        <div className="flex items-center gap-2">
                                            <span className="font-semibold">{input.name || inputName}</span>

                                            <small
                                                style={{
                                                    backgroundColor:
                                                        COLOR_TYPE_MAP[input.type as keyof typeof COLOR_TYPE_MAP] ??
                                                        COLOR_TYPE_MAP.untyped,
                                                }}
                                                className="block px-2 text-background font-semibold"
                                            >
                                                {input.type}
                                            </small>
                                        </div>
                                        {input.isReference && (
                                            <div className="flex-1 bg-primary text-primary-foreground px-2 flex justify-between w-full">
                                                <p className="flex-1 text-ellipsis truncate">
                                                    {stringToHex(input.value).slice(0, 20)}
                                                </p>
                                                <button className="cursor-pointer">
                                                    <XIcon size={16} />
                                                </button>
                                            </div>
                                        )}
                                        <div className="flex-1 flex justify-between">
                                            {!input.isReference &&
                                                (() => {
                                                    if (selectedNode.data.type == "get-variable-node" && inputName == "a")
                                                        return (
                                                            <VariableNameSelect
                                                                input={input}
                                                                inputKey={inputName}
                                                                handleInputChange={handleInputChange}
                                                            />
                                                        );

                                                    if (selectedNode.data.type == "create-variable-node" && inputName == "a")
                                                        return (
                                                            <VariableNameInput
                                                                input={input}
                                                                inputKey={inputName}
                                                                onChange={handleInputChange}
                                                                unique={true}
                                                            />
                                                        );

                                                    if (selectedNode.data.type == "set-variable-node" && inputName == "a")
                                                        return (
                                                            <VariableNameSelect
                                                                input={input}
                                                                inputKey={inputName}
                                                                handleInputChange={handleInputChange}
                                                            />
                                                        );

                                                    if (
                                                        selectedNode.data.type == "create-variable-node" &&
                                                        inputName == "b" &&
                                                        !selectedNode.data.variableType
                                                    ) {
                                                        return (
                                                            <small className="text-muted-foreground">
                                                                Pick a variable type first.
                                                            </small>
                                                        );
                                                    }

                                                    if (
                                                        selectedNode.data.type == "strict-eq-node" &&
                                                        !selectedNode.data.valueType
                                                    ) {
                                                        return (
                                                            <small className="text-muted-foreground">
                                                                Pick a compare type first.
                                                            </small>
                                                        );
                                                    }

                                                    if (
                                                        (selectedNode.data.type == "create-variable-node" &&
                                                            inputName == "b" &&
                                                            selectedNode.data.variableType == "boolean") ||
                                                        selectedNode.data.type == "boolean-node" ||
                                                        selectedNode.data.type == "if-node"
                                                    ) {
                                                        return (
                                                            <Select
                                                                value={
                                                                    typeof input.value === "boolean"
                                                                        ? String(input.value)
                                                                        : ""
                                                                }
                                                                onValueChange={(v) =>
                                                                    handleInputChange(inputName, v === "true")
                                                                }
                                                            >
                                                                <SelectTrigger className="w-full">
                                                                    <SelectValue placeholder="Select true or false" />
                                                                </SelectTrigger>
                                                                <SelectContent className="bg-background">
                                                                    <SelectGroup>
                                                                        <SelectItem value="true">true</SelectItem>
                                                                        <SelectItem value="false">false</SelectItem>
                                                                    </SelectGroup>
                                                                </SelectContent>
                                                            </Select>
                                                        );
                                                    }

                                                    return (
                                                        <RegularInput
                                                            input={input}
                                                            inputKey={inputName}
                                                            onChange={handleInputChange}
                                                        />
                                                    );
                                                })()}
                                        </div>
                                    </div>
                                ))}
                        {"output" in selectedNode.data && selectedNode.data.output && (
                            <div className="flex items-center gap-2">
                                <span className="font-semibold">Output:</span>
                                <small
                                    style={{
                                        backgroundColor:
                                            COLOR_TYPE_MAP[
                                                selectedNode.data.output.type as keyof typeof COLOR_TYPE_MAP
                                            ] ?? COLOR_TYPE_MAP.untyped,
                                    }}
                                    className="block px-2 text-background font-semibold"
                                >
                                    {selectedNode.data.output.type}
                                </small>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
};

export default NodeInspectorArea;
