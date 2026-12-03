// Extra demo-mails (niet uit de opdracht): 10 per club, voor een vollere inbox.
// Message-ID's beginnen met "extra-", zodat de eval (testmail-NN) ze negeert.
import type { SeedMail } from "./seed-mails";

export const EXTRA_MAILS: SeedMail[] = [
  // ---------------------------------------------------------------- VV De Zwaluwen
  {
    n: 1, club: "zwaluwen",
    fromName: "Esther van Leeuwen", fromEmail: "esther.vanleeuwen@example.nl",
    to: "jeugd@vvdezwaluwen.example",
    date: "2026-11-27T07:48:00+01:00",
    subject: "Isa ziek, kan zaterdag niet spelen",
    body: `Goedemorgen,

Isa (MO13-1) heeft griep en ligt sinds gisteren met koorts op bed. Ze kan zaterdag dus niet meespelen tegen Oranje Boys. Willen jullie dit doorgeven aan de trainer?

Groet,
Esther van Leeuwen`,
  },
  {
    n: 2, club: "zwaluwen",
    fromName: "Marco Hendriks", fromEmail: "marco.hendriks@example.nl",
    to: "penningmeester@vvdezwaluwen.example",
    date: "2026-11-27T12:05:00+01:00",
    subject: "Contributie twee keer afgeschreven",
    body: `Beste penningmeester,

Deze maand is de contributie voor Luuk twee keer van mijn rekening afgeschreven, allebei op 25 november (2x € 18,50). Kunnen jullie één bedrag terugboeken?

Alvast bedankt,
Marco Hendriks`,
  },
  {
    n: 3, club: "zwaluwen",
    fromName: "Mirjam Visser", fromEmail: "mirjam.visser@example.nl",
    to: "info@vvdezwaluwen.example",
    date: "2026-11-28T09:30:00+01:00",
    subject: "Mijn dochter wil graag voetballen",
    body: `Hallo,

Mijn dochter Saar is 8 en wil heel graag op voetbal. Ze heeft het nog nooit bij een club gedaan, wel veel op het schoolplein. Kan ze een keer meetrainen? En wat kost een lidmaatschap ongeveer?

Groetjes,
Mirjam Visser`,
  },
  {
    n: 4, club: "zwaluwen",
    fromName: "Gerrit van Dijk", fromEmail: "gerrit.vandijk@example.nl",
    to: "vrijwilligers@vvdezwaluwen.example",
    date: "2026-11-28T16:12:00+01:00",
    subject: "Bardienst 6 december ruilen",
    body: `Hoi,

Ik sta op zaterdag 6 december ingedeeld voor de bardienst van 9:00 tot 12:00, maar dan ben ik op een bruiloft. Kan iemand met mij ruilen? Ik kan de week erna wel een dubbele dienst draaien.

Gerrit`,
  },
  {
    n: 5, club: "zwaluwen",
    fromName: "Ria Verhoef", fromEmail: "ria.verhoef@example.nl",
    to: "secretariaat@vvdezwaluwen.example",
    date: "2026-11-29T18:40:00+01:00",
    subject: "Lekkage kleedkamer 3 en koude douches",
    body: `Hallo,

Na de wedstrijden vanmiddag stond er water op de vloer van kleedkamer 3. Het lijkt van het plafond te komen. Ook waren de douches in kleedkamer 3 en 4 de hele middag koud. Ik heb een emmer neergezet en de kleedkamer afgesloten.

Ria (kantine)`,
  },
  {
    n: 6, club: "zwaluwen",
    fromName: "J. Schipper", fromEmail: "j.schipper@example.nl",
    to: "bestuur@vvdezwaluwen.example",
    date: "2026-11-30T21:15:00+01:00",
    subject: "Overlast lichtmasten en parkeren",
    body: `Geacht bestuur,

Ik woon aan de Sportlaan, tegenover uw sportpark. Op dinsdag- en donderdagavond branden de lichtmasten tot na 22:30 en dat schijnt recht in onze slaapkamer. Daarnaast parkeren ouders bij de jeugdtrainingen op de stoep, waardoor ik met de rolstoel van mijn vrouw niet langs kan.

Ik hoop dat u hier iets aan kunt doen voordat ik naar de gemeente stap.

J. Schipper`,
  },
  {
    n: 7, club: "zwaluwen",
    fromName: "Wedstrijdsecretariaat SV Oranje Boys", fromEmail: "wedstrijden@oranjeboys.example",
    to: "secretariaat@vvdezwaluwen.example",
    date: "2026-12-01T10:02:00+01:00",
    subject: "Verzoek verplaatsen wedstrijd JO17-1",
    body: `Beste wedstrijdsecretaris,

Onze JO17-1 speelt op zaterdag 13 december uit bij jullie JO17-1 (aftrap 14:30). Door een schoolreis van een groot deel van ons team willen we vragen of de wedstrijd verplaatst kan worden naar woensdagavond 17 december, 19:30. Als jullie akkoord zijn, geven wij het door aan de bond.

Met sportieve groet,
Wedstrijdsecretariaat SV Oranje Boys`,
  },
  {
    n: 8, club: "zwaluwen",
    fromName: "Jeroen Kok", fromEmail: "jeroen.kok.voorzitter@mailbox-direct.example",
    to: "penningmeester@vvdezwaluwen.example",
    date: "2026-12-01T13:47:00+01:00",
    subject: "Spoed: betaling vandaag nog",
    body: `Hoi,

Ik zit de hele middag in overleg en ben slecht bereikbaar. Kun je vandaag nog € 2.450 overmaken naar onze nieuwe leverancier van de trainingsmaterialen? Ze leveren alleen als het vandaag binnen is. Rekeningnummer stuur ik je zo. Bel me niet, ik reageer alleen per mail. Graag even bevestigen als het gedaan is.

Jeroen
Voorzitter`,
  },
  {
    n: 9, club: "zwaluwen",
    fromName: "Wouter Bos", fromEmail: "wouter.bos@example.nl",
    to: "jeugd@vvdezwaluwen.example",
    date: "2026-12-01T19:20:00+01:00",
    subject: "Noah hersenschudding",
    body: `Beste jeugdcommissie,

Noah (JO11-2) is zaterdag tijdens de wedstrijd hard gevallen en heeft een lichte hersenschudding. De huisarts zegt minimaal drie weken niet sporten en daarna rustig opbouwen. Willen jullie dit aan zijn trainer doorgeven? Liever niet in de teamapp, Noah vindt het vervelend als iedereen het weet.

Groet,
Wouter Bos`,
  },
  {
    n: 10, club: "zwaluwen",
    fromName: "Bakkerij Prins", fromEmail: "info@bakkerijprins.example",
    to: "info@vvdezwaluwen.example",
    date: "2026-12-02T08:55:00+01:00",
    subject: "Sponsoring shirts JO9-1",
    body: `Beste mensen van De Zwaluwen,

Onze zoon Bas speelt in de JO9-1 en wij zouden als bakkerij graag nieuwe shirts voor het team sponsoren, met ons logo op de rug. Met wie kunnen we hierover contact opnemen en wat zijn de mogelijkheden?

Hartelijke groet,
Bakkerij Prins`,
  },

  // ---------------------------------------------------------------- HC Rietveld
  {
    n: 11, club: "rietveld",
    fromName: "Charlotte de Vries", fromEmail: "charlotte.devries@example.nl",
    to: "info@hcrietveld.example",
    date: "2026-11-27T08:20:00+01:00",
    subject: "Afmelding Pim toernooi zaterdag",
    body: `Hoi,

Pim (E4) kan zaterdag niet mee naar het toernooi in Zeist, zijn opa wordt 80. Volgende week is hij er weer.

Groetjes,
Charlotte de Vries`,
  },
  {
    n: 12, club: "rietveld",
    fromName: "Joost van den Berg", fromEmail: "joost.vandenberg@example.nl",
    to: "ledenadministratie@hcrietveld.example",
    date: "2026-11-27T20:31:00+01:00",
    subject: "Opzegging Noor",
    body: `Beste ledenadministratie,

Noor (MB1) wil stoppen met hockey, ze heeft het te druk met school. Graag haar lidmaatschap opzeggen per het einde van dit seizoen. Moeten we de stick en het tenue van de club nog ergens inleveren?

Met vriendelijke groet,
Joost van den Berg`,
  },
  {
    n: 13, club: "rietveld",
    fromName: "Sarah Thompson", fromEmail: "sarah.thompson@example.com",
    to: "ledenadministratie@hcrietveld.example",
    date: "2026-11-28T11:14:00+01:00",
    subject: "Two kids want to join",
    body: `Hello,

We moved to Bilthoven from Sydney last month. Our children Mia (8) and Jack (11) both played hockey in Australia for three years. Is there room in your youth teams, or is there a waiting list? Do they need to bring their own sticks?

Kind regards,
Sarah Thompson`,
  },
  {
    n: 14, club: "rietveld",
    fromName: "Erik Hofman", fromEmail: "erik.hofman@example.nl",
    to: "vrijwilligers@hcrietveld.example",
    date: "2026-11-28T21:05:00+01:00",
    subject: "Coach worden JA1?",
    body: `Hallo,

Mijn zoon Lars speelt in de JA1 en ik hoorde dat het team na de winterstop een nieuwe coach zoekt. Ik wil dat graag doen. Ik heb zelf twintig jaar gehockeyd maar nooit gecoacht. Is er een cursus of begeleiding?

Erik Hofman`,
  },
  {
    n: 15, club: "rietveld",
    fromName: "Bart Koster", fromEmail: "bart.koster@example.nl",
    to: "info@hcrietveld.example",
    date: "2026-12-01T16:45:00+01:00",
    subject: "Verlichting veld 1 doet het niet",
    body: `Hoi,

De lichtmasten van veld 1 gaan niet aan. Vanavond staan daar vanaf 18:30 drie trainingen gepland (D3, MB1 en Dames 1). Ik heb de stoppen in het hok gecontroleerd, die zijn het niet. Kan iemand de installateur bellen of de trainingen verplaatsen?

Bart (trainer D3)`,
  },
  {
    n: 16, club: "rietveld",
    fromName: "Merel Dijkstra", fromEmail: "merel.dijkstra@example.nl",
    to: "bestuur@hcrietveld.example",
    date: "2026-11-29T22:10:00+01:00",
    subject: "Teamindeling E4",
    body: `Beste bestuur,

Mijn dochter is dit seizoen in de E4 ingedeeld terwijl ze vorig jaar een van de beste van haar team was. Twee meisjes die minder lang spelen zitten wel in de E2. Niemand heeft ons uitgelegd waarom. Ze is er erg verdrietig over en wil bijna stoppen. Ik wil graag weten hoe de indeling tot stand komt en of er nog iets aan te doen is.

Merel Dijkstra`,
  },
  {
    n: 17, club: "rietveld",
    fromName: "Hanneke Zwart", fromEmail: "hanneke.zwart@example.nl",
    to: "ledenadministratie@hcrietveld.example",
    date: "2026-11-30T10:25:00+01:00",
    subject: "Herinnering contributie, maar al betaald",
    body: `Goedemorgen,

Ik kreeg gisteren een herinnering dat de contributie nog openstaat, maar ik heb op 3 oktober het volledige bedrag van € 285 overgemaakt, met lidnummer H-2214 in de omschrijving. Kunnen jullie dit nakijken?

Groet,
Hanneke Zwart`,
  },
  {
    n: 18, club: "rietveld",
    fromName: "TopRank Online", fromEmail: "sales@toprank-online.example",
    to: "info@hcrietveld.example",
    date: "2026-12-01T09:00:00+01:00",
    subject: "Uw website op #1 in Google? 50% korting deze week",
    body: `Beste ondernemer,

Wij hebben uw website geanalyseerd en zien veel kansen. Met ons SEO-pakket staat u binnen 30 dagen bovenaan in Google. Alleen deze week 50% korting! Klik hier voor een gratis analyse.

Team TopRank Online`,
  },
  {
    n: 19, club: "rietveld",
    fromName: "Femke Brink", fromEmail: "femke.brink@example.nl",
    to: "ledenadministratie@hcrietveld.example",
    date: "2026-12-02T12:40:00+01:00",
    subject: "Gegevens aanpassen",
    body: `Hoi,

Wil je mijn gegevens aanpassen? Mijn nieuwe e-mailadres is femke.brink@example.org en mijn mobiele nummer is 06-11223344. Ook staat mijn geboortedatum in de app verkeerd: het moet 14-03-1996 zijn, niet 1997.

Dank!
Femke Brink (Dames 1)`,
  },
  {
    n: 20, club: "rietveld",
    fromName: "Eva Timmer", fromEmail: "eva.timmer@example.nl",
    to: "bestuur@hcrietveld.example",
    date: "2026-12-02T21:30:00+01:00",
    subject: "Zorgen over een speelster",
    body: `Beste bestuur,

Ik ben assistent-coach bij de MB1. De laatste weken maak ik me zorgen over een van de meiden: ze is erg stil, trekt zich terug, en ik heb twee keer blauwe plekken op haar armen gezien die volgens haar "van het hockeyen" komen. Ik weet niet goed wat ik hiermee moet en wil niemand onterecht beschuldigen.

Bij wie kan ik hier vertrouwelijk over praten? Ik wil liever niet dat dit buiten het bestuur bekend wordt.

Eva Timmer`,
  },
];
