export type AlertKind = "error" | "warning" | "info" | "success";

/** A message about a whole form, shown by `FormAlert`. */
export type AlertMessage = {
  kind: AlertKind;
  title: string;
  body: string;
  /** Short reference such as "Error 500", shown under the body. */
  reference?: string;
};
