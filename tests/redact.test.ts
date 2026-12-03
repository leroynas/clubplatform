import { describe, expect, it } from "vitest";
import { isValidBsn, maskForAi, maskIban, redactBsn, redactForStorage } from "@/lib/privacy/redact";
import { SEED_MAILS } from "../scripts/seed-mails";

describe("BSN", () => {
  it("elfproef", () => {
    expect(isValidBsn("111222333")).toBe(true);
    expect(isValidBsn("123456789")).toBe(false);
    expect(isValidBsn("000000000")).toBe(false);
  });

  it("verwijdert het BSN uit testmail 2, maar laat lidnummer en IBAN staan", () => {
    const body = SEED_MAILS.find((m) => m.n === 2)!.body;
    const { text, redactions } = redactForStorage(body);
    expect(text).not.toContain("111222333");
    expect(text).toContain("[BSN verwijderd]");
    expect(text).toContain("Lidnummer 20418");
    expect(text).toContain("NL91ABNA0417164300"); // nodig voor de terugbetaling
    expect(redactions).toEqual(["bsn"]);
  });

  it("verwijdert een ongeldig nummer als 'BSN' ervoor staat", () => {
    expect(redactBsn("mijn bsn: 123456789").text).toBe("mijn bsn: [BSN verwijderd]");
  });

  it("laat telefoonnummers en korte getallen met rust", () => {
    const t = "Bel 06-12345678 of 0612345678. Lidnummer H-3307, postcode 3721 AB.";
    expect(redactBsn(t).text).toBe(t);
  });
});

describe("IBAN", () => {
  it("maskeert met en zonder spaties", () => {
    expect(maskIban("NL91ABNA0417164300").text).toBe("NL91 **** **** 4300");
    expect(maskIban("NL91 ABNA 0417 1643 00").text).toBe("NL91 **** **** 4300");
  });

  it("AI krijgt geen BSN en geen volledige IBAN te zien", () => {
    const body = SEED_MAILS.find((m) => m.n === 2)!.body;
    const ai = maskForAi(body);
    expect(ai).not.toContain("111222333");
    expect(ai).not.toContain("0417164300");
  });
});
