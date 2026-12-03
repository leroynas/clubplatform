import type { AgendaEvent, Match, Team, Weekday } from "./types";

const DAY_OFFSET: Record<Weekday, number> = { ma: 0, di: 1, wo: 2, do: 3, vr: 4, za: 5, zo: 6 };

/** ISO-datum (YYYY-MM-DD) + n dagen, zonder tijdzone-gedoe. */
export function addDays(isoDate: string, days: number): string {
  const d = new Date(`${isoDate}T12:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

/**
 * Bouwt de agenda van één week: trainingen uit het vaste trainingsschema van
 * elk team, plus de opgegeven wedstrijden. `trainingExtras` voegt per
 * `${teamId}@${datum}` notities of afmeldingen toe.
 */
export function buildWeek(
  weekStart: string,
  teams: Team[],
  matches: Match[],
  trainingExtras: Record<string, Pick<AgendaEvent, "note" | "absences">> = {},
): AgendaEvent[] {
  const trainings: AgendaEvent[] = teams.flatMap((team) =>
    team.training.map((slot) => {
      const date = addDays(weekStart, DAY_OFFSET[slot.day]);
      return {
        id: `${team.id}-${date}-training`,
        date,
        start: slot.start,
        end: slot.end,
        kind: "training" as const,
        teamId: team.id,
        field: slot.field,
        ...trainingExtras[`${team.id}@${date}`],
      };
    }),
  );
  const games: AgendaEvent[] = matches.map((m) => ({
    ...m,
    id: `${m.teamId}-${m.date}-wedstrijd`,
    kind: "wedstrijd" as const,
  }));
  return [...trainings, ...games].sort(
    (a, b) => a.date.localeCompare(b.date) || a.start.localeCompare(b.start),
  );
}
