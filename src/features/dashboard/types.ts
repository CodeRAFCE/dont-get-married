import type {
  WorkspaceMember,
  WorkspaceWedding,
} from "@/features/workspace/types";

/** Everything the new-wedding dashboard renders, read on the server. */
export type DashboardView = {
  wedding: WorkspaceWedding & {
    title: string;
    /** IANA zone the countdown is counted in, such as `Asia/Kolkata`. */
    timezone: string;
  };
  me: WorkspaceMember;
  /** Events that are not archived. The timeline list arrives with EVT. */
  activeEventCount: number;
};
