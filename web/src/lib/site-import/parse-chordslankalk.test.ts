import { describe, expect, it } from "vitest";
import {
  decodeEntities,
  parseBarsRow,
  parseChordRow,
  parseChordslankalkSong,
} from "./parse-chordslankalk";

describe("decodeEntities", () => {
  it("decodes named and numeric references", () => {
    expect(decodeEntities("A&amp;B &#39;x&#39; &#x41;")).toBe("A&B 'x' A");
  });
});

describe("parseChordRow", () => {
  it("writes each chord at the column it is tagged with", () => {
    const html =
      '<b class="ch" data-chord="F" data-col="0">F</b>' +
      '<b class="ch" data-chord="Bb" data-col="8">Bb</b>' +
      '<b class="ch" data-chord="C" data-col="18">C</b>';
    const row = parseChordRow(html);
    expect(row.indexOf("F")).toBe(0);
    expect(row.indexOf("Bb")).toBe(8);
    expect(row.indexOf("C")).toBe(18);
  });

  it("never lets two chords collide into one word", () => {
    const html =
      '<b class="ch" data-chord="Am" data-col="0">Am</b>' +
      '<b class="ch" data-chord="G" data-col="1">G</b>';
    expect(parseChordRow(html)).toBe("Am G");
  });
});

describe("parseBarsRow", () => {
  it("keeps empty bars and multi-chord bars intact", () => {
    const html =
      '<span class="bar"><b class="ch" data-chord="Gm">Gm</b></span>' +
      '<span class="bar"><span class="x">-</span></span>' +
      '<span class="bar"><b class="ch" data-chord="C">C</b>' +
      '<b class="ch" data-chord="D">D</b></span>';
    expect(parseBarsRow(html)).toBe("Gm | - | C D");
  });
});

describe("parseChordslankalkSong", () => {
  const page = [
    '<div data-song data-id="42" data-key="F" data-capo="0" data-width="35">',
    '<h1 class="page-title">Ansathu Malakata<span> chords</span></h1>',
    '<p>by <a href="/search_artist.php?artist=Nelu">Nelu Adhikari</a></p>',
    '<span class="chip-dark"><span>Beat</span><strong class="font-mono">4/4</strong></span>',
    '<p>Contributed by <a href="/contributor.php?user_id=1">Shalin Jayasuriya</a></p>',
    '<section class="sheet-sec" data-name="Intro/Inter">',
    '<p class="sheet-label">Intro/Inter</p>',
    '<div class="sheet-bars" style="x"><span class="bar"><b class="ch" data-chord="Gm">Gm</b></span>',
    '<span class="bar"><span class="x">-</span></span></div>',
    "</section>",
    '<section class="sheet-sec" data-name="chorus">',
    '<p class="sheet-label">chorus</p>',
    '<div class="sheet-line">Male</div>',
    '<div class="sheet-line sheet-chords" data-chord-line>',
    '<b class="ch" data-chord="F" data-col="0">F</b>',
    '<b class="ch" data-chord="Bb" data-col="8">Bb</b></div>',
    '<div class="sheet-line">Ahasata sonduruda sanda ketharam</div>',
    "</section>",
  ].join("");

  it("reads the song metadata", () => {
    const song = parseChordslankalkSong(page)!;
    expect(song.sourceId).toBe("42");
    expect(song.title).toBe("Ansathu Malakata");
    expect(song.artist).toBe("Nelu Adhikari");
    expect(song.contributorName).toBe("Shalin Jayasuriya");
    expect(song.keySignature).toBe("F");
    expect(song.beat).toBe("4/4");
    expect(song.capo).toBeNull();
  });

  it("pairs each chord row with the lyric under it", () => {
    const song = parseChordslankalkSong(page)!;
    const paired = song.lines.find((line) => line.lyric.startsWith("Ahasata"))!;
    expect(paired.chords).toBe("F       Bb");
  });

  it("separates sections with a divider and keeps their labels", () => {
    const song = parseChordslankalkSong(page)!;
    expect(song.lines[0]).toEqual({ lyric: "Intro/Inter" });
    expect(song.lines.filter((line) => line.lyric === "---")).toHaveLength(1);
    expect(song.lines.some((line) => line.lyric === "chorus")).toBe(true);
  });

  it("marks a bar row as chord-only", () => {
    const song = parseChordslankalkSong(page)!;
    expect(song.lines[1]).toEqual({ chords: "Gm | -", lyric: "—" });
  });

  it("returns null for a page that is not a song", () => {
    expect(parseChordslankalkSong("<html><body>404</body></html>")).toBeNull();
  });

  it("falls back to the preformatted block on a guitar tab page", () => {
    const tab = [
      '<div data-song data-id="7" data-key="Dm" data-capo="0">',
      "<h1>Iri Thalunu Wala<span> chords</span></h1>",
      '<pre class="font-mono">\n[Intro]\n |  Dm |  Am |     Mudu thara\n</pre>',
    ].join("");
    const song = parseChordslankalkSong(tab)!;
    expect(song.lines).toEqual([
      { lyric: "[Intro]" },
      { lyric: " |  Dm |  Am |     Mudu thara" },
    ]);
  });
});

describe("parseChordslankalkSong gaps and spacing", () => {
  const bars = (...chords: string[]) =>
    `<div class="sheet-bars" style="x">${chords
      .map((chord) => `<span class="bar"><b class="ch" data-chord="${chord}">${chord}</b></span>`)
      .join("")}</div>`;
  const gap = '<div class="sheet-gap" aria-hidden="true"></div>';
  const page = [
    '<div data-song data-id="7" data-key="Dm" data-capo="0">',
    "<h1>Viduli <small>chords</small></h1>",
    '<section class="sheet-sec" data-name="Intro">',
    '<p class="sheet-label">Intro</p>',
    '<div class="sheet-line">(Strum)  Dm  -  -  -</div>',
    gap,
    bars("Dm", "C#"),
    bars("A", "G"),
    gap,
    bars("Dm", "C"),
    gap,
    "</section>",
    '<section class="sheet-sec" data-name="Verse">',
    '<p class="sheet-label">Verse</p>',
    gap,
    '<div class="sheet-line">First stanza</div>',
    gap,
    gap,
    '<div class="sheet-line">Second stanza</div>',
    "</section>",
  ].join("");

  it("keeps the gap between groups and the spacing of a line without chords", () => {
    const song = parseChordslankalkSong(page)!;
    expect(song.lines).toEqual([
      { lyric: "Intro" },
      { lyric: "(Strum)  Dm  -  -  -" },
      { lyric: "" },
      { chords: "Dm | C#", lyric: "—" },
      { chords: "A | G", lyric: "—" },
      { lyric: "" },
      { chords: "Dm | C", lyric: "—" },
      { lyric: "---" },
      { lyric: "Verse" },
      { lyric: "" },
      { lyric: "First stanza" },
      { lyric: "" },
      { lyric: "Second stanza" },
    ]);
  });
});
