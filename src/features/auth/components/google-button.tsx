"use client";

import { useEffect, useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { googleStartUrl } from "../client/auth-client";
import { GOOGLE_RESULT_PARAM } from "../constants";
import { googleAlert, type GoogleIntent, type GoogleResult } from "../copy";
import { AlertAction } from "./alert-action";
import { FormAlert } from "./form-alert";
import { GoogleMark } from "./google-mark";
import { Spinner } from "./spinner";

type GoogleButtonProps = {
  intent: GoogleIntent;
  /** Outcome passed back by the auth API after an unsuccessful attempt. */
  result?: GoogleResult;
  disabled?: boolean;
};

/** Starts Google sign-in with a full-page redirect and reports its outcome. */
export function GoogleButton({ intent, result, disabled }: GoogleButtonProps) {
  const [connecting, setConnecting] = useState(false);
  const [alert, setAlert] = useState(() =>
    result ? googleAlert(intent, result) : null,
  );

  // Drop the outcome from the address bar so a refresh does not repeat it.
  useEffect(() => {
    if (!result) return;
    const url = new URL(window.location.href);
    url.searchParams.delete(GOOGLE_RESULT_PARAM);
    window.history.replaceState(window.history.state, "", url);
  }, [result]);

  // Coming back with the browser's Back button restores this page from cache.
  useEffect(() => {
    function reset(event: PageTransitionEvent) {
      if (event.persisted) setConnecting(false);
    }
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  function start() {
    setConnecting(true);
    setAlert(null);
    window.location.assign(googleStartUrl(intent));
  }

  return (
    <>
      <Button
        variant="outline"
        size="lg"
        className="w-full bg-surface"
        disabled={disabled || connecting}
        onClick={start}
      >
        {connecting ? (
          <>
            <Spinner className="size-5" />
            <span>Connecting to Google…</span>
          </>
        ) : (
          <>
            <GoogleMark className="size-5" />
            <span>Continue with Google</span>
          </>
        )}
      </Button>
      <FormAlert alert={alert} className="mt-3 empty:mt-0">
        <AlertAction icon={RotateCw} onClick={start}>
          Try Google again
        </AlertAction>
      </FormAlert>
    </>
  );
}
