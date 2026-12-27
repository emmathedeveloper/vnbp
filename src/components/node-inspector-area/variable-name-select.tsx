import { VInput, VVariableType } from "@/workflow/types";
import { COLOR_TYPE_MAP } from "@/workflow/extras";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../ui/select";
import { useSelector } from "@tanstack/react-store";
import { currentWorkflowStore } from "@/lib/store";

export default function VariableNameSelect({
    input,
    inputKey,
    handleInputChange,
}: {
    input: VInput<any>;
    inputKey: string;
    handleInputChange: (inputKey: string, newValue: any) => void;
}) {
    const variables = useSelector(currentWorkflowStore, (s) =>
        (s?.data?.nodes || [])
            .filter((n) => n.data.type === "create-variable-node")
            .map((n) => {
                if (n.data.type === "create-variable-node" && n.data.inputs?.a?.value) {
                    return {
                        name: String(n.data.inputs.a.value),
                        variableType: n.data.variableType as VVariableType | undefined,
                    };
                }
                return null;
            })
            .filter((v): v is { name: string; variableType: VVariableType | undefined } => !!v)
    );

    return (
        <Select
            value={input.value ?? ""}
            onValueChange={(newValue) => {
                if (newValue !== input.value) {
                    handleInputChange(inputKey, newValue);
                }
            }}
        >
            <SelectTrigger className={"w-full"}>
                <SelectValue placeholder="Select a variable" />
            </SelectTrigger>
            <SelectContent className={"bg-background"}>
                <SelectGroup>
                    <SelectLabel>Variables</SelectLabel>
                    {variables.length === 0 ? (
                        <div className="px-2 py-1.5 text-xs text-muted-foreground">
                            No variables created yet
                        </div>
                    ) : (
                        variables.map(({ name, variableType }) => (
                            <SelectItem key={name} value={name}>
                                <span className="flex items-center justify-between gap-2 w-full">
                                    <span>{name}</span>
                                    <small
                                        style={{
                                            backgroundColor: COLOR_TYPE_MAP[variableType ?? "untyped"],
                                        }}
                                        className="px-1.5 text-[10px] text-background font-semibold"
                                    >
                                        {variableType ?? "untyped"}
                                    </small>
                                </span>
                            </SelectItem>
                        ))
                    )}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}
