import { Check } from "lucide-react";

/** Positive confirmation under "Confirm new password". */
export function MatchHint({ id }: { id: string }) {
  return (
    <p
      id={id}
      className="mt-2 flex items-center gap-1.5 text-sm font-semibold text-success"
    >
      <Check className="size-3.5" aria-hidden="true" />
      Passwords match
    </p>
  );
}
