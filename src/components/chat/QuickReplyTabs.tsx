import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";

export interface QuickReplyTabsProps {
  groups: {
    id: string;
    label: string;
    options: { id: string; label: string; prompt: string }[];
  }[];
  onSelect: (prompt: string) => void;
  disabled?: boolean;
  compact?: boolean;
  className?: string;
}

export function QuickReplyTabs({
  groups,
  onSelect,
  disabled = false,
  compact = false,
  className = ""
}: QuickReplyTabsProps) {
  const activeId = groups[0]?.id || "explore";

  return (
    <div className={`w-full ${className}`}>
      <Tabs defaultValue={activeId} className="w-full">
        <TabsList className={`w-full overflow-x-auto gap-1 p-1 rounded-xl bg-muted/60 supports-[backdrop-filter]:backdrop-blur ${compact ? "h-auto" : ""}`}>
          {groups.map((g) => (
            <TabsTrigger
              key={g.id}
              value={g.id}
              className="shrink-0 rounded-md px-3 py-2 data-[state=active]:bg-background data-[state=active]:text-foreground"
            >
              {g.label}
            </TabsTrigger>
          ))}
        </TabsList>

        {groups.map((g) => (
          <TabsContent key={g.id} value={g.id} className="mt-2">
            <div className={`grid gap-2 ${compact ? "grid-cols-1" : "grid-cols-1 sm:grid-cols-2"}`}>
              {g.options.map((opt) => (
                <Button
                  key={opt.id}
                  type="button"
                  variant="outline"
                  size="sm"
                  className="justify-start text-left"
                  disabled={disabled}
                  onClick={() => onSelect(opt.prompt)}
                >
                  {opt.label}
                </Button>
              ))}
            </div>
          </TabsContent>
        ))}
      </Tabs>
    </div>
  );
}
