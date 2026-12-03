import {
  Bot,
  Building2,
  CheckCircle2,
  Clock,
  Globe,
  Lock,
  Mail,
  ShieldCheck,
  Users,
} from "lucide-react";
import { getSession } from "@/lib/session";
import { requireMockData } from "@/lib/mock";
import { CATEGORY_LABEL, formatDateTime } from "@/lib/mock/format";
import { Badge, Card, CardHeader, MockNotice, PageHeader, Table, Td } from "@/components/ui";

type MailboxRow = { imap_folder: string; address: string; last_synced_at: string | null };
type MembershipRow = { display_name: string; role: "beheerder" | "vrijwilliger" };

const CATEGORY_HINT: Record<string, string> = {
  afmelding: "Afmelding voor training of wedstrijd",
  opzegging: "Lidmaatschap beëindigen",
  contributie: "Betalingen, termijnen, restitutie",
  ledenadministratie: "Adres- en gegevenswijzigingen",
  nieuw_lid: "Aanmelding of proeftraining",
  vrijwilligers: "Aanmelden of ruilen van diensten",
  klacht: "Klachten over gedrag of organisatie",
  facilitair: "Velden, hekken, kleedkamers, materiaal",
  medisch_welzijn: "Gezondheid en welzijn — beperkt zichtbaar",
  leverancier: "Facturen en leveranciers",
  spam: "Reclame en ongevraagde mail",
  overig: "Past nergens anders",
};

