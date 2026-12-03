// Privacyfilters die draaien vóór opslag en vóór elke AI-aanroep.

/** Elfproef voor BSN (8 of 9 cijfers). */
export function isValidBsn(digits: string): boolean {
  const d = digits.padStart(9, "0");
  if (!/^\d{9}$/.test(d) || /^0+$/.test(d)) return false;
  let sum = 0;
  for (let i = 0; i < 8; i++) sum += Number(d[i]) * (9 - i);
  sum -= Number(d[8]);
  return sum % 11 === 0;
}

const BSN_CANDIDATE = /(?<![\d-])(\d{8,9}|\d{4}\.\d{2}\.\d{3}|\d{3}[ .]\d{3}[ .]\d{3})(?![\d-])/g;
const BSN_KEYWORD = /\b(bsn|burgerservicenummer|sofi)/i;

/**
 * Verwijdert BSN's. Een club mag geen BSN verwerken, dus het wordt nooit
 * opgeslagen of naar de AI gestuurd. Match = elfproef geldig, óf een 8/9-cijferig
 * getal binnen 40 tekens na het woord "BSN".
 */
export function redactBsn(text: string): { text: string; found: number } {
  let found = 0;
  const out = text.replace(BSN_CANDIDATE, (match, _g, offset: number) => {
    const digits = match.replace(/\D/g, "");
    const before = text.slice(Math.max(0, offset - 40), offset);
    if (isValidBsn(digits) || BSN_KEYWORD.test(before)) {
      found++;
      return "[BSN verwijderd]";
    }
    return match;
  });
  return { text: out, found };
}

const IBAN = /\b([A-Z]{2}\d{2})[ ]?((?:[A-Z0-9]{4}[ ]?){2,7}[A-Z0-9]{1,4})\b/g;

/** Maskeert IBAN's tot de laatste 4 tekens: NL91 **** **** 4300. */
export function maskIban(text: string): { text: string; found: number } {
  let found = 0;
  const out = text.replace(IBAN, (match, prefix: string) => {
    const compact = match.replace(/\s/g, "");
    if (compact.length < 15 || compact.length > 34) return match;
    found++;
    return `${prefix} **** **** ${compact.slice(-4)}`;
  });
  return { text: out, found };
}

/** Voor opslag: BSN eruit. IBAN blijft (nodig voor bv. een terugbetaling). */
export function redactForStorage(text: string) {
  const bsn = redactBsn(text);
  return { text: bsn.text, redactions: bsn.found ? ["bsn"] : [] };
}

/** Voor de AI: ook IBAN's gemaskeerd; de AI heeft ze nooit nodig. */
export function maskForAi(text: string) {
  return maskIban(redactBsn(text).text).text;
}
