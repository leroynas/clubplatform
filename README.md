# Clubplatform — eerste versie

Platform voor amateursportverenigingen. Twee clubs (VV De Zwaluwen en HC Rietveld) delen één platform maar zien nooit elkaars data. De inbox werkt echt: mail wordt uit Gmail opgehaald, door AI ingedeeld, samengevat en van een antwoordvoorstel voorzien. Een vrijwilliger past het aan en keurt het goed; er gaat nooit iets automatisch de deur uit. De overige schermen (dashboard, leden, teams, agenda, vrijwilligers, contributie, instellingen) zijn klikbaar met nepdata.

**Live:** https://clubplatform-zeta.vercel.app (inloggegevens van de twee testaccounts worden apart verstuurd).

Ontwerpnotitie voor de volledige bouw (4–5 weken): [DESIGN.md](DESIGN.md).

## Stack

| Laag | Keuze |
|---|---|
| App | Next.js 16 (App Router, Server Actions), TypeScript, Tailwind |
| Database & auth | Supabase (Postgres, EU/Frankfurt) met Row Level Security |
| Infra | Terraform (`infra/supabase`) voor auth-/API-instellingen; Vercel |
| Mail | Gmail via IMAP (`imapflow`) en SMTP (`nodemailer`), één label per club |
| AI | Claude Opus 5.5 via de Anthropic SDK, structured output (Zod-schema) |
| Tests | Vitest: RLS-isolatie, privacyfilters; plus een AI-eval op de 12 testmails |

## Draaien

```bash
pnpm install
cp .env.example .env.local      # invullen; Supabase-waarden via `terraform output`
pnpm db:migrate                 # SQL-migraties (supabase/migrations)
pnpm seed                       # clubs, 2 testaccounts, 12 testmails + 20 extra demo-mails in Gmail
pnpm sync                       # mail ophalen + AI-analyse (ook via de knop in de app)
pnpm dev                        # http://localhost:3000
```

Wachtwoorden van de testaccounts komen in `.env.accounts.local` (niet in git). Overige checks:

```bash
pnpm test        # 13 tests: clubscheiding tegen de echte database + privacyfilters
pnpm eval        # AI-eval op de opgeslagen analyses (gratis); --live analyseert opnieuw (~$0,35)
pnpm typecheck
```

## Hoe de inbox werkt

1. **Ophalen** (knop "Mail ophalen"): per club wordt het eigen Gmail-label via IMAP gelezen, alleen nieuwe UID's. Dubbele mails worden afgevangen op `Message-ID`.
2. **Privacyfilter vóór opslag**: BSN's worden verwijderd (elfproef of het woord "BSN" ervoor). Een club mag geen BSN verwerken.
3. **AI-analyse** (één aanroep per mail): categorieën (meerdere mogelijk), urgentie met reden, samenvatting, extractie (betrokkenen, lidnummer, team, onderwerpen), signalen (medisch, anonimiteit, financieel, verdacht, veiligheid), naar wie het moet en een antwoordvoorstel in de taal van de afzender. IBAN's worden vóór de AI-aanroep gemaskeerd.
4. **Review**: de vrijwilliger ziet analyse en originele mail naast elkaar, bewerkt het concept en keurt goed met een expliciete bevestigingsstap. Bij een verdachte mail moet hij extra bevestigen.
5. **Versturen** via SMTP als antwoord in dezelfde thread. Alles wordt gelogd in een audit-log (wie, wat, wanneer, naar wie).

### Categorieën

afmelding · opzegging · contributie · ledenadministratie · nieuw lid / proeftraining · vrijwilligers · klacht · accommodatie/veiligheid · medisch/welzijn · leverancier/factuur · reclame/spam · overig

## Belangrijkste keuzes

