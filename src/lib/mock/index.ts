import "server-only";
import { notFound } from "next/navigation";
import { rietveld } from "./rietveld";
import { zwaluwen } from "./zwaluwen";
import type { ClubMockData, ClubSlug } from "./types";

export * from "./types";

// Elke club heeft een eigen databestand. Pagina's halen de data altijd op via
// de slug van de club uit de sessie (die via RLS is vastgesteld), nooit via
// een URL-parameter — zo ziet een Zwaluwen-gebruiker nooit Rietveld-namen.
const DATA: Record<ClubSlug, ClubMockData> = { zwaluwen, rietveld };

export function isClubSlug(slug: string): slug is ClubSlug {
  return Object.hasOwn(DATA, slug);
}

export function getMockData(slug: ClubSlug): ClubMockData {
  return DATA[slug];
}

/** Voor pagina's: nepdata van de club van de ingelogde gebruiker, anders 404. */
export function requireMockData(slug: string): ClubMockData {
  if (!isClubSlug(slug)) notFound();
  return DATA[slug];
}
