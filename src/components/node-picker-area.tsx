import { defaultNodes } from "@/workflow/default-nodes";
import { Card, CardContent } from "@/components/ui/card";
import { DragEvent } from "react";
import { VNodeType } from "@/workflow/types";


export default function NodePickerArea() {

  const onDragStart = (event: DragEvent, nodeType: VNodeType) => {
    event.dataTransfer.setData('application/reactflow', nodeType);
    event.dataTransfer.effectAllowed = 'move';
  };

  return (
    <div className="w-75 h-full flex flex-col">
      <div>
      </div>
      <div className="flex-1 w-full overflow-y-auto space-y-2 px-2">
        {defaultNodes.map((n , i) => (
          <Card
            key={i}
            draggable={true}
            onDragStart={e => onDragStart(e , n.data.type)}
            className="p-0! cursor-grab"
          >
            <CardContent className="p-0">
              <div className="bg-primary px-2 py-4 w-full h-5 overflow-visible! flex items-center">
                <b className="text-primary-foreground">{n.data.name.toUpperCase() || 'NODE'}</b>
              </div>
              <div className="h-15 w-full overflow-visible!">
              </div>
            </CardContent>
          </Card>
        ))}
      </div>
    </div>
  );
}
