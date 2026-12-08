"use client";

import { useEffect, useRef, useState } from "react";
import { RotateCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ROUTES } from "@/lib/routes";
import { googleStartUrl } from "../client/auth-client";
import { GOOGLE_POPUP_CHANNEL, GOOGLE_RESULT_PARAM } from "../constants";
import {
  googleAlert,
  parseGoogleResult,
  type GoogleIntent,
  type GoogleResult,
} from "../copy";
import { safeNextPath } from "../format";
import { AlertAction } from "@/components/forms/alert-action";
import { FormAlert } from "@/components/forms/form-alert";
import { GoogleMark } from "./google-mark";
import { Spinner } from "@/components/forms/spinner";

type GoogleButtonProps = {
  intent: GoogleIntent;
  /** Outcome passed back after an unsuccessful full-page attempt. */
  result?: GoogleResult;
  /** Same-site page to open after signing in. */
  returnPath?: string | null;
  disabled?: boolean;
};

const POPUP_WIDTH = 500;
const POPUP_HEIGHT = 640;

/** Opens Google's account chooser in a centred popup window. */
function openPopup(url: string) {
  const left = Math.max(
    0,
    window.screenX + (window.outerWidth - POPUP_WIDTH) / 2,
  );
  const top = Math.max(
    0,
    window.screenY + (window.outerHeight - POPUP_HEIGHT) / 2,
  );
  return window.open(
    url,
    "mmm-google-sign-in",
    `popup,width=${POPUP_WIDTH},height=${POPUP_HEIGHT},left=${left},top=${top}`,
  );
}

/**
 * Starts Google sign-in in a popup and reports its outcome. If the browser
 * blocks the popup, the whole page goes to Google instead.
 */
export function GoogleButton({
  intent,
  result,
  returnPath,
  disabled,
}: GoogleButtonProps) {
  const [connecting, setConnecting] = useState(false);
  const [alert, setAlert] = useState(() =>
    result ? googleAlert(intent, result) : null,
  );
  const waiting = useRef(false);

  // Drop the outcome from the address bar so a refresh does not repeat it.
  useEffect(() => {
    if (!result) return;
    const url = new URL(window.location.href);
    url.searchParams.delete(GOOGLE_RESULT_PARAM);
    window.history.replaceState(window.history.state, "", url);
  }, [result]);

  // The popup's last page reports back on a same-origin channel.
  useEffect(() => {
    const channel = new BroadcastChannel(GOOGLE_POPUP_CHANNEL);
    channel.onmessage = (event: MessageEvent<unknown>) => {
      if (!waiting.current) return;
      const data = event.data as { status?: unknown; nextPath?: unknown };
      if (data?.status === "success") {
        waiting.current = false;
        setAlert(null);
        window.location.assign(safeNextPath(data.nextPath));
        return;
      }
      const outcome = parseGoogleResult(data?.status);
      if (!outcome) return;
      waiting.current = false;
      setConnecting(false);
      setAlert(googleAlert(intent, outcome));
    };
    return () => channel.close();
  }, [intent]);

  // Closing the popup returns focus here. Google's pages cut the link to the
  // popup, so focus is the only signal: treat it as cancelled, but keep
  // listening in case the popup was still open and reports back later.
  useEffect(() => {
    function onFocus() {
      window.setTimeout(() => {
        if (!waiting.current) return;
        setConnecting(false);
        setAlert(googleAlert(intent, "cancelled"));
      }, 1000);
    }
    function onPageShow(event: PageTransitionEvent) {
      if (event.persisted) setConnecting(false);
    }
    window.addEventListener("focus", onFocus);
    window.addEventListener("pageshow", onPageShow);
    return () => {
      window.removeEventListener("focus", onFocus);
      window.removeEventListener("pageshow", onPageShow);
    };
  }, [intent]);

  function start() {
    setAlert(null);
    setConnecting(true);
    const popup = openPopup(googleStartUrl(intent, "popup", returnPath));
    if (popup) {
      waiting.current = true;
      popup.focus();
      return;
    }
    window.location.assign(googleStartUrl(intent, "redirect", returnPath));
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
        {alert?.action === "forgotPassword" ? (
          <AlertAction href={ROUTES.forgotPassword}>Reset password</AlertAction>
        ) : (
          <AlertAction icon={RotateCw} onClick={start}>
            Try Google again
          </AlertAction>
        )}
      </FormAlert>
    </>
  );
}
