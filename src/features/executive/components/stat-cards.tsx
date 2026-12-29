import { Card } from "@/components/ui/card";
import { cn } from "@/lib/utils";

export type Stat = { label: string; value: number | string; note?: string };

export function StatCards({ items, className }: { items: Stat[]; className?: string }) {
  return (
    <div className={cn("grid grid-cols-2 gap-4 lg:grid-cols-3 2xl:grid-cols-6", className)}>
      {items.map(({ label, value, note }) => (
        <Card key={label} className="gap-1.5 rounded-2xl border p-5 shadow-none ring-0">
          <div className="text-sm text-muted-foreground">{label}</div>
          <div className="text-3xl font-bold leading-none">{value}</div>
          {note && <div className="text-xs text-muted-foreground">{note}</div>}
        </Card>
      ))}
    </div>
  );
}
