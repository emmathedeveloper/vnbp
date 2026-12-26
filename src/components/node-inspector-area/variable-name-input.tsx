import { currentWorkflowStore } from "@/lib/store"
import { VInput } from "@/workflow/types"
import { useSelector } from "@tanstack/react-store"
import { useState } from "react"
import { Input } from "../ui/input"


export default function VariableNameInput({ input, inputKey, onChange , unique = false }: { input: VInput<any>, inputKey: string, onChange: (inputKey: string, newValue: any) => void, unique?: boolean }) {

    const variableNames = useSelector(currentWorkflowStore, (s) => (s?.data?.nodes || []).filter(n => n.data.type === 'create-variable-node').map((n) => {
        if ('inputs' in n.data && n.data.inputs && 'b' in n.data.inputs) {
            return n.data.inputs.b.value
        }
        return null
    })).filter((v): v is string => !!v)

    const [name, setName] = useState(input.value)

    const [nameTaken, setNameTaken] = useState(false)

    const handleInput = (v: string) => {

        setName(v)

        if (variableNames.includes(v) && unique) {
            setNameTaken(true)
            return
        }

        setNameTaken(false)
        onChange(inputKey, v)
    }

    return (
        <div className="flex flex-col gap-1">
            <Input
                value={name}
                placeholder="variable name"
                onInput={e => handleInput(e.currentTarget.value.trim())}
            />

            {nameTaken && (
                <small className="text-destructive">variable name "{name}" is being used somewhere else</small>
            )}
        </div>
    )
}