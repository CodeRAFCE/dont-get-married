"use client";

import { useRef, useState } from "react";
import type { AlertMessage } from "@/components/forms/alert";
import { sendInvitation } from "../client/onboarding-client";
import { familyAlert } from "../copy";
import { validateFamilyEmail } from "../format";

export type FamilyRowStatus =
  "unsent" | "sending" | "sent" | "failed" | "duplicate";

export type FamilyRow = { id: number; email: string; status: FamilyRowStatus };

export type SendOutcome = { sent: number; failed: number };

const isQueued = (row: FamilyRow) =>
  row.status === "unsent" || row.status === "failed";

/**
 * Family members to invite as managers. Emails are queued locally, then sent
 * together; a retry sends only the unsent and failed ones.
 */
export function useFamilyInvites(
  ownEmail: string,
  partnerEmail: string | null,
) {
  const [input, setInputValue] = useState("");
  const [inputError, setInputError] = useState<string | null>(null);
  const [rows, setRows] = useState<FamilyRow[]>([]);
  const [busy, setBusy] = useState(false);
  const [alert, setAlert] = useState<AlertMessage | null>(null);
  const nextId = useRef(1);

  function setInput(value: string) {
    setInputValue(value);
    setInputError(null);
  }

  function add() {
    const email = input.trim();
    const problem = validateFamilyEmail(email, {
      ownEmail,
      partnerEmail,
      listed: rows.map((row) => row.email),
    });
    if (problem) {
      setInputError(problem);
      return;
    }
    setRows((prev) => [
      ...prev,
      { id: nextId.current++, email, status: "unsent" },
    ]);
    setInputValue("");
    setAlert(null);
  }

  function remove(id: number) {
    setRows((prev) => prev.filter((row) => row.id !== id));
    setAlert(null);
  }

  /** Sends the queue; resolves to the list's sent and failed counts. */
  async function sendAll(): Promise<SendOutcome> {
    const queue = rows.filter(isQueued);
    if (busy || queue.length === 0) {
      return {
        sent: rows.filter((row) => row.status === "sent").length,
        failed: rows.filter((row) => row.status === "failed").length,
      };
    }
    setBusy(true);
    setAlert(null);
    setRows((prev) =>
      prev.map((row) => (isQueued(row) ? { ...row, status: "sending" } : row)),
    );
    const outcomes = await Promise.all(
      queue.map(async (row): Promise<[number, FamilyRowStatus]> => {
        const result = await sendInvitation({
          email: row.email,
          role: "manager",
        });
        if (result.ok) {
          return [
            row.id,
            result.data.emailDelivery === "sent" ? "sent" : "failed",
          ];
        }
        return [
          row.id,
          result.error.code === "INVITATION_PENDING" ? "duplicate" : "failed",
        ];
      }),
    );
    const byId = new Map(outcomes);
    const updated = rows.map((row) => {
      const status = byId.get(row.id);
      return status ? { ...row, status } : row;
    });
    const count = (status: FamilyRowStatus) =>
      updated.filter((row) => row.status === status).length;
    setRows(updated);
    setBusy(false);
    setAlert(familyAlert(count("sent"), count("failed"), count("duplicate")));
    return { sent: count("sent"), failed: count("failed") };
  }

  const queued = rows.filter(isQueued).length;
  return {
    input,
    setInput,
    inputError,
    rows,
    busy,
    alert,
    add,
    remove,
    sendAll,
    queued,
    hasFailed: rows.some((row) => row.status === "failed"),
    sentEmails: rows
      .filter((row) => row.status === "sent")
      .map((row) => row.email),
  };
}

export type FamilyInvites = ReturnType<typeof useFamilyInvites>;
