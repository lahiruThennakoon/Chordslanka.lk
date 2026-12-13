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

describe("chord rows the OCR reads as Sinhala noise", () => {
  const layer = [
    "CHORUS",
    "         C         G      E",
    "වළා තීරයෙන් එහා යකායහේද ය ෝකෙක්",
    "Am             G        C",
    "ය ාො ඇයදන් පැතුම් බිඟුන්",
    "VERSE 1",
    "F       G         C",
    "බිදී ය ාෙන් සිතින්..",
  ].join("\n");
  const ocr = [
    "ල් ලූ [සා ගා ණෲ",
    "වළා තීරයෙන් එහා කොහේද ලොකයක්",
    "&' ල් ගා ॥ 1: 7 ණෲ ල්",
    "සොයා ඇඳෙන් පැතුම් බිඟුන්",
    "බිදී නොයන් සිනින්..",
  ].join("\n");

  it("keeps every lyric under its own chords", async () => {
    const { mergePdfTextWithOcr } = await import("./merge-pdf-text-with-ocr");
    const lines = mergePdfTextWithOcr(layer, ocr).text.split("\n");
    expect(lines[2]).toBe("වළා තීරයෙන් එහා කොහේද ලොකයක්");
    expect(lines[4]).toBe("සොයා ඇඳෙන් පැතුම් බිඟුන්");
    // The layer's whole word wins over the OCR's misread letter.
    expect(lines[7]).toBe("බිදී නොයන් සිතින්..");
  });

  it("never borrows a layer word that lost a glyph", async () => {
    const { patchOcrLine } = await import("./merge-pdf-text-with-ocr");
    expect(patchOcrLine("සිහිල් සහන් සුසුන් සරින්", "සිහිල් හන් සුසුන් රින්")).toBe(
      "සිහිල් සහන් සුසුන් සරින්",
    );
  });
});

describe("scans laid out by a vision model", () => {
  it("drops handwriting the OCR appends after the lyric", async () => {
    const { trimMarginNoise } = await import("./merge-pdf-text-with-ocr");
    expect(trimMarginNoise("සිතින් මා නොසැලී හිඳිද්දී        / / le Ne")).toBe(
      "සිතින් මා නොසැලී හිඳිද්දී",
    );
    expect(trimMarginNoise("G       Em     G      D")).toBe("G       Em     G      D");
  });

  it("takes every lyric word from the OCR, never from the model", () => {
    const layout = ["G        Em", "නිම දුටු ඒ හදේ සිත නොසැලී"].join("\n");
    const ocr = "නිවා දැමු ඒ නෙත් පිඩා නොසැලී        L";
    const merged = mergePdfTextWithOcr(layout, ocr, { ocrWordsOnly: true });
    expect(merged.text.split("\n")[1]).toBe("නිවා දැමු ඒ නෙත් පිඩා නොසැලී");
    expect(merged.reconciled).toBe(false);
  });
});
