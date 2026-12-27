import { VVariableType } from "@/workflow/types";
import { COLOR_TYPE_MAP } from "@/workflow/extras";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../ui/select";

const VARIABLE_TYPES: { value: VVariableType; label: string; hint: string }[] = [
    { value: "number", label: "number", hint: "e.g. 42" },
    { value: "string", label: "string", hint: 'e.g. "hello"' },
    { value: "boolean", label: "boolean", hint: "true / false" },
];

export default function VariableTypeSelect({
    value,
    onChange,
}: {
    value?: VVariableType;
    onChange: (newType: VVariableType) => void;
}) {
    return (
        <Select
            value={value ?? ""}
            onValueChange={(v) => {
                if (v) onChange(v as VVariableType);
            }}
        >
            <SelectTrigger className="w-full">
                <SelectValue placeholder="Choose a type..." />
            </SelectTrigger>
            <SelectContent className="bg-background">
                <SelectGroup>
                    <SelectLabel>Variable Type</SelectLabel>
                    {VARIABLE_TYPES.map((item) => (
                        <SelectItem key={item.value} value={item.value}>
                            <span className="flex items-center gap-2">
                                <span
                                    className="inline-block size-2 rounded-full"
                                    style={{ backgroundColor: COLOR_TYPE_MAP[item.value] }}
                                />
                                <span>{item.label}</span>
                                <span className="text-muted-foreground text-xs">({item.hint})</span>
                            </span>
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    );
}
