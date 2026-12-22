import { describe, expect, it } from "vitest";
import { D, pickLang, translate } from "@/lib/i18n-dict";

describe("language choice", () => {
  it("follows the browser language when it is French or Spanish", () => {
    expect(pickLang(["fr-FR", "en-US"])).toBe("fr");
    expect(pickLang(["es-MX"])).toBe("es");
    expect(pickLang(["en-GB", "fr"])).toBe("en");
  });

  it("skips unsupported languages and falls back to English", () => {
    expect(pickLang(["de-DE", "es"])).toBe("es");
    expect(pickLang(["de-DE", "it"])).toBe("en");
    expect(pickLang([])).toBe("en");
  });

  it("has every text in the three languages", () => {
    for (const [key, texts] of Object.entries(D)) {
      expect(texts.length, key).toBe(3);
      for (const text of texts) expect(text.trim().length, key).toBeGreaterThan(0);
    }
  });

  it("fills in values", () => {
    expect(translate("fr", "toast.closing", { n: 3 })).toBe("Clôture de 3 position(s)");
  });
});