export default async function InstellingenPage() {
  const { supabase, club, role, user } = await getSession();
  const data = requireMockData(club.slug);
  const info = data.info;

  // Echte data (RLS + expliciete clubfilter).
  const [{ data: mbRows, error: mbError }, { data: msRows, error: msError }] = await Promise.all([
    supabase.from("mailboxes").select("imap_folder, address, last_synced_at").eq("club_id", club.id),
    supabase
      .from("memberships")
      .select("display_name, role")
      .eq("club_id", club.id)
      .order("display_name"),
  ]);
  const mailboxes = (mbRows ?? []) as MailboxRow[];
  const memberships = (msRows ?? []) as MembershipRow[];
  const isAdmin = role === "beheerder";

  return (
    <>
      <PageHeader
        title="Instellingen"
        description={isAdmin ? `Beheer van ${club.name}` : "Alleen-lezen: alleen beheerders kunnen instellingen wijzigen"}
        actions={<Badge tone={isAdmin ? "purple" : "slate"}>Je rol: {role}</Badge>}
      />
      <MockNotice />

      <div className="grid gap-6 lg:grid-cols-2">
        {/* -------------------------------------------- clubgegevens (mock) */}
        <Card>
          <CardHeader title="Clubgegevens" action={<Building2 className="size-4 text-slate-400" />} />
          <dl className="grid gap-x-6 gap-y-4 p-5 text-sm sm:grid-cols-2">
            <Field label="Officiële naam" value={info.officialName} />
            <Field label="Opgericht" value={String(info.founded)} />
            <Field label="Bond" value={`${info.federation} · ${info.federationCode}`} />
            <Field label="KvK-nummer" value={info.kvk} />
            <Field label="Accommodatie" value={info.sportpark} />
            <Field label="Adres" value={info.address} />
            <Field label="Website" value={info.website} />
            <Field label="Clubkleuren" value={info.colors} />
          </dl>
          <div className="border-t border-slate-100 px-5 py-4">
            <p className="mb-2 text-xs font-medium text-slate-500">Velden</p>
            <div className="flex flex-wrap gap-2">
              {info.fields.map((f) => (
                <Badge key={f.name} tone="slate">
                  {f.name} · {f.surface}
                  {f.lighting && " · verlicht"}
                </Badge>
              ))}
            </div>
          </div>
        </Card>

        {/* -------------------------------------------- mailbox (echt) */}
        <Card>
          <CardHeader title="Gekoppelde mailbox" action={<Badge tone="green">Live</Badge>} />
          {mbError ? (
            <p className="p-5 text-sm text-red-700">Mailboxgegevens konden niet worden geladen.</p>
          ) : mailboxes.length === 0 ? (
            <div className="p-5 text-sm text-slate-500">Nog geen mailbox gekoppeld aan {club.name}.</div>
          ) : (
            <ul className="divide-y divide-slate-100">
              {mailboxes.map((m) => (
                <li key={m.imap_folder} className="flex items-start gap-3 p-5 text-sm">
                  <Mail className="mt-0.5 size-5 shrink-0 text-slate-400" />
                  <div className="min-w-0 flex-1 space-y-1">
                    <p className="font-medium">{m.address}</p>
                    <p className="text-slate-600">
                      Gmail (IMAP) · label <span className="font-mono text-xs">{m.imap_folder}</span>
                    </p>
                    <p className="flex items-center gap-1 text-xs text-slate-500">
                      <Clock className="size-3.5" />
                      {m.last_synced_at ? `Laatst gesynchroniseerd: ${formatDateTime(m.last_synced_at)}` : "Nog niet gesynchroniseerd"}
                    </p>
                  </div>
                  <Badge tone={m.last_synced_at ? "green" : "amber"}>{m.last_synced_at ? "Verbonden" : "Wacht op sync"}</Badge>
                </li>
              ))}
            </ul>
          )}
          <p className="flex items-center gap-1.5 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            <Lock className="size-3.5" /> Inloggegevens van de mailbox worden versleuteld bewaard en zijn nooit zichtbaar in de app.
          </p>
        </Card>

        {/* -------------------------------------------- gebruikers (echt) */}
        <Card>
          <CardHeader title="Gebruikers" action={<Badge tone="green">Live</Badge>} />
          {msError ? (
            <p className="p-5 text-sm text-red-700">Gebruikers konden niet worden geladen.</p>
          ) : (
            <Table head={["Naam", "Rol"]}>
              {memberships.map((m, i) => (
                <tr key={`${m.display_name}-${i}`}>
                  <Td className="font-medium">
                    <span className="inline-flex items-center gap-2">
                      <Users className="size-4 text-slate-400" /> {m.display_name}
                    </span>
                  </Td>
                  <Td>
                    <Badge tone={m.role === "beheerder" ? "purple" : "slate"}>
                      {m.role === "beheerder" ? "Beheerder" : "Vrijwilliger"}
                    </Badge>
                  </Td>
                </tr>
              ))}
            </Table>
          )}
          <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
            Ingelogd als {user.email}. Gebruikers zien uitsluitend gegevens van {club.name}.
          </p>
        </Card>

        {/* -------------------------------------------- AI (alleen-lezen) */}
        <Card>
          <CardHeader title="AI-assistent" action={<Bot className="size-4 text-slate-400" />} />
          <div className="space-y-4 p-5 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Model</span>
              <Badge tone="purple">Claude Opus 5.5</Badge>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-slate-500">Taken</span>
              <span className="text-right text-slate-700">Categoriseren, urgentie, samenvatting, antwoordvoorstel</span>
            </div>
            <div className="flex items-start gap-2 rounded-lg bg-emerald-50 px-3 py-2.5 text-emerald-800 ring-1 ring-inset ring-emerald-200">
              <CheckCircle2 className="mt-0.5 size-4 shrink-0" />
              <span>
                <strong>Er wordt nooit automatisch verzonden.</strong> Elk antwoord wordt door een vrijwilliger
                gecontroleerd en goedgekeurd.
              </span>
            </div>
            <div>
              <p className="mb-2 text-xs font-medium text-slate-500">Categorieën</p>
              <ul className="grid gap-x-4 gap-y-1.5 sm:grid-cols-2">
                {Object.entries(CATEGORY_LABEL).map(([key, label]) => (
                  <li key={key} className="text-xs">
                    <span className="font-medium text-slate-800">{label}</span>{" "}
                    <span className="font-mono text-[11px] text-slate-400">{key}</span>
                    <p className="text-slate-500">{CATEGORY_HINT[key]}</p>
                  </li>
                ))}
              </ul>
            </div>
          </div>
        </Card>

        {/* -------------------------------------------- privacy */}
        <Card className="lg:col-span-2">
          <CardHeader title="Privacy & beveiliging" action={<ShieldCheck className="size-4 text-slate-400" />} />
          <div className="grid gap-4 p-5 text-sm sm:grid-cols-2 xl:grid-cols-3">
            <PrivacyItem title="BSN wordt automatisch verwijderd">
              Burgerservicenummers worden bij binnenkomst uit de mail gehaald, nog vóór opslag of AI-analyse.
            </PrivacyItem>
            <PrivacyItem title="IBAN gemaskeerd">
              Rekeningnummers worden gemaskeerd voordat een mail naar de AI gaat.
            </PrivacyItem>
            <PrivacyItem title="Data in de EU" icon={Globe}>
              Database en opslag draaien in de EU (Frankfurt). Verwerkersovereenkomsten met alle leveranciers.
            </PrivacyItem>
            <PrivacyItem title="Bijzondere persoonsgegevens">
              Medische informatie wordt gemarkeerd en is alleen zichtbaar voor de betrokken trainers.
            </PrivacyItem>
            <PrivacyItem title="Clubscheiding">
              Row Level Security in de database: gebruikers zien alleen data van hun eigen club.
            </PrivacyItem>
            <PrivacyItem title="Audit-log">
              Wie een mail bekeek, wijzigde, goedkeurde of verstuurde wordt vastgelegd.
            </PrivacyItem>
          </div>
          <div className="border-t border-slate-100 px-5 py-4">
            <p className="mb-2 text-xs font-medium text-slate-500">Bewaartermijnen (voorbeeld)</p>
            <dl className="grid gap-2 text-sm sm:grid-cols-3">
              <Retention label="E-mail en AI-analyse" value="12 maanden na afhandeling" />
              <Retention label="Audit-log" value="24 maanden" />
              <Retention label="Gegevens oud-leden" value="Verwijderd 2 jaar na opzegging" />
            </dl>
          </div>
        </Card>
      </div>
    </>
  );
}

function Field({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="mt-0.5 font-medium text-slate-900">{value}</dd>
    </div>
  );
}

function PrivacyItem({
  title,
  icon: Icon = ShieldCheck,
  children,
}: {
  title: string;
  icon?: typeof ShieldCheck;
  children: React.ReactNode;
}) {
  return (
    <div className="flex gap-3">
      <Icon className="mt-0.5 size-4 shrink-0 text-emerald-600" />
      <div>
        <p className="font-medium text-slate-900">{title}</p>
        <p className="mt-0.5 text-slate-600">{children}</p>
      </div>
    </div>
  );
}

function Retention({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg bg-slate-50 px-3 py-2">
      <dt className="text-xs text-slate-500">{label}</dt>
      <dd className="font-medium">{value}</dd>
    </div>
  );
}
