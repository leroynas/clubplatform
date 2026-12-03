"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CheckCircle2, Loader2, RefreshCw, Send, ShieldAlert, Sparkles } from "lucide-react";
import { buttonStyles, cn } from "@/components/ui";
import {
  approveAndSend,
  reanalyze,
  saveDraft,
  setEmailStatus,
  syncInbox,
  type ActionResult,
} from "./actions";

function Feedback({ result }: { result: ActionResult | null }) {
  if (!result) return null;
  return (
    <p className={cn("text-sm", result.ok ? "text-emerald-700" : "text-red-600")} role="status">
      {result.message}
    </p>
  );
}

export function SyncButton() {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  return (
    <div className="flex items-center gap-3">
      <Feedback result={result} />
      <button
        className={buttonStyles.primary}
        disabled={pending}
        onClick={() => start(async () => setResult(await syncInbox()))}
      >
        {pending ? <Loader2 className="size-4 animate-spin" /> : <RefreshCw className="size-4" />}
        {pending ? "Ophalen en analyseren…" : "Mail ophalen"}
      </button>
    </div>
  );
}

export function ReplyEditor({
  emailId,
  initialBody,
  recipient,
  redirectTo,
  suspicious,
  sent,
}: {
  emailId: string;
  initialBody: string;
  recipient: string;
  redirectTo: string | null;
  suspicious: boolean;
  sent: boolean;
}) {
  const router = useRouter();
  const [body, setBody] = useState(initialBody);
  const [confirming, setConfirming] = useState(false);
  const [checked, setChecked] = useState(false);
  const [result, setResult] = useState<ActionResult | null>(null);
  const [pending, start] = useTransition();

  if (sent) {
    return <pre className="whitespace-pre-wrap rounded-lg bg-slate-50 p-4 font-sans text-sm">{initialBody}</pre>;
  }

  return (
    <div className="space-y-3">
      <textarea
        value={body}
        onChange={(e) => {
          setBody(e.target.value);
          setConfirming(false);
        }}
        rows={14}
        placeholder="Schrijf hier een antwoord…"
        className="w-full rounded-lg border border-slate-300 p-3 text-sm leading-relaxed outline-none focus:border-slate-500 focus:ring-2 focus:ring-slate-200"
      />

      {!confirming ? (
        <div className="flex flex-wrap items-center gap-2">
          <button
            className={buttonStyles.secondary}
            disabled={pending}
            onClick={() => start(async () => setResult(await saveDraft(emailId, body)))}
          >
            Concept opslaan
          </button>
          <button
            className={buttonStyles.primary}
            disabled={pending || !body.trim()}
            onClick={() => {
              setResult(null);
              setConfirming(true);
            }}
          >
            <CheckCircle2 className="size-4" /> Goedkeuren…
          </button>
        </div>
      ) : (
        <div className="space-y-3 rounded-lg border border-slate-300 bg-slate-50 p-4">
          <p className="text-sm">
            Dit antwoord wordt verzonden aan <strong>{recipient}</strong>.
            {redirectTo && (
              <span className="mt-1 block text-xs text-slate-500">
                Testmodus: de mail wordt omgeleid naar {redirectTo}.
              </span>
            )}
          </p>
          {suspicious && (
            <label className="flex items-start gap-2 text-sm text-red-700">
              <input type="checkbox" checked={checked} onChange={(e) => setChecked(e.target.checked)} className="mt-1" />
              <span>
                <ShieldAlert className="mr-1 inline size-4" />
                Deze mail is als verdacht gemarkeerd. Ik heb gecontroleerd dat dit antwoord geen gevoelige gegevens bevat.
              </span>
            </label>
          )}
          <div className="flex gap-2">
            <button
              className={buttonStyles.primary}
              disabled={pending || (suspicious && !checked)}
              onClick={() =>
                start(async () => {
                  const r = await approveAndSend(emailId, body);
                  setResult(r);
                  setConfirming(false);
                  if (r.ok) router.refresh();
                })
              }
            >
              {pending ? <Loader2 className="size-4 animate-spin" /> : <Send className="size-4" />}
              Goedkeuren en verzenden
            </button>
            <button className={buttonStyles.ghost} disabled={pending} onClick={() => setConfirming(false)}>
              Annuleren
            </button>
          </div>
        </div>
      )}
      <Feedback result={result} />
    </div>
  );
}

export function EmailActions({ emailId, status }: { emailId: string; status: string }) {
  const [pending, start] = useTransition();
  const [result, setResult] = useState<ActionResult | null>(null);
  const run = (fn: () => Promise<ActionResult>) => start(async () => setResult(await fn()));
  return (
    <div className="space-y-2">
      <div className="flex flex-wrap gap-2">
        {status !== "afgehandeld" && (
          <button className={buttonStyles.secondary} disabled={pending} onClick={() => run(() => setEmailStatus(emailId, "afgehandeld"))}>
            Afgehandeld zonder antwoord
          </button>
        )}
        {status !== "genegeerd" && (
          <button className={buttonStyles.secondary} disabled={pending} onClick={() => run(() => setEmailStatus(emailId, "genegeerd"))}>
            Negeren
          </button>
        )}
        {(status === "afgehandeld" || status === "genegeerd") && (
          <button className={buttonStyles.secondary} disabled={pending} onClick={() => run(() => setEmailStatus(emailId, "in_behandeling"))}>
            Heropenen
          </button>
        )}
        <button className={buttonStyles.ghost} disabled={pending} onClick={() => run(() => reanalyze(emailId))}>
          {pending ? <Loader2 className="size-4 animate-spin" /> : <Sparkles className="size-4" />}
          Opnieuw analyseren
        </button>
      </div>
      <Feedback result={result} />
    </div>
  );
}
