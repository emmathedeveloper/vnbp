import useSelectedNode from "@/hooks/useSelectedNode";
import { WorkflowVNode } from "@/workflow/types";
import { XIcon } from "lucide-react";
import { currentWorkflowStore } from "@/lib/store";
import VariableNameSelect from "./node-inspector-area/variable-name-select";
import VariableNameInput from "./node-inspector-area/variable-name-input";
import RegularInput from "./node-inspector-area/regular-input";
import { COLOR_TYPE_MAP } from "@/workflow/extras";
import { stringToHex } from "@/lib/utils";
import { useSelector } from "@tanstack/react-store";
import { useEffect, useState } from "react";

const NodeInspectorArea = () => {

    const [ selectedNode , setSelectedNode ] = useState<WorkflowVNode|null>(null)

    const currentWorkflowNodes = useSelector(currentWorkflowStore , s => s?.data.nodes)

    const selectedOnCanvas = useSelectedNode() as WorkflowVNode;

    const handleInputChange = (inputName: string, newValue: any) => {
        if (!selectedNode) return;

        // Optionally, you can trigger a re-render or update the state here if needed
        currentWorkflowStore.setState(prev => (!prev ? null : {
            ...prev,
            data: {
                ...prev.data,
                nodes: prev.data.nodes.map(node => {
                    if (node.id === selectedNode.id && 'inputs' in node.data && node.data.inputs && inputName in node.data.inputs) {
                        return {
                            ...node,
                            data: {
                                ...node.data,
                                inputs: {
                                    ...node.data.inputs,
                                    [inputName]: {
                                        ...(node.data.inputs as Record<string, any>)[inputName],
                                        value: newValue
                                    }
                                }
                            }
                        };
                    }
                    return node;
                }) as WorkflowVNode[]
            }
        }));
    }

    useEffect(() => {

        if(currentWorkflowNodes) {
            const found = currentWorkflowNodes.find(n => n.id == selectedOnCanvas?.id)

            found ? setSelectedNode({...found}) : setSelectedNode(null)
        }

    } , [selectedOnCanvas , currentWorkflowNodes])

    return (
        <div className="w-75 h-full flex flex-col p-2">
            {selectedNode && (
                <>
                    <h2 className="text-lg font-bold mb-2 uppercase">{selectedNode.data.name}</h2>
                    <p className="text-sm text-gray-500 mb-4">Type: {selectedNode.data.type}</p>
                    <div className="flex flex-col gap-2">
                        {'inputs' in selectedNode.data && Object.entries(selectedNode.data.inputs || {}).filter(([_, input]) => input.showAt === 'inspector' || input.showAt === 'both').map(([inputName, input]) => (
                            <div key={selectedNode.id + inputName + input.isReference} className="w-full flex flex-col gap-1 border border-accent p-2 pb-4">
                                <div className="flex items-center gap-2">
                                    <span className="font-semibold">{input.name || inputName}</span>

                                    <small
                                        style={{
                                            backgroundColor: COLOR_TYPE_MAP[input.type as keyof typeof COLOR_TYPE_MAP]
                                        }}
                                        className="block px-2 text-background font-semibold"
                                    >{input.type}</small>
                                </div>
                                {input.isReference && (
                                    <div className="flex-1 bg-primary text-primary-foreground px-2 flex justify-between w-full">
                                        <p className="flex-1 text-ellipsis truncate">{stringToHex(input.value).slice(0 , 20)}</p>
                                        <button className="cursor-pointer">
                                            <XIcon size={16} />
                                        </button>
                                    </div>
                                )}
                                <div className="flex-1 flex justify-between">
                                    {!input.isReference && (() => {
                                        if (selectedNode.data.type == 'get-variable-node' && inputName == 'a') return (
                                            <VariableNameSelect
                                                input={input}
                                                inputKey={inputName}
                                                handleInputChange={handleInputChange}
                                            />
                                        )

                                        if (selectedNode.data.type == 'create-variable-node' && inputName == 'a') return (
                                            <VariableNameInput
                                                input={input}
                                                inputKey={inputName}
                                                onChange={handleInputChange}
                                                unique={true}
                                            />
                                        )

                                        if (selectedNode.data.type == 'set-variable-node' && inputName == 'a') return (
                                            <VariableNameSelect
                                                input={input}
                                                inputKey={inputName}
                                                handleInputChange={handleInputChange}
                                            />
                                        )

                                        return (
                                            <RegularInput
                                                input={input}
                                                inputKey={inputName}
                                                onChange={handleInputChange}
                                            />
                                        )
                                    })()}
                                </div>
                            </div>
                        ))}
                        {'output' in selectedNode.data && selectedNode.data.output && (
                            <div className="flex items-center gap-2">
                                <span className="font-semibold">Output:</span>
                                <small
                                        style={{
                                            backgroundColor: COLOR_TYPE_MAP[selectedNode.data.output.type as keyof typeof COLOR_TYPE_MAP]
                                        }}
                                        className="block px-2 text-background font-semibold"
                                    >{selectedNode.data.output.type}</small>
                            </div>
                        )}
                    </div>
                </>
            )}
        </div>
    );
}

export default NodeInspectorArea;