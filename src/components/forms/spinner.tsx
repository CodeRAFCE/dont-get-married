import { LoaderCircle } from "lucide-react";
import { cn } from "@/lib/utils";

/** Decorative busy indicator; pair it with visible text such as "Sending…". */
export function Spinner({ className }: { className?: string }) {
  return (
    <LoaderCircle
      aria-hidden="true"
      className={cn(
        "animate-spin motion-reduce:animate-[spin_2.4s_linear_infinite]",
        className,
      )}
    />
  );
}
