"use client";

import { COMMON_BEATS } from "@/lib/song-details";

export type SongDetailsFormValue = {
  keySignature: string;
  beat: string;
  tempoBpm: string;
  capo: string;
};

export const emptySongDetailsForm: SongDetailsFormValue = {
  keySignature: "",
  beat: "",
  tempoBpm: "",
  capo: "",
};

const inputClass =
  "mt-1 w-full rounded-md border border-zinc-300 bg-white px-3 py-2 text-sm";

/** Key, beat, tempo and capo: the facts a player wants before the first bar. */
export function SongDetailsFields({
  value,
  onChange,
}: {
  value: SongDetailsFormValue;
  onChange: (next: SongDetailsFormValue) => void;
}) {
  const set = (patch: Partial<SongDetailsFormValue>) => onChange({ ...value, ...patch });

  return (
    <fieldset className="grid grid-cols-2 gap-4 sm:grid-cols-4">
      <legend className="sr-only">Song details</legend>
      <label className="block text-sm font-medium">
        Key
        <input
          value={value.keySignature}
          onChange={(e) => set({ keySignature: e.target.value })}
          placeholder="D major"
          className={inputClass}
        />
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
        Tempo <span className="font-normal text-zinc-500">(BPM)</span>
        <input
          value={value.tempoBpm}
          onChange={(e) => set({ tempoBpm: e.target.value })}
          placeholder="96"
          inputMode="numeric"
          className={inputClass}
        />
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
