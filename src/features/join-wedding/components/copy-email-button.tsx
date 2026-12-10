"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Copy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { COPIED_MS } from "../constants";
import { TOASTS, WAITING } from "../copy";

type CopyEmailButtonProps = {
  email: string;
  onToast: (text: string) => void;
  className?: string;
};

/** Copies the registered email so it can be sent to a wedding's admin. */
export function CopyEmailButton({
  email,
  onToast,
  className,
}: CopyEmailButtonProps) {
  const [copied, setCopied] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

  useEffect(() => () => clearTimeout(timer.current), []);

  async function copy() {
    try {
      await navigator.clipboard.writeText(email);
    } catch {
      onToast(TOASTS.copyFailed);
      return;
    }
    setCopied(true);
    onToast(TOASTS.copied);
    clearTimeout(timer.current);
    timer.current = setTimeout(() => setCopied(false), COPIED_MS);
  }

  return (
    <Button
      variant="outline"
      size="md"
      className={className}
      onClick={() => void copy()}
    >
      {copied ? (
        <Check strokeWidth={2.5} aria-hidden="true" />
      ) : (
        <Copy aria-hidden="true" />
      )}
      {copied ? WAITING.copied : WAITING.copy}
    </Button>
  );
}
