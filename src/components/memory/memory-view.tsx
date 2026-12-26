import { useEffect, useState } from "react";
import { Button } from "../ui/button";
import { useWorkflowRunner } from "../workflow-runner-provider";
import { COLOR_TYPE_MAP } from "@/workflow/extras";

const views = ['variable', 'runtime']

const MemoryView = () => {

    const { runner } = useWorkflowRunner()

    const [memory, setMemory] = useState({ variable: {}, runtime: {} })

    const [currentView, setCurrentView] = useState<'variable' | 'runtime'>('variable')

    useEffect(() => {

        runner.current?.on('start', () => {
            setMemory({ variable: {}, runtime: {} })
        })

        runner.current?.on('memory-update', ({ type, data }) => {

            const obj = {} as any

            for (const [key, value] of data.entries()) {
                obj[key] = value
            }

            setMemory(p => ({ ...p, [type]: obj }))
        })
    }, [])

    return (
        <div className="w-full h-full flex border-t border-t-secondary/50">
            <nav className="w-50 space-y-2 flex flex-col p-4 border-r border-r-secondary/50">
                {views.map(v => (
                    <Button key={v} onClick={_ => setCurrentView(v as any)} size={'sm'} variant={v == currentView ? 'default' : 'ghost'}>
                        {v.toUpperCase()}
                    </Button>
                ))}
            </nav>
            <div className="flex-1 flex flex-col h-full">
                <header className="w-full grid grid-cols-2 border-b border-b-secondary/20">
                    <div className="p-2 grid place-items-center border-r border-r-secondary/20">{currentView == 'variable' ? 'NAME' : 'ADDRESS'}</div>
                    <div className="p-2 grid place-items-center">VALUE</div>
                </header>
                <div className="flex-1 overflow-auto">
                    {Object.entries(memory[currentView]).map(([name, value], i) => (
                        <div key={i} className="grid grid-cols-2 border-b border-b-secondary/20 w-full">
                            <div title={name} className="p-2 grid place-items-center border-r border-r-secondary/20 text-ellipsis truncate">
                                {currentView == 'variable' ?
                                    <p>{name}</p>
                                    :
                                    <p className="text-ellipsis truncate">{name.slice(0, 10)}...{name.slice(20, name.length)}</p>
                                }
                            </div>
                            <div
                                style={{
                                    //@ts-ignore
                                    color: COLOR_TYPE_MAP[typeof value] || 'var(--foreground)'
                                }}
                                className="p-2 grid place-items-center"
                            >{JSON.stringify(value)}</div>
                        </div>
                    ))}
                </div>
            </div>
        </div>
    );
}

export default MemoryView;