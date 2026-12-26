import { useState } from "react";
import { Button } from "./ui/button";
import { ChevronUpIcon } from "lucide-react";
import { cn } from "@/lib/utils";
import LogsPane from "./logs/main-pane";
import MemoryView from "./memory/memory-view";

const views = ['logs', 'memory']

const BottomPane = () => {

    const [collapsed, setCollapsed] = useState(true)

    const [currentView, setCurrentView] = useState<'logs' | 'memory'>('logs')

    return (
        <div style={{ transform: `translateY(${collapsed ? 'calc(100% - 40px)' : '0px'})` }} className="w-full absolute bottom-0 left-0 bg-background transition-transform">
            <div className="h-10 w-full flex items-center justify-between">
                <div className="flex items-center gap-2">
                    {views.map(v => (
                        <Button key={v} onClick={_ => setCurrentView(v as any)} size={'sm'} variant={v == currentView ? 'default' : 'ghost'}>
                            {v.toUpperCase()}
                        </Button>
                    ))}
                </div>

                <Button onClick={_ => setCollapsed(!collapsed)} variant={'ghost'} size={'icon'}>
                    <ChevronUpIcon className={cn(
                        collapsed ? 'rotate-0' : 'rotate-180',
                        'transition-transform'
                    )} />
                </Button>
            </div>
            <div className="h-100 w-full">
                {currentView == 'logs' && <LogsPane />}
                {currentView == 'memory' && <MemoryView />}
            </div>
        </div>
    );
}

export default BottomPane;