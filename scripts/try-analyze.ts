// Snelle check: analyseer één testmail. Gebruik: pnpm tsx --env-file=.env.local scripts/try-analyze.ts 4
import { analyzeEmail } from "../src/lib/ai/analyze";
import { CLUBS } from "../src/lib/clubs";
import { SEED_MAILS } from "./seed-mails";

const n = Number(process.argv[2] ?? 1);
const m = SEED_MAILS.find((x) => x.n === n)!;
const club = CLUBS.find((c) => c.slug === m.club)!;
const t0 = Date.now();
const r = await analyzeEmail({
  clubName: club.name,
  clubSport: club.sport,
  fromName: m.fromName,
  fromEmail: m.fromEmail,
  to: m.to,
  subject: m.subject,
  receivedAt: m.date,
  body: m.body,
});
console.log(JSON.stringify(r, null, 2));
console.log(`${((Date.now() - t0) / 1000).toFixed(1)}s`);
