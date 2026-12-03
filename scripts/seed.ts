// Seed: clubs, mailboxen, testaccounts (1 per club), de 12 testmails en 20 extra demo-mails in Gmail.
// Idempotent: opnieuw draaien maakt niets dubbel aan.
//   pnpm seed            → alles
//   pnpm seed --reset-passwords → nieuwe wachtwoorden voor de testaccounts
import { randomBytes } from "node:crypto";
import { appendFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import { createClient } from "@supabase/supabase-js";
import { ImapFlow } from "imapflow";
import MailComposer from "nodemailer/lib/mail-composer";
import { CLUBS, plusAddress } from "../src/lib/clubs";
import { EXTRA_MAILS } from "./extra-mails";
import { SEED_MAILS } from "./seed-mails";

const env = (k: string) => {
  const v = process.env[k];
  if (!v) throw new Error(`Ontbrekende env var: ${k}`);
  return v;
};

const ACCOUNTS_FILE = ".env.accounts.local";
const resetPasswords = process.argv.includes("--reset-passwords");

const admin = createClient(env("NEXT_PUBLIC_SUPABASE_URL"), env("SUPABASE_SECRET_KEY"), {
  auth: { persistSession: false, autoRefreshToken: false },
});

async function seedClubsAndAccounts() {
  const existing = existsSync(ACCOUNTS_FILE) ? readFileSync(ACCOUNTS_FILE, "utf8") : "";
  const { data: userList, error: listErr } = await admin.auth.admin.listUsers({ perPage: 200 });
  if (listErr) throw listErr;
  const lines: string[] = [];

  for (const c of CLUBS) {
    const { data: club, error } = await admin
      .from("clubs")
      .upsert({ slug: c.slug, name: c.name, sport: c.sport }, { onConflict: "slug" })
      .select()
      .single();
    if (error) throw error;

    const { error: mbErr } = await admin.from("mailboxes").upsert(
      {
        club_id: club.id,
        imap_folder: c.imapFolder,
        address: plusAddress(env("GMAIL_USER"), c.plusTag),
      },
      { onConflict: "club_id,imap_folder" },
    );
    if (mbErr) throw mbErr;

    let user = userList.users.find((u) => u.email === c.accountEmail);
    const password = randomBytes(15).toString("base64url");
    if (!user) {
      const { data, error: cErr } = await admin.auth.admin.createUser({
        email: c.accountEmail,
        password,
        email_confirm: true,
        user_metadata: { name: c.accountName },
      });
      if (cErr) throw cErr;
      user = data.user;
      lines.push(`${c.slug.toUpperCase()}_EMAIL=${c.accountEmail}`, `${c.slug.toUpperCase()}_PASSWORD=${password}`);
    } else if (resetPasswords || !existing.includes(c.accountEmail)) {
      const { error: uErr } = await admin.auth.admin.updateUserById(user.id, { password });
      if (uErr) throw uErr;
      lines.push(`${c.slug.toUpperCase()}_EMAIL=${c.accountEmail}`, `${c.slug.toUpperCase()}_PASSWORD=${password}`);
    }

    const { error: mErr } = await admin.from("memberships").upsert(
      { user_id: user.id, club_id: club.id, role: "beheerder", display_name: c.accountName },
      { onConflict: "user_id,club_id" },
    );
    if (mErr) throw mErr;
    console.log(`club ${c.name}: ok (account ${c.accountEmail})`);
  }

  if (lines.length) {
    if (resetPasswords) writeFileSync(ACCOUNTS_FILE, "");
    appendFileSync(ACCOUNTS_FILE, lines.join("\n") + "\n", { mode: 0o600 });
    console.log(`wachtwoorden geschreven naar ${ACCOUNTS_FILE} (niet in git)`);
  }
}

async function seedGmail() {
  const imap = new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: env("GMAIL_USER"), pass: env("GMAIL_APP_PASSWORD") },
    logger: false,
  });
  await imap.connect();
  try {
    const folders = new Set((await imap.list()).map((m) => m.path));
    for (const c of CLUBS) {
      if (!folders.has(c.imapFolder)) {
        await imap.mailboxCreate(c.imapFolder);
        console.log(`label aangemaakt: ${c.imapFolder}`);
      }
    }

    const mails = [
      ...SEED_MAILS.map((m) => ({ m, prefix: "testmail" })),
      ...EXTRA_MAILS.map((m) => ({ m, prefix: "extra" })),
    ];
    for (const { m, prefix } of mails) {
      const club = CLUBS.find((c) => c.slug === m.club)!;
      const messageId = `<${prefix}-${String(m.n).padStart(2, "0")}@seed.clubplatform.test>`;

      const lock = await imap.getMailboxLock(club.imapFolder);
      let exists = false;
      try {
        const hits = await imap.search({ header: { "message-id": messageId } }, { uid: true });
        exists = Array.isArray(hits) && hits.length > 0;
      } finally {
        lock.release();
      }
      if (exists) {
        console.log(`${prefix} ${m.n}: bestaat al`);
        continue;
      }

      const raw = await new MailComposer({
        from: { name: m.fromName, address: m.fromEmail },
        to: m.to,
        subject: m.subject,
        text: m.body,
        date: new Date(m.date),
        messageId,
      })
        .compile()
        .build();
      await imap.append(club.imapFolder, raw, [], new Date(m.date));
      console.log(`${prefix} ${m.n}: toegevoegd aan "${club.imapFolder}"`);
    }
  } finally {
    await imap.logout();
  }
}

await seedClubsAndAccounts();
await seedGmail();
console.log("seed klaar");