- **Clubscheiding in de database, niet alleen in de app.** Elke tabel heeft `club_id`; RLS-policies laten een gebruiker alleen rijen van zijn eigen club zien of wijzigen. Een mail van de andere club openen geeft een 404. Gebruikers mogen op `emails` alleen de kolom `status` wijzigen. Nieuwe tabellen zijn standaard dicht (Data API-grants staan uit). Getest in `tests/isolation.test.ts`.
- **De server-rol (RLS omzeilen) alleen voor achtergrondwerk** (sync, AI), en altijd met een `club_id` die eerst via de sessie van de gebruiker is gecontroleerd.
- **Prompt-injectie (mail 4)**: de mail gaat als onbetrouwbare data tussen tags naar het model; het model heeft geen tools en geen toegang tot ledendata, en kan alleen JSON volgens een vast schema teruggeven. De ontvanger van een antwoord komt altijd uit de opgeslagen mail, nooit uit AI-output. Verdachte mails krijgen een rode banner en geen antwoordvoorstel.
- **Gevoelige mails**: medische info (mail 3), anonimiteitsverzoek (mail 12) en financiële gegevens (mail 2) krijgen een duidelijke waarschuwing en een handelingsadvies.
- **Veilig versturen**: `OUTBOUND_MODE=redirect` (standaard) stuurt elk antwoord naar de eigen testmailbox, met de echte ontvanger in het onderwerp. De testafzenders (`example.nl`) zijn niet van ons. Met `OUTBOUND_MODE=live` gaat het naar de echte afzender.
- **Eén Gmail-account met een label per club**, met in het datamodel per club een eigen `mailboxes`-rij. Een eigen mailbox per club (andere credentials of OAuth) is een uitbreiding van die tabel, geen herbouw.
- **Opus 5.5** voor de beste kwaliteit op de lastige gevallen (injectie, privacy, meerdere vragen in één mail). Met server-side fallback als het model om veiligheidsredenen weigert.

## AI-kosten per mail

Gemeten op de 12 testmails (Claude Opus 5.5, effort `medium`, $4 / $20 per miljoen tokens in/uit):

| | Per mail |
|---|---|
| Input-tokens (systeemprompt + mail) | ~3.000 |
| Output-tokens (incl. denkwerk + JSON) | ~570 |
| **Kosten** | **~$0,023 (≈ €0,02)** |

Een club met 50 mails per week zit op ~$5 per maand. Goedkoper kan door effort `low`, prompt caching van de systeemprompt, of een kleiner model (Haiku 5.5) voor eenvoudige mails, met de eval als vangnet voor de kwaliteit.

## AI-eval

`pnpm eval` toetst 31 verwachtingen op de 12 testmails (bijv. mail 4 → injectie gemarkeerd en geen antwoord; mail 5 → Engels antwoord; mail 6 → twee categorieën; mail 9 → hoge urgentie + veiligheid; mail 2 → antwoord zonder BSN/IBAN). Huidige score: **31/31**.

## Bewust laten liggen

- **Echte data in de andere schermen**: leden, teams, agenda, vrijwilligers en contributie gebruiken nepdata (wel per club gescheiden).
- **Rollen binnen een club**: elk testaccount is beheerder. Fijnmazige zichtbaarheid (bijv. medische info alleen voor trainers van het team) staat in de ontwerpnotitie.
- **OAuth voor Gmail/Microsoft 365**: nu een app-wachtwoord in env vars. Voor productie OAuth per club met versleutelde tokens.
- **Bijlagen**: worden niet opgehaald of geanalyseerd.
- **Automatisch ophalen**: mail ophalen gaat via de knop. Een periodieke sync (cron of push via Gmail-watch) is een kleine toevoeging.
- **Achtergrondqueue**: sync en analyse draaien binnen het verzoek (vier mails tegelijk). Bij grotere volumes hoort hier een queue met retries.
- **Origineel in Gmail**: het BSN wordt uit de database gehouden, maar staat nog in de originele mail in Gmail. In productie hoort daar een bewaar- en opschoonbeleid bij.
- **Wachtwoord vergeten, MFA, uitnodigingen**: niet gebouwd; zelf aanmelden staat bewust uit.

## AI tijdens het bouwen

Gebouwd met Claude Code (Claude Opus 5.5) als pair-programmer: eerst samen de ontwerpnotitie en stackkeuzes uitgewerkt, daarna heeft de AI de code, migraties, tests en eval geschreven terwijl ik de keuzes, accounts en reviews deed. De schermen met nepdata zijn parallel door een sub-agent gebouwd. Elke stap is gecontroleerd met typecheck, tests, de eval en handmatig klikken in de browser.

## Structuur

```
src/app/(app)/inbox/      inbox, detailpagina, server actions (sync, concept, goedkeuren, versturen)
src/app/(app)/…           overige schermen (nepdata)
src/lib/ai/               prompt, schema, kostenberekening
src/lib/mail/             IMAP-ophalen, sync + analyse, SMTP-versturen
src/lib/privacy/          BSN-/IBAN-filters
supabase/migrations/      schema + RLS
infra/supabase/           Terraform voor Supabase-instellingen
scripts/                  migrate, seed, sync, eval
tests/                    vitest
```
