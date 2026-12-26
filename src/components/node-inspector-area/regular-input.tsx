import { VInput } from "@/workflow/types"
import { useState } from "react"
import { Input } from "../ui/input"


export default function RegularInput({ input, inputKey, onChange }: { input: VInput<any>, inputKey: string, onChange: (inputKey: string, newValue: any) => void }) {

    const [name, setName] = useState(input.value)

    const handleInput = (v: string) => {

        setName(v)
        onChange(inputKey, v.trim())
    }

    return (
        <div className="flex flex-col gap-1">
            <Input
                value={name}
                placeholder="value"
                type={input.type}
                onInput={e => handleInput(e.currentTarget.value)}
            />
        </div>
    )
}