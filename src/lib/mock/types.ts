// Types voor de nepdata van de voorbeeldschermen (leden, teams, agenda, ...).
// Alles is fictief; er staan bewust geen IBAN's, BSN's of volledige
// contactgegevens in.

export type ClubSlug = "zwaluwen" | "rietveld";

export type Weekday = "ma" | "di" | "wo" | "do" | "vr" | "za" | "zo";

export type ClubInfo = {
  officialName: string;
  shortName: string;
  founded: number;
  federation: "KNVB" | "KNHB";
  federationCode: string;
  kvk: string;
  sportpark: string;
  address: string;
  website: string;
  generalEmail: string;
  colors: string;
  totalMembers: number;
  season: string;
  fields: { name: string; surface: string; lighting: boolean }[];
};

export type MemberRole =
  | "speler"
  | "trainer"
  | "coach"
  | "teammanager"
  | "scheidsrechter"
  | "bestuurslid"
  | "vrijwilliger"
  | "niet-spelend lid";

export type MemberStatus = "actief" | "nieuw" | "proeflid" | "opgezegd" | "slapend";

export type Member = {
  id: string;
  lidnummer: string;
  name: string;
  birthYear: number;
  teamId: string | null;
  roles: MemberRole[];
  status: MemberStatus;
  memberSince: string; // ISO-datum
  /** Fictief adres; wordt in de UI altijd gemaskeerd getoond. */
  email: string;
  /** Alleen de laatste twee cijfers; het volledige nummer staat in Sportlink. */
  phoneLast2: string;
  guardian?: { name: string; relation: "moeder" | "vader" | "verzorger"; email: string };
  /** Er is gevoelige informatie vastgelegd. De inhoud staat bewust NIET in deze data. */
  sensitive?: { kind: "medisch"; visibleTo: string };
  remark?: string;
};

export type TrainingSlot = { day: Weekday; start: string; end: string; field: string };

export type Team = {
  id: string;
  name: string;
  fullName: string;
  category: "jeugd" | "senioren";
  trainers: string[];
  teamManager?: string;
  players: number;
  training: TrainingSlot[];
  competition: string;
};

export type AgendaEvent = {
  id: string;
  date: string; // ISO-datum
  start: string;
  end: string;
  kind: "training" | "wedstrijd";
  teamId: string;
  field: string;
  opponent?: string;
  home?: boolean;
  /** undefined = n.v.t. (training/uitwedstrijd), null = nog niet ingedeeld. */
  referee?: string | null;
  note?: string;
  absences?: number;
};

export type Match = Omit<AgendaEvent, "id" | "kind">;

export type ShiftRole =
  | "bardienst"
  | "scheidsrechter"
  | "trainer"
  | "materiaal"
  | "wedstrijdsecretariaat";

export type Shift = {
  id: string;
  date: string;
  start: string;
  end: string;
  role: ShiftRole;
  title: string;
  location: string;
  assignee: string | null;
  eventId?: string;
};

export type Volunteer = {
  id: string;
  name: string;
  roles: ShiftRole[];
  shiftsThisSeason: number;
  since: string;
  memberId?: string;
  status: "actief" | "pauze";
};

export type VolunteerApplication = {
  id: string;
  name: string;
  receivedAt: string;
  via: "e-mail" | "website" | "kantine";
  interests: string[];
  availability: string;
  status: "nieuw" | "in gesprek";
  note?: string;
};

export type ContributionStatus = "betaald" | "open" | "termijnregeling" | "vrijgesteld";

export type Contribution = {
  memberId: string;
  tariff: string;
  amount: number;
  paid: number;
  status: ContributionStatus;
  dueDate: string;
  method: "incasso" | "factuur";
  reminders?: number;
  installments?: { total: number; paid: number; amountPer: number; nextDate: string | null };
  note?: string;
};

export type Tariff = { label: string; amount: number };

export type ContributionSummary = {
  totalDue: number;
  collected: number;
  openAmount: number;
  openCount: number;
  plansCount: number;
  plansRemaining: number;
};

export type ClubMockData = {
  slug: ClubSlug;
  info: ClubInfo;
  week: { number: number; start: string; label: string };
  members: Member[];
  teams: Team[];
  events: AgendaEvent[];
  shifts: Shift[];
  volunteers: Volunteer[];
  applications: VolunteerApplication[];
  tariffs: Tariff[];
  contributions: Contribution[];
  contributionSummary: ContributionSummary;
};
