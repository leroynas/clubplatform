# Ontwerpnotitie — Clubplatform (4–5 weken)

## Onderdelen en samenhang
- **Webapp** (Next.js/TypeScript): dashboard, inbox, leden, teams, trainingen/wedstrijden, vrijwilligers, contributie, instellingen.
- **Database + auth** (Supabase Postgres, EU-regio): elke tabel heeft `club_id`; **Row Level Security** dwingt af dat een gebruiker alleen data van zijn eigen club ziet — ook als de app-code een fout bevat.
- **Mail-sync worker**: haalt per club nieuwe mail op (IMAP/Gmail API/Graph), dedupliceert op `Message-ID`, bewaart thread-info.
- **AI-pipeline**: per mail één LLM-aanroep met gestructureerde output (categorieën, lid/team, urgentie, gevoeligheidsvlaggen, samenvatting, antwoordvoorstel in de taal van de afzender). Vóór de aanroep worden BSN's verwijderd en IBAN's gemaskeerd.
- **Review-flow**: vrijwilliger bewerkt en keurt goed → **verzendmodule** stuurt via SMTP als antwoord in dezelfde thread. Niets gaat automatisch de deur uit.
- **Audit-log**: wie zag, wijzigde, keurde goed en verstuurde wat.

## Datamodel (kern)
`Club` · `User` · `Membership(user, club, rol)` · `Lid` · `Verzorger` · `Team` · `TeamLid` · `Event(training|wedstrijd)` · `Aanwezigheid/Afmelding` · `Vrijwilligersrol/-dienst` · `Contributie/Termijn/Betaling` · `Mailboxkoppeling(club, provider, versleutelde credentials)` · `Mail` · `AI-analyse(categorieën, extractie, urgentie, vlaggen, model, tokens, kosten)` · `Conceptantwoord(status, bewerkt_door, goedgekeurd_door, verzonden_op)` · `AuditLog`. Gevoelige notities (bijv. medisch) krijgen een eigen tabel met zichtbaarheid per team/rol.

## Koppelingen en wat er mis kan gaan
| Koppeling | Risico | Maatregel |
|---|---|---|
| Gmail / Microsoft 365 | Tokens verlopen, rate limits, dubbele/gemiste mails, threading | OAuth-refresh + alerting, idempotente sync, cursor per mailbox |
| LLM-API (Claude) | Storing, hallucinatie, **prompt-injection**, kosten | Retry/queue, geen tools of ledendata in de prompt, alleen JSON-output, mens keurt altijd goed, kosten per mail gelogd |
| Sportlink (KNVB/KNHB) | Ledenbron van de bond; API-toegang en datakwaliteit onzeker | Eenrichtings-import, Sportlink blijft leidend |
| SMTP / verzenden | Deliverability (SPF/DKIM), verkeerde ontvanger | Verzenden vanaf clubdomein, in test-omgeving ontvanger-allowlist |
| Betalingen (Mollie/SEPA) | Mislukte incasso's, reconciliatie | Webhooks + handmatige matching |

## Security en privacy (AVG)
- **Clubscheiding** via RLS + geautomatiseerde tests die cross-club toegang proberen.
- **Rollen binnen een club** (bestuur, ledenadmin, jeugd, trainer) — least privilege.
- **Bijzondere persoonsgegevens** (gezondheid, mail 3): gemarkeerd, beperkt zichtbaar, niet in samenvattingen voor anderen.
- **BSN** wordt nooit opgeslagen of naar de AI gestuurd; IBAN gemaskeerd.
- **Injection** (mail 4): mailinhoud is data, nooit instructie; het model kan niets uitvoeren; verdachte mails worden gemarkeerd.
- Hosting in de EU, verwerkersovereenkomsten (Supabase, Vercel, Anthropic), bewaartermijnen, secrets versleuteld, audit-log.

## Planning
| Week | Oplevering |
|---|---|
| 1 | Fundament: auth, rollen, datamodel, RLS + tests, mailkoppeling per club |
| 2 | AI-inbox: classificatie, extractie, voorstel, review- en verzendflow, eval-set van echte mails |
| 3 | Leden & teams, Sportlink-import, afmeldingen gekoppeld aan events |
| 4 | Contributie (termijnen), vrijwilligers, wedstrijden/trainingen, dashboard |
| 5 | Hardening: security-review, monitoring, AVG-documentatie, pilot met één club |

## Vragen aan de klant vooraf
1. Welke mailproviders gebruiken de clubs, en mogen wij namens het clubdomein versturen?
2. Gebruiken de clubs Sportlink, en is er API-toegang?
3. Welke rollen zijn er binnen een club, en wie mag welke mail zien (bijv. bestuursklachten, medische info)?
4. Wie is verwerkingsverantwoordelijke, en welke bewaartermijnen gelden?
5. Wat is het budget per mail / per club per maand voor AI?
6. Welke talen moeten antwoorden ondersteunen?
7. Wat is "klaar" na 5 weken: één pilotclub live, of meerdere?
