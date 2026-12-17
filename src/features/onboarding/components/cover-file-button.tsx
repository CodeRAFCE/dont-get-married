import type { ReactNode } from "react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { COVER_ACCEPT } from "../constants";

type CoverFileButtonProps = {
  /** The hidden input's id; one picker per id on the page. */
  id: string;
  onPick: (file: File | undefined) => void;
  describedBy?: string;
  className?: string;
  children: ReactNode;
};

/** An outline button that opens the cover file picker. */
export function CoverFileButton({
  id,
  onPick,
  describedBy,
  className,
  children,
}: CoverFileButtonProps) {
  return (
    <>
      <label
        htmlFor={id}
        className={cn(
          buttonVariants({ variant: "outline", size: "md" }),
          "cursor-pointer",
          className,
        )}
      >
        {children}
      </label>
      <input
        id={id}
        className="sr-only"
        type="file"
        accept={COVER_ACCEPT}
        aria-describedby={describedBy}
        onChange={(event) => {
          onPick(event.target.files?.[0]);
          event.target.value = "";
        }}
      />
    </>
  );
}
