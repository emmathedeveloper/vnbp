import { useEffect, useState } from "react"
import { Select, SelectContent, SelectGroup, SelectItem, SelectLabel, SelectTrigger, SelectValue } from "./ui/select"
import { CodeGenerator, SupportedLanguages } from "@/workflow/code-generators"
import { useSelector } from "@tanstack/react-store"
import { currentWorkflowStore } from "@/lib/store"
import { Button } from "./ui/button"
import { CopyIcon } from "lucide-react"
import { createHighlighter, type Highlighter } from "shiki"
import { createJavaScriptRegexEngine } from "shiki/engine/javascript"
import { toast } from "sonner"


const languages: SupportedLanguages[] = ['javascript', 'python']

const codeGenerator = new CodeGenerator()

let highlighterPromise: Promise<Highlighter> | null = null

const getHighlighter = () => {
    if (!highlighterPromise) {
        // Use the pure JS regex engine so Shiki doesn't load Oniguruma WASM (which calls
        // Response.prototype.bytes(), unsupported in Electron 30 / Chromium 124).
        highlighterPromise = createHighlighter({
            themes: ['vitesse-dark'],
            langs: languages,
            engine: createJavaScriptRegexEngine(),
        })
    }
    return highlighterPromise
}

const CodeView = () => {

    const workflow = useSelector(currentWorkflowStore)

    const [selectedLanguage, setSelectedLanguage] = useState<SupportedLanguages>('javascript')

    const [code, setCode] = useState('')

    const [codeWithHighlighting, setCodeWithHighlighting] = useState('')

    const handleCopy = (text: string) => {
        navigator?.clipboard.writeText(text).then(_ => {
            toast.success("Code copied")
        })
    }

    useEffect(() => {
        if (!workflow) return

        const generated = codeGenerator.generate(selectedLanguage, workflow.data.nodes, workflow.data.edges)

        setCode(generated)

        let cancelled = false
        getHighlighter().then((highlighter) => {
            if (cancelled) return
            setCodeWithHighlighting(
                highlighter.codeToHtml(generated, {
                    lang: selectedLanguage,
                    theme: 'vitesse-dark',
                })
            )
        })

        return () => {
            cancelled = true
        }
    }, [selectedLanguage])

    return (
        <div className="size-full flex flex-col gap-1">
            <div className="flex items-center justify-between">
                <Select
                    value={selectedLanguage}
                    onValueChange={v => setSelectedLanguage(v ?? 'python')}
                >
                    <SelectTrigger className={"w-50"}>
                        <SelectValue placeholder="Select a variable" />
                    </SelectTrigger>
                    <SelectContent className={"bg-background"}>
                        <SelectGroup>
                            <SelectLabel>Languages</SelectLabel>
                            {languages.map(name => (
                                <SelectItem key={name} value={name}>
                                    {name}
                                </SelectItem>
                            ))}
                        </SelectGroup>
                    </SelectContent>
                </Select>

                <Button onClick={_ => handleCopy(code)} size={'sm'}>
                    COPY CODE
                    <CopyIcon />
                </Button>
            </div>

            <div className="flex-1 overflow-y-auto min-h-0 p-2">
                <div dangerouslySetInnerHTML={{ __html: codeWithHighlighting }}></div>
            </div>
        </div>
    );
}

export default CodeView;