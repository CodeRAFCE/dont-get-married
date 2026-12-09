/** "Ananya & Kabir’s Wedding", or "" until both names are filled in. */
export function defaultWeddingTitle(partnerOne: string, partnerTwo: string) {
  const a = partnerOne.trim();
  const b = partnerTwo.trim();
  return a && b ? `${a} & ${b}’s Wedding` : "";
}

/** "Ananya & Kabir", how invitations name the couple. */
export function coupleLabel(wedding: {
  partnerOneName: string;
  partnerTwoName: string;
}) {
  return `${wedding.partnerOneName} & ${wedding.partnerTwoName}`;
}
