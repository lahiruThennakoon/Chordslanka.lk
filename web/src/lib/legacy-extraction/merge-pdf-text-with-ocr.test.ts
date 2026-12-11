import { describe, expect, it } from "vitest";
import {
  dropUnbackedLetters,
  mergePdfTextWithOcr,
  reconcileLyricLine,
  rescaleChordColumns,
  textLayerAgreesWithOcr,
} from "./merge-pdf-text-with-ocr";

describe("rescaleChordColumns", () => {
  it("moves chords in step with a longer lyric", () => {
    expect(rescaleChordColumns("A    B", 10, 20)).toBe("A         B");
  });

  it("moves chords in step with a shorter lyric", () => {
    expect(rescaleChordColumns("A         B", 20, 10)).toBe("A    B");
  });

  it("leaves chords alone when the length is unchanged", () => {
    expect(rescaleChordColumns("A    B", 10, 10)).toBe("A    B");
  });
});

describe("reconcileLyricLine", () => {
  it("takes the layer's word where the OCR misread a plain word", () => {
    expect(reconcileLyricLine("පාළුවූ මා සිතින්", "පාළුවූ මා සිනින්")).toBe(
      "පාළුවූ මා සිතින්",
    );
  });

  it("takes the OCR's word where the layer garbled a kombuva syllable", () => {
    expect(reconcileLyricLine("මා යෙයේ බැඳී", "මා කෙරේ බැඳී")).toBe(
      "මා කෙරේ බැඳී",
    );
  });

  it("does not trust a layer word that has a stray vowel sign", () => {
    expect(reconcileLyricLine("වාලුො මිරිගු", "වාලුකා මිරිගු")).toBe(
      "වාලුකා මිරිගු",
    );
  });

  it("ignores Latin the OCR produced for a Sinhala word", () => {
    expect(reconcileLyricLine("තනිවී මා සිතින්", "$53 මා BBS")).toBe(
      "තනිවී මා සිතින්",
    );
  });

  it("keeps the layer's punctuation and spacing", () => {
    expect(reconcileLyricLine("නිමවූ  අද -  මා", "නිමවූ අද ~_ මා")).toBe(
      "නිමවූ  අද -  මා",
    );
  });

  it("keeps the layer's word when the OCR dropped one", () => {
    expect(reconcileLyricLine("ඇය යාවි ඇදී", "ඇය ඇදී")).toBe("ඇය යාවි ඇදී");
  });
});

describe("dropUnbackedLetters", () => {
  it("removes letters with no glyph behind them", () => {
    expect(dropUnbackedLetters("ඇආඝාදරේ", "ආදයේ")).toBe("ආදරේ");
  });

  it("leaves a correctly read kombuva word alone", () => {
    expect(dropUnbackedLetters("මෙසේ", "යමයේ")).toBe("මෙසේ");
    expect(dropUnbackedLetters("සෙනෙහෙ", "යෙයෙයෙ")).toBe("සෙනෙහෙ");
  });

  it("keeps the second letter of a conjunct", () => {
    expect(dropUnbackedLetters("චන්ද්රේ", "චේයේ")).toContain("ද්ර");
  });
});

describe("textLayerAgreesWithOcr", () => {
  it("trusts a layer that only differs in a few syllables", () => {
    expect(
      textLayerAgreesWithOcr(["මා යෙයේ බැඳී සිතින්"], ["මා කෙරේ බැඳී සිනින්"]),
    ).toBe(true);
  });

  it("distrusts a layer that reads as different letters throughout", () => {
    expect(
      textLayerAgreesWithOcr(["කකක කකක කකක"], ["ගගගගගග ගගගගගග ගගගගගග"]),
    ).toBe(false);
  });

  it("distrusts a layer whose lines cannot be paired with the OCR", () => {
    expect(textLayerAgreesWithOcr(["මා කෙරේ බැඳී", "ඇය යාවි ඇදී"], ["මා කෙරේ බැඳී"])).toBe(
      false,
    );
  });
});

describe("mergePdfTextWithOcr", () => {
  it("rebuilds lyrics word by word when the layer is mostly right", () => {
    const embedded = ["D       G", "පාළුවූ මා සිතින් - ගිලියෙමින්"].join("\n");
    const ocr = "පාළුවූ මා BBS - ගිලිහෙමින්";
    const result = mergePdfTextWithOcr(embedded, ocr);

    expect(result.reconciled).toBe(true);
    expect(result.text.split("\n")[1]).toBe("පාළුවූ මා සිතින් - ගිලිහෙමින්");
  });

  it("keeps chords over the same syllables after replacing the lyric", () => {
    const embedded = ["A    B", "කකක කකක කකක"].join("\n");
    const ocr = ["ගගගගගග ගගගගගග ගගගගගග"].join("\n");
    const result = mergePdfTextWithOcr(embedded, ocr);
    const [chords, lyric] = result.text.split("\n");

    expect(result.replacedLines).toBe(1);
    expect(lyric).toBe("ගගගගගග ගගගගගග ගගගගගග");
    // The lyric roughly doubled in length, so B moves out with it.
    expect(chords!.indexOf("B")).toBeGreaterThan(5);
  });
});
