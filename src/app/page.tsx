import { CheckCircle2 } from "lucide-react";
import { Card } from "@/components/ui/card";

export default function Home() {
  return (
    <main className="grid min-h-svh place-items-center px-4 py-8">
      <Card className="w-full max-w-md space-y-2 p-6 sm:p-8">
        <h1 className="font-display text-4xl leading-tight font-semibold text-primary">
          Make My Marriage
        </h1>
        <p className="flex items-center gap-2 text-muted-foreground">
          <CheckCircle2
            aria-hidden="true"
            className="size-5 shrink-0 text-success"
          />
          Development scaffold is ready.
        </p>
      </Card>
    </main>
  );
}
