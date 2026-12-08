export type OrganizerRole = "admin" | "manager";

/** What the shell shows about the wedding: names, date and place. */
export type WorkspaceWedding = {
  partnerOneName: string;
  partnerTwoName: string;
  /** `YYYY-MM-DD` */
  weddingDate: string;
  location?: string;
};

/** The signed-in organizer, as this wedding knows them. */
export type WorkspaceMember = {
  fullName: string;
  email: string;
  role: OrganizerRole;
};

/** Workspace pages that have a nav entry or menu item. */
export type WorkspacePage = "dashboard" | "events" | "account";
