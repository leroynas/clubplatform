import Link from "next/link";
import { Card, PageHeader, cn } from "@/components/ui";
import { getSession } from "@/lib/session";
import { CATEGORIES, CATEGORY_LABELS } from "@/lib/ai/schema";
import { SyncButton } from "./client";
import { CategoryBadges, FlagBadges, STATUS, URGENCY, UrgencyBadge, formatDate } from "./labels";

export const maxDuration = 300; // sync + AI-analyse kan even duren

type Row = {
  id: string;
  subject: string;
  from_name: string | null;
  from_email: string;
  received_at: string;
  status: string;
  email_analyses: { urgency: string | null; categories: string[]; flags: string[]; summary: string | null; status: string } | null;
};

const FILTERS = [
  { key: "open", label: "Open" },
  { key: "afgehandeld", label: "Afgehandeld" },
  { key: "genegeerd", label: "Genegeerd" },
  { key: "alle", label: "Alle" },
];

export default async function InboxPage({
  searchParams,
}: {
  searchParams: Promise<{ filter?: string; cat?: string }>;
}) {
  const { filter = "open", cat } = await searchParams;
  const { supabase, club } = await getSession();

  // RLS: deze query geeft alleen mail van de eigen club terug.
  let q = supabase
    .from("emails")
    .select(
      "id, subject, from_name, from_email, received_at, status, email_analyses(urgency, categories, flags, summary, status)",
    )
    .order("received_at", { ascending: false });
  if (filter === "open") q = q.in("status", ["nieuw", "in_behandeling"]);
  else if (filter !== "alle") q = q.eq("status", filter);
  const { data, error } = await q;
  if (error) throw error;

  let rows = (data ?? []) as unknown as Row[];
  if (cat) rows = rows.filter((r) => r.email_analyses?.categories.includes(cat));
  rows.sort(
    (a, b) =>
      (URGENCY[a.email_analyses?.urgency ?? "laag"]?.rank ?? 9) - (URGENCY[b.email_analyses?.urgency ?? "laag"]?.rank ?? 9) ||
      b.received_at.localeCompare(a.received_at),
  );

  const qs = (f: string, c?: string) => `/inbox?filter=${f}${c ? `&cat=${c}` : ""}`;

  return (
    <div className="mx-auto max-w-6xl">
      <PageHeader
        title="Inbox"
        description={`Mail aan ${club.name}, ingedeeld en samengevat door AI. Niets gaat de deur uit zonder goedkeuring.`}
        actions={<SyncButton />}
      />

      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <Link
            key={f.key}
            href={qs(f.key, cat)}
            className={cn(
              "rounded-lg px-3 py-1.5 text-sm font-medium",
              filter === f.key ? "bg-slate-900 text-white" : "bg-white text-slate-600 ring-1 ring-slate-200 hover:bg-slate-50",
            )}
          >
            {f.label}
          </Link>
        ))}
        <span className="mx-2 h-5 w-px bg-slate-200" />
        <div className="flex flex-wrap gap-1">
          {cat && (
            <Link href={qs(filter)} className="rounded-md bg-slate-200 px-2 py-1 text-xs font-medium text-slate-700">
              {CATEGORY_LABELS[cat as keyof typeof CATEGORY_LABELS] ?? cat} ✕
            </Link>
          )}
          {!cat &&
            CATEGORIES.filter((c) => (data as unknown as Row[] | null)?.some((r) => r.email_analyses?.categories.includes(c))).map((c) => (
              <Link key={c} href={qs(filter, c)} className="rounded-md px-2 py-1 text-xs text-slate-500 hover:bg-slate-100">
                {CATEGORY_LABELS[c]}
              </Link>
            ))}
        </div>
      </div>

      <Card>
        {rows.length === 0 ? (
          <div className="px-6 py-16 text-center text-sm text-slate-500">
            Geen mail in deze weergave. Klik op <strong>Mail ophalen</strong> om de mailbox te controleren.
          </div>
        ) : (
          <ul className="divide-y divide-slate-100">
            {rows.map((r) => {
              const a = r.email_analyses;
              return (
                <li key={r.id}>
                  <Link href={`/inbox/${r.id}`} className="flex gap-4 px-5 py-4 hover:bg-slate-50">
                    <div className="w-24 shrink-0 pt-0.5">
                      <UrgencyBadge urgency={a?.urgency} />
                    </div>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-4">
                        <p className={cn("truncate text-sm", r.status === "nieuw" ? "font-semibold" : "font-medium")}>
                          {r.from_name ?? r.from_email}
                          <span className="ml-2 font-normal text-slate-500">{r.subject}</span>
                        </p>
                        <span className="shrink-0 text-xs text-slate-400">{formatDate(r.received_at)}</span>
                      </div>
                      {a?.summary && <p className="mt-1 line-clamp-2 text-sm text-slate-600">{a.summary}</p>}
                      {a?.status === "mislukt" && <p className="mt-1 text-sm text-red-600">AI-analyse mislukt — handmatig bekijken.</p>}
                      <div className="mt-2 flex flex-wrap gap-1.5">
                        <CategoryBadges categories={a?.categories ?? []} />
                        <FlagBadges flags={a?.flags ?? []} />
                        {r.status !== "nieuw" && (
                          <span className="ml-auto">
                            <span className="text-xs text-slate-400">{STATUS[r.status]?.label}</span>
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        )}
      </Card>
    </div>
  );
}
