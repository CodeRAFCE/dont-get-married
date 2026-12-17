import type { Metadata } from "next";
import { requirePageSession } from "@/features/auth/services/require-page-session";
import {
  ENTRY_PARAM,
  INVITE_ID_PARAM,
} from "@/features/join-wedding/constants";
import {
  joinWeddingPath,
  parseEntry,
  parseInvitationRef,
} from "@/features/join-wedding/format";
import { JoinWeddingPage } from "@/features/join-wedding/join-wedding-page";
import { INVITE_TOKEN_PARAM } from "@/features/wedding/constants";
import { getCurrentMembership } from "@/features/wedding/services/membership";
import { coupleLabel } from "@/features/wedding/title";

export const metadata: Metadata = {
  title: "Join a wedding · Make My Marriage",
  robots: { index: false },
};

export default async function JoinWedding({
  searchParams,
}: PageProps<"/join-wedding">) {
  const params = await searchParams;
  const entry = parseEntry(params[ENTRY_PARAM]);
  const initialRef = parseInvitationRef({
    token: params[INVITE_TOKEN_PARAM],
    invite: params[INVITE_ID_PARAM],
  });
  const returnPath = joinWeddingPath(entry, initialRef);
  const { user } = await requirePageSession(returnPath);
  const current = await getCurrentMembership(user._id);

  return (
    <JoinWeddingPage
      email={user.email}
      entry={entry}
      membership={
        current && {
          coupleLabel: coupleLabel(current.wedding),
          weddingDate: current.wedding.weddingDate,
          location: current.wedding.location ?? null,
          role: current.membership.role,
        }
      }
      initialRef={initialRef}
      returnPath={returnPath}
    />
  );
}
