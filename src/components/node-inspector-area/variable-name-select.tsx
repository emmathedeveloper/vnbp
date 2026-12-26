import { VInput } from "@/workflow/types";
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "../ui/select";
import { useSelector } from "@tanstack/react-store";
import { currentWorkflowStore } from "@/lib/store";
import { useEffect, useState } from "react";



export default function VariableNameSelect({ input , inputKey , handleInputChange } : { input: VInput<any> , inputKey: string, handleInputChange: (inputKey: string, newValue: any) => void }) {

    const variableNames = useSelector(currentWorkflowStore , (s) => (s?.data?.nodes || []).filter(n => n.data.type === 'create-variable-node').map((n) => {
        if('inputs' in n.data && n.data.inputs && 'a' in n.data.inputs) {
            return n.data.inputs.a.value
        }
        return null
    })).filter((v): v is string => !!v)

    const [ value , setValue ] = useState(input.value)

    useEffect(() => {
        handleInputChange(inputKey, value)
    } , [value])

    return (
        <Select
            value={value}
            onValueChange={setValue}
        >
            <SelectTrigger className={"w-full"}>
                <SelectValue placeholder="Select a variable" />
            </SelectTrigger>
            <SelectContent className={"bg-background"}>
                <SelectGroup>
                    <SelectLabel>Variables</SelectLabel>
                    {variableNames.map(name => (
                        <SelectItem key={name} value={name}>
                            {name}
                        </SelectItem>
                    ))}
                </SelectGroup>
            </SelectContent>
        </Select>
    )
}