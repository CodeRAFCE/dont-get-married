/** Two letters for an avatar, from a full name. */
export function initialsFromName(name: string) {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const letters =
    words.length > 1
      ? `${words[0][0]}${words[words.length - 1][0]}`
      : (words[0] ?? "").slice(0, 2);
  return (letters || "?").toUpperCase();
}

/** Two letters for an avatar, from an email's local part. */
export function initialsFromEmail(email: string) {
  const letters = (email.split("@")[0] ?? "").replace(/[^A-Za-z]/g, "");
  return (letters.slice(0, 2) || "?").toUpperCase();
}
