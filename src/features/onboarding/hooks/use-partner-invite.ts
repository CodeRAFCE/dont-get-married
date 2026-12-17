"use client";

import { useState } from "react";
import type { AlertMessage } from "@/components/forms/alert";
import { sendInvitation } from "../client/onboarding-client";
import { PARTNER_ALERTS } from "../copy";
import { validatePartnerEmail } from "../format";

export type PartnerStatus = "idle" | "sending" | "sent" | "failed";

/** Invites the partner as an equal admin (one invitation). */
export function usePartnerInvite(ownEmail: string) {
  const [email, setEmailValue] = useState("");
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [status, setStatus] = useState<PartnerStatus>("idle");
  const [alert, setAlert] = useState<AlertMessage | null>(null);

  function setEmail(value: string) {
    setEmailValue(value);
    setFieldError(null);
    setAlert(null);
    if (status === "failed") setStatus("idle");
  }

  async function send() {
    if (status === "sending") return;
    const trimmed = email.trim();
    const problem = validatePartnerEmail(trimmed, ownEmail);
    if (problem) {
      setFieldError(problem);
      setAlert(null);
      return;
    }
    setEmailValue(trimmed);
    setFieldError(null);
    setAlert(null);
    setStatus("sending");
    const result = await sendInvitation({ email: trimmed, role: "admin" });
    if (result.ok) {
      const delivered = result.data.emailDelivery === "sent";
      setStatus(delivered ? "sent" : "failed");
      setAlert(delivered ? null : PARTNER_ALERTS.failed);
      return;
    }
    setStatus("idle");
    const { code } = result.error;
    setAlert(
      code === "INVITATION_PENDING"
        ? PARTNER_ALERTS.duplicate
        : code === "NETWORK_ERROR"
          ? PARTNER_ALERTS.network
          : PARTNER_ALERTS.server,
    );
  }

  return {
    email,
    setEmail,
    fieldError,
    status,
    alert,
    send: () => void send(),
    /** The invited address once sent, for the preview and family checks. */
    invitedEmail: status === "sent" ? email : null,
  };
}

export type PartnerInvite = ReturnType<typeof usePartnerInvite>;
