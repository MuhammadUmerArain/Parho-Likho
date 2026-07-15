import { Card } from "@/components/ui/card";
import { Construction } from "lucide-react";

export function ComingSoon({ title, body }: { title: string; body: string }) {
  return (
    <div className="mx-auto max-w-4xl">
      <Card className="p-10 text-center">
        <div className="mx-auto grid size-12 place-items-center rounded-full bg-primary/10 text-primary">
          <Construction className="size-6" />
        </div>
        <h1 className="mt-4 font-display text-2xl font-semibold">{title}</h1>
        <p className="mt-2 text-muted-foreground max-w-lg mx-auto">{body}</p>
        <p className="mt-6 text-xs uppercase tracking-wider text-muted-foreground">Coming in the next milestone</p>
      </Card>
    </div>
  );
}
