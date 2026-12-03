import { ImapFlow } from "imapflow";
import { simpleParser } from "mailparser";

export type FetchedMail = {
  uid: number;
  messageId: string;
  fromName: string | null;
  fromEmail: string;
  to: string | null;
  subject: string;
  receivedAt: Date;
  text: string;
};

export function imapClient() {
  return new ImapFlow({
    host: "imap.gmail.com",
    port: 993,
    secure: true,
    auth: { user: process.env.GMAIL_USER!, pass: process.env.GMAIL_APP_PASSWORD! },
    logger: false,
  });
}

/**
 * Haalt mails op uit één map (Gmail-label) met UID > lastUid.
 * Als UIDVALIDITY verandert is de map opnieuw opgebouwd: dan alles opnieuw
 * ophalen; dubbele mails worden in de database afgevangen op Message-ID.
 */
export async function fetchNewMail(
  folder: string,
  lastUid: number,
  knownUidValidity: number | null,
): Promise<{ mails: FetchedMail[]; uidValidity: number; maxUid: number }> {
  const client = imapClient();
  await client.connect();
  try {
    const lock = await client.getMailboxLock(folder, { readOnly: true });
    try {
      const mailbox = client.mailbox;
      if (!mailbox) throw new Error(`Map ${folder} niet geopend`);
      const uidValidity = Number(mailbox.uidValidity);
      const from = knownUidValidity === uidValidity ? lastUid + 1 : 1;
      const mails: FetchedMail[] = [];
      let maxUid = knownUidValidity === uidValidity ? lastUid : 0;

      if (mailbox.exists > 0) {
        for await (const msg of client.fetch(`${from}:*`, { uid: true, source: true }, { uid: true })) {
          if (msg.uid < from || !msg.source) continue; // "N:*" geeft altijd minstens de laatste mail terug
          const parsed = await simpleParser(msg.source);
          const sender = parsed.from?.value[0];
          const toText = Array.isArray(parsed.to) ? parsed.to.map((t) => t.text).join(", ") : parsed.to?.text;
          mails.push({
            uid: msg.uid,
            messageId: parsed.messageId ?? `<uid-${uidValidity}-${msg.uid}@${folder}>`,
            fromName: sender?.name || null,
            fromEmail: sender?.address ?? "onbekend",
            to: toText ?? null,
            subject: parsed.subject ?? "(geen onderwerp)",
            receivedAt: parsed.date ?? new Date(),
            text: (parsed.text ?? "").trim(),
          });
          maxUid = Math.max(maxUid, msg.uid);
        }
      }
      return { mails, uidValidity, maxUid };
    } finally {
      lock.release();
    }
  } finally {
    await client.logout().catch(() => {});
  }
}
