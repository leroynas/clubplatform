// Vaste clubconfiguratie (seed + mapping Gmail-label → club).
export const CLUBS = [
  {
    slug: "zwaluwen",
    name: "VV De Zwaluwen",
    sport: "voetbal",
    imapFolder: "VV De Zwaluwen",
    plusTag: "zwaluwen",
    accountEmail: "secretariaat@vvdezwaluwen.example",
    accountName: "Secretariaat De Zwaluwen",
  },
  {
    slug: "rietveld",
    name: "HC Rietveld",
    sport: "hockey",
    imapFolder: "HC Rietveld",
    plusTag: "rietveld",
    accountEmail: "secretariaat@hcrietveld.example",
    accountName: "Secretariaat HC Rietveld",
  },
] as const;

export type ClubSlug = (typeof CLUBS)[number]["slug"];

export function plusAddress(gmailUser: string, tag: string) {
  const [local, domain] = gmailUser.split("@");
  return `${local}+${tag}@${domain}`;
}
