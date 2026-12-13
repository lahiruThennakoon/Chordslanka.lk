"use client";

import { COMMON_BEATS, MAJOR_KEYS, MINOR_KEYS, normalizeKey } from "@/lib/song-details";

export type SongDetailsFormValue = {
  keySignature: string;
  beat: string;
  capo: string;
};

export const emptySongDetailsForm: SongDetailsFormValue = {
  keySignature: "",
  beat: "",
  capo: "",
};

const inputClass =
  "mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm";

/** Key, beat and capo: the facts a player wants before the first bar. */
export function SongDetailsFields({
  value,
  onChange,
}: {
  value: SongDetailsFormValue;
  onChange: (next: SongDetailsFormValue) => void;
}) {
  const set = (patch: Partial<SongDetailsFormValue>) => onChange({ ...value, ...patch });

  // A key saved before the list existed ("A minor", "G") still selects its entry.
  const selectedKey = normalizeKey(value.keySignature) ?? "";
  const unlisted = value.keySignature.trim() && !selectedKey ? value.keySignature : null;

  return (
    <fieldset className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <legend className="sr-only">Song details</legend>
      <label className="block text-sm font-medium">
        Key
        <select
          value={unlisted ?? selectedKey}
          onChange={(e) => set({ keySignature: e.target.value })}
          className={inputClass}
        >
          <option value="">Not set</option>
          {unlisted ? <option value={unlisted}>{unlisted} (not a listed key)</option> : null}
          <optgroup label="Major">
            {MAJOR_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </optgroup>
          <optgroup label="Minor">
            {MINOR_KEYS.map((key) => (
              <option key={key} value={key}>
                {key}
              </option>
            ))}
          </optgroup>
        </select>
      </label>
      <label className="block text-sm font-medium">
        Beat
        <input
          value={value.beat}
          onChange={(e) => set({ beat: e.target.value })}
          placeholder="4/4"
          list="common-beats"
          inputMode="numeric"
          className={inputClass}
        />
        <datalist id="common-beats">
          {COMMON_BEATS.map((beat) => (
            <option key={beat} value={beat} />
          ))}
        </datalist>
      </label>
      <label className="block text-sm font-medium">
        Capo <span className="font-normal text-zinc-500">(fret)</span>
        <input
          value={value.capo}
          onChange={(e) => set({ capo: e.target.value })}
          placeholder="None"
          inputMode="numeric"
          className={inputClass}
        />
      </label>
    </fieldset>
  );
}
