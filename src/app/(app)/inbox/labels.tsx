import { AlertTriangle, EyeOff, HeartPulse, Languages, Layers, ShieldAlert, Tag, Wallet } from "lucide-react";
import { Badge, type Tone } from "@/components/ui";
import { CATEGORY_LABELS, FLAG_LABELS } from "@/lib/ai/schema";

export const URGENCY: Record<string, { label: string; tone: Tone; rank: number }> = {
  kritiek: { label: "Kritiek", tone: "red", rank: 0 },
  hoog: { label: "Hoog", tone: "amber", rank: 1 },
  normaal: { label: "Normaal", tone: "blue", rank: 2 },
  laag: { label: "Laag", tone: "slate", rank: 3 },
};

export const STATUS: Record<string, { label: string; tone: Tone }> = {
  nieuw: { label: "Nieuw", tone: "purple" },
  in_behandeling: { label: "In behandeling", tone: "blue" },
  afgehandeld: { label: "Afgehandeld", tone: "green" },
  genegeerd: { label: "Genegeerd", tone: "slate" },
};

export const ROUTE_LABELS: Record<string, string> = {
  secretariaat: "Secretariaat",
  ledenadministratie: "Ledenadministratie",
  penningmeester: "Penningmeester",
  jeugdcommissie: "Jeugdcommissie",
  trainers_team: "Trainers van het team",
  vrijwilligerscoordinator: "Vrijwilligerscoördinator",
  bestuur: "Bestuur",
  accommodatiebeheer: "Accommodatiebeheer",
  geen: "—",
};

const FLAG_META: Record<string, { icon: React.ElementType; tone: Tone }> = {
  mogelijke_prompt_injectie: { icon: ShieldAlert, tone: "red" },
  veiligheidsrisico: { icon: AlertTriangle, tone: "red" },
  medische_info: { icon: HeartPulse, tone: "amber" },
  anonimiteit_gevraagd: { icon: EyeOff, tone: "amber" },
  financiele_gegevens: { icon: Wallet, tone: "amber" },
  meerdere_onderwerpen: { icon: Layers, tone: "slate" },
  anderstalig: { icon: Languages, tone: "slate" },
  commercieel: { icon: Tag, tone: "slate" },
};

export function UrgencyBadge({ urgency }: { urgency: string | null | undefined }) {
  if (!urgency) return <Badge>Niet geanalyseerd</Badge>;
  const u = URGENCY[urgency];
  return <Badge tone={u.tone}>{u.label}</Badge>;
}

export function CategoryBadges({ categories }: { categories: string[] }) {
  return (
    <>
      {categories.map((c) => (
        <Badge key={c}>{CATEGORY_LABELS[c as keyof typeof CATEGORY_LABELS] ?? c}</Badge>
      ))}
    </>
  );
}

export function FlagBadges({ flags, compact = false }: { flags: string[]; compact?: boolean }) {
  return (
    <>
      {flags.map((f) => {
        const meta = FLAG_META[f] ?? { icon: Tag, tone: "slate" as Tone };
        const Icon = meta.icon;
        const label = FLAG_LABELS[f as keyof typeof FLAG_LABELS] ?? f;
        return (
          <Badge key={f} tone={meta.tone}>
            <Icon className="size-3" />
            {compact ? <span className="sr-only">{label}</span> : label}
          </Badge>
        );
      })}
    </>
  );
}

export function formatDate(iso: string) {
  return new Intl.DateTimeFormat("nl-NL", {
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
    timeZone: "Europe/Amsterdam",
  }).format(new Date(iso));
}
