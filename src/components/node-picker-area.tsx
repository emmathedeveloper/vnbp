import { defaultNodes } from "@/workflow/default-nodes";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DragEvent, useMemo, useState } from "react";
import { VNodeType } from "@/workflow/types";
import { SearchIcon, XIcon } from "lucide-react";
import { cn } from "@/lib/utils";

type NodeCategory =
  | "All"
  | "Control Flow"
  | "Math"
  | "Comparison"
  | "Variables"
  | "Values"
  | "I/O";

const CATEGORIES: NodeCategory[] = [
  "All",
  "Control Flow",
  "Math",
  "Comparison",
  "Variables",
  "Values",
  "I/O",
];

const NODE_CATEGORY_MAP: Record<VNodeType, Exclude<NodeCategory, "All">> = {
  "start-node": "Control Flow",
  "end-node": "Control Flow",
  "if-node": "Control Flow",
  "loop-node": "Control Flow",
  "break-node": "Control Flow",
  "continue-node": "Control Flow",
  "add-node": "Math",
  "subtract-node": "Math",
  "multiply-node": "Math",
  "divide-node": "Math",
  "modulus-node": "Math",
  "eq-node": "Comparison",
  "strict-eq-node": "Comparison",
  "greater-than-node": "Comparison",
  "less-than-node": "Comparison",
  "create-variable-node": "Variables",
  "set-variable-node": "Variables",
  "get-variable-node": "Variables",
  "number-node": "Values",
  "string-node": "Values",
  "boolean-node": "Values",
  "convert-to-integer-node": "Values",
  "convert-to-float-node": "Values",
  "input-node": "I/O",
  "output-node": "I/O",
};

export default function NodePickerArea() {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState<NodeCategory>("All");

  const onDragStart = (event: DragEvent, nodeType: VNodeType) => {
    event.dataTransfer.setData("application/reactflow", nodeType);
    event.dataTransfer.effectAllowed = "move";
  };

  const filteredNodes = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();

    return defaultNodes.filter((n) => {
      const category = NODE_CATEGORY_MAP[n.data.type];
      const matchesCategory =
        selectedCategory === "All" || category === selectedCategory;

      if (!matchesCategory) return false;
      if (!query) return true;

      return (
        n.data.name.toLowerCase().includes(query) ||
        n.data.type.toLowerCase().includes(query) ||
        category.toLowerCase().includes(query)
      );
    });
  }, [searchQuery, selectedCategory]);

  const groupedNodes = useMemo(() => {
    const groups = new Map<Exclude<NodeCategory, "All">, typeof filteredNodes>();
    for (const node of filteredNodes) {
      const category = NODE_CATEGORY_MAP[node.data.type];
      const existing = groups.get(category) ?? [];
      existing.push(node);
      groups.set(category, existing);
    }
    return CATEGORIES.filter(
      (cat): cat is Exclude<NodeCategory, "All"> =>
        cat !== "All" && groups.has(cat)
    ).map((category) => ({
      category,
      nodes: groups.get(category)!,
    }));
  }, [filteredNodes]);

  return (
    <div className="w-75 h-full flex flex-col gap-2 p-2">
      <div className="flex flex-col gap-2 shrink-0">
        <div className="relative">
          <SearchIcon
            size={14}
            className="absolute left-2.5 top-1/2 -translate-y-1/2 text-muted-foreground pointer-events-none"
          />
          <Input
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search nodes..."
            className="pl-8 pr-7 h-8 text-xs"
          />
          {searchQuery && (
            <button
              type="button"
              onClick={() => setSearchQuery("")}
              className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground cursor-pointer"
              aria-label="Clear search"
            >
              <XIcon size={14} />
            </button>
          )}
        </div>

        <div className="flex flex-wrap gap-1">
          {CATEGORIES.map((category) => {
            const active = selectedCategory === category;
            return (
              <button
                key={category}
                type="button"
                onClick={() => setSelectedCategory(category)}
                className={cn(
                  "px-2 py-0.5 text-[10px] font-semibold uppercase border transition-colors cursor-pointer",
                  active
                    ? "bg-primary text-primary-foreground border-primary"
                    : "bg-card text-muted-foreground border-border hover:text-foreground"
                )}
              >
                {category}
              </button>
            );
          })}
        </div>
      </div>

      <div className="flex-1 w-full overflow-y-auto space-y-3 pr-1">
        {groupedNodes.length === 0 ? (
          <p className="text-xs text-muted-foreground text-center py-6">
            No matching nodes found.
          </p>
        ) : (
          groupedNodes.map(({ category, nodes }) => (
            <div key={category} className="space-y-1.5">
              {selectedCategory === "All" && (
                <h3 className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground px-0.5">
                  {category}
                </h3>
              )}
              <div className="space-y-2">
                {nodes.map((n) => (
                  <Card
                    key={n.data.type}
                    draggable={true}
                    onDragStart={(e) => onDragStart(e, n.data.type)}
                    className="p-0! cursor-grab"
                  >
                    <CardContent className="p-0">
                      <div className="bg-primary px-2 py-4 w-full h-5 overflow-visible! flex items-center justify-between">
                        <b className="text-primary-foreground text-xs">
                          {n.data.name.toUpperCase() || "NODE"}
                        </b>
                        <span className="text-[9px] text-primary-foreground/70 uppercase">
                          {NODE_CATEGORY_MAP[n.data.type]}
                        </span>
                      </div>
                      <div className="h-10 w-full overflow-visible!" />
                    </CardContent>
                  </Card>
                ))}
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
}
