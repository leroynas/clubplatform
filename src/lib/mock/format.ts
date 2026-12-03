// Weergavehelpers voor de schermen (NL-notatie, maskering, labels).
import type { Tone } from "@/components/ui";
import { STATUS as INBOX_STATUS, URGENCY as INBOX_URGENCY } from "@/app/(app)/inbox/labels";
import { CATEGORY_LABELS } from "@/lib/ai/schema";
import type {
  ContributionStatus,
  MemberRole,
  MemberStatus,
  ShiftRole,
  Team,
  Weekday,
} from "./types";

const TZ = "Europe/Amsterdam";

const euroFmt = new Intl.NumberFormat("nl-NL", { style: "currency", currency: "EUR" });
const euroRoundFmt = new Intl.NumberFormat("nl-NL", {
  style: "currency",
  currency: "EUR",
  maximumFractionDigits: 0,
});

export function euro(amount: number, opts: { round?: boolean } = {}) {
  return (opts.round ? euroRoundFmt : euroFmt).format(amount);
}

/** Datum zonder tijd (YYYY-MM-DD) in NL-notatie. */
export function formatDate(
  isoDate: string,
  style: "kort" | "lang" | "dag" | "dagkort" = "kort",
) {
  const d = new Date(`${isoDate.slice(0, 10)}T12:00:00Z`);
  const options: Intl.DateTimeFormatOptions =
    style === "lang"
      ? { weekday: "long", day: "numeric", month: "long", year: "numeric" }
      : style === "dag"
        ? { weekday: "long", day: "numeric", month: "long" }
        : style === "dagkort"
          ? { weekday: "short", day: "numeric", month: "short" }
          : { day: "numeric", month: "short", year: "numeric" };
  const out = new Intl.DateTimeFormat("nl-NL", { ...options, timeZone: TZ }).format(d);
  return out.charAt(0).toUpperCase() + out.slice(1);
}

/** Tijdstip (timestamptz) in NL-notatie, Amsterdamse tijd. */
export function formatDateTime(iso: string) {
  return new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: TZ,
  }).format(new Date(iso));
}

export function amsterdamHour(date = new Date()) {
  return Number(
    new Intl.DateTimeFormat("nl-NL", { hour: "numeric", hour12: false, timeZone: TZ }).format(date),
  );
}

/** "sandra.dewit@example.nl" → "s••••••@example.nl" */
export function maskEmail(email: string) {
  const [local, domain] = email.split("@");
  if (!domain) return "••••";
  return `${local.slice(0, 1)}${"•".repeat(Math.min(6, Math.max(3, local.length - 1)))}@${domain}`;
}

export function maskPhone(last2: string) {
  return `06-•••• ••${last2}`;
}

export const DAY_SHORT: Record<Weekday, string> = {
  ma: "Ma", di: "Di", wo: "Wo", do: "Do", vr: "Vr", za: "Za", zo: "Zo",
};
export const DAY_LONG: Record<Weekday, string> = {
  ma: "Maandag", di: "Dinsdag", wo: "Woensdag", do: "Donderdag", vr: "Vrijdag", za: "Zaterdag", zo: "Zondag",
};

export function trainingSummary(team: Team) {
  return team.training.map((s) => `${DAY_SHORT[s.day]} ${s.start}–${s.end}`).join(" · ");
}

export const MEMBER_STATUS: Record<MemberStatus, { label: string; tone: Tone }> = {
  actief: { label: "Actief", tone: "green" },
  nieuw: { label: "Nieuw", tone: "blue" },
  proeflid: { label: "Proeflid", tone: "purple" },
  opgezegd: { label: "Opgezegd", tone: "red" },
  slapend: { label: "Slapend", tone: "slate" },
};

export const ROLE_LABEL: Record<MemberRole, string> = {
  speler: "Speler",
  trainer: "Trainer",
  coach: "Coach",
  teammanager: "Teammanager",
  scheidsrechter: "Scheidsrechter",
  bestuurslid: "Bestuurslid",
  vrijwilliger: "Vrijwilliger",
  "niet-spelend lid": "Niet-spelend lid",
};

export const CONTRIBUTION_STATUS: Record<ContributionStatus, { label: string; tone: Tone }> = {
  betaald: { label: "Betaald", tone: "green" },
  open: { label: "Open", tone: "amber" },
  termijnregeling: { label: "Termijnregeling", tone: "blue" },
  vrijgesteld: { label: "Vrijgesteld", tone: "slate" },
};

export const SHIFT_ROLE: Record<ShiftRole, { label: string; tone: Tone }> = {
  bardienst: { label: "Bardienst", tone: "amber" },
  scheidsrechter: { label: "Scheidsrechter", tone: "purple" },
  trainer: { label: "Trainer", tone: "blue" },
  materiaal: { label: "Materiaal/velden", tone: "slate" },
  wedstrijdsecretariaat: { label: "Wedstrijdsecretariaat", tone: "green" },
};

// ---------------------------------------------------------------- inbox (echt)

export type Urgency = "laag" | "normaal" | "hoog" | "kritiek";
export type EmailStatus = "nieuw" | "in_behandeling" | "afgehandeld" | "genegeerd";

// Eén bron van waarheid: dezelfde labels als de inbox en het AI-schema.
export const URGENCY = INBOX_URGENCY as Record<Urgency, { label: string; tone: Tone; rank: number }>;
export const EMAIL_STATUS = INBOX_STATUS as Record<EmailStatus, { label: string; tone: Tone }>;
export const CATEGORY_LABEL: Record<string, string> = CATEGORY_LABELS;

export const categoryLabel = (c: string) => CATEGORY_LABEL[c] ?? c;
