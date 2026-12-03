import nodemailer from "nodemailer";

/**
 * Verstuurt een goedgekeurd antwoord via Gmail SMTP.
 *
 * OUTBOUND_MODE:
 *  - "redirect" (standaard): elke mail gaat naar de eigen testmailbox, met de
 *    echte ontvanger in het onderwerp. De testafzenders (example.nl) zijn
 *    niet van ons; zo komt er nooit iets bij een vreemde terecht.
 *  - "live": naar de echte afzender van de mail.
 *
 * De ontvanger komt altijd uit de opgeslagen mail (from_email), nooit uit
 * AI-output, zodat een gemanipuleerde mail het antwoord niet kan omleiden.
 */
export async function sendReply(opts: {
  clubName: string;
  replyTo: string;
  originalTo: string;
  originalSubject: string;
  originalMessageId: string;
  body: string;
}) {
  const live = process.env.OUTBOUND_MODE === "live";
  const gmailUser = process.env.GMAIL_USER!;
  const to = live ? opts.originalTo : gmailUser;
  const baseSubject = /^re:/i.test(opts.originalSubject) ? opts.originalSubject : `Re: ${opts.originalSubject}`;
  const subject = live ? baseSubject : `[TEST → ${opts.originalTo}] ${baseSubject}`;

  const transport = nodemailer.createTransport({
    host: "smtp.gmail.com",
    port: 465,
    secure: true,
    auth: { user: gmailUser, pass: process.env.GMAIL_APP_PASSWORD! },
  });

  const info = await transport.sendMail({
    from: { name: opts.clubName, address: gmailUser },
    replyTo: opts.replyTo,
    to,
    subject,
    text: opts.body,
    inReplyTo: opts.originalMessageId,
    references: opts.originalMessageId,
  });
  return { messageId: info.messageId, sentTo: to, mode: live ? "live" : "redirect" };
}
