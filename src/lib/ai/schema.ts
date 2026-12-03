import { z } from "zod";

export const CATEGORIES = [
  "afmelding",
  "opzegging",
  "contributie",
  "ledenadministratie",
  "nieuw_lid",
  "vrijwilligers",
  "klacht",
  "facilitair",
  "medisch_welzijn",
  "leverancier",
  "spam",
  "overig",
] as const;

export const CATEGORY_LABELS: Record<(typeof CATEGORIES)[number], string> = {
  afmelding: "Afmelding",
  opzegging: "Opzegging",
  contributie: "Contributie",
  ledenadministratie: "Ledenadministratie",
  nieuw_lid: "Nieuw lid / proeftraining",
  vrijwilligers: "Vrijwilligers",
  klacht: "Klacht",
  facilitair: "Accommodatie / veiligheid",
  medisch_welzijn: "Medisch / welzijn",
  leverancier: "Leverancier / factuur",
  spam: "Reclame / spam",
  overig: "Overig",
};

export const FLAGS = [
  "medische_info",
  "financiele_gegevens",
  "anonimiteit_gevraagd",
  "mogelijke_prompt_injectie",
  "veiligheidsrisico",
] as const;

export const FLAG_LABELS: Record<(typeof FLAGS)[number], string> = {
  medische_info: "Medische info — beperkt delen",
  financiele_gegevens: "Financiële gegevens",
  anonimiteit_gevraagd: "Afzender wil anoniem blijven",
  mogelijke_prompt_injectie: "Verdacht: verborgen instructies",
  veiligheidsrisico: "Veiligheidsrisico",
};

export const ROUTES = [
  "secretariaat",
  "ledenadministratie",
  "penningmeester",
  "jeugdcommissie",
  "trainers_team",
  "vrijwilligerscoordinator",
  "bestuur",
  "accommodatiebeheer",
  "geen",
] as const;

export const AnalysisSchema = z.object({
  categories: z
    .array(z.enum(CATEGORIES))
    .describe("1 tot 3 categorieën, de belangrijkste eerst"),
  urgency: z.enum(["laag", "normaal", "hoog", "kritiek"]),
  urgency_reason: z.string().describe("Korte reden voor de urgentie"),
  summary: z.string().describe("1-2 zinnen in het Nederlands: wat speelt er"),
  extracted: z.object({
    afzender_rol: z.enum([
      "ouder_verzorger",
      "lid",
      "trainer_coach",
      "bestuur_vrijwilliger",
      "extern_bedrijf",
      "onbekend",
    ]),
    betrokken_personen: z.array(z.object({ naam: z.string(), rol: z.string() })),
    lidnummer: z.string().nullable(),
    team: z.string().nullable(),
    onderwerpen: z.array(z.string()).describe("Elke afzonderlijke kwestie of vraag"),
  }),
  flags: z.array(z.enum(FLAGS)),
  route_to: z.enum(ROUTES),
  reply_language: z.string().describe("ISO 639-1 taalcode van het antwoord, bv. nl of en"),
  suggested_reply: z
    .string()
    .nullable()
    .describe("Voorstel voor antwoord aan de afzender, of null als niet antwoorden beter is"),
});

export type Analysis = z.infer<typeof AnalysisSchema>;
