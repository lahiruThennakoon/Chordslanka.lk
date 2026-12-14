"use client";

import { useRouter } from "next/navigation";
import { useRef, useState } from "react";
import { Avatar } from "@/components/site/tiles";

export type AdminArtist = {
  id: string;
  name: string;
  songs: number;
  photoUrl: string | null;
  photoCredit: string | null;
};

const MAX_SIDE = 1024;

const PROBLEMS: Record<string, string> = {
  not_a_photo: "That file is not a JPEG, PNG or WebP photo.",
  too_big: "That photo is too large.",
  unauthorized: "You are signed out. Sign in again.",
};

/** Shrink the picture in the browser first, so a large phone photo uploads quickly. */
async function shrink(file: File): Promise<Blob> {
  try {
    const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
    const scale = Math.min(1, MAX_SIDE / Math.max(bitmap.width, bitmap.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bitmap.width * scale);
    canvas.height = Math.round(bitmap.height * scale);
    canvas.getContext("2d")?.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
    const blob = await new Promise<Blob | null>((resolve) => canvas.toBlob(resolve, "image/jpeg", 0.9));
    return blob ?? file;
  } catch {
    // The server checks and resizes it anyway.
    return file;
  }
}

/** One artist: their face or initials, and the controls to add, replace or remove the photo. */
export function ArtistPhotoRow({ artist }: { artist: AdminArtist }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [credit, setCredit] = useState(artist.photoCredit ?? "");
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  async function send(request: () => Promise<Response>, done: string) {
    setBusy(true);
    setMessage(null);
    try {
      const response = await request();
      if (!response.ok) {
        const body = (await response.json().catch(() => ({}))) as { error?: string };
        setMessage(PROBLEMS[body.error ?? ""] ?? "That did not work. Try again.");
        return;
      }
      setMessage(done);
      router.refresh();
    } catch {
      setMessage("That did not work. Check your connection and try again.");
    } finally {
      setBusy(false);
      if (input.current) input.current.value = "";
    }
  }

  const upload = (file: File) =>
    send(async () => {
      const form = new FormData();
      form.set("photo", await shrink(file), "photo.jpg");
      form.set("credit", credit);
      return fetch(`/api/admin/artists/${artist.id}/photo`, { method: "POST", body: form });
    }, "Saved.");

  const remove = () => {
    if (!window.confirm(`Remove the photo of ${artist.name}?`)) return;
    void send(() => fetch(`/api/admin/artists/${artist.id}/photo`, { method: "DELETE" }), "Removed.");
  };

  return (
    <li className="flex flex-wrap items-center gap-x-4 gap-y-3 px-4 py-3">
      <Avatar name={artist.name} photoUrl={artist.photoUrl} size="lg" />
      <div className="min-w-0 flex-1 basis-40">
        <a href={`/artists/${artist.id}`} target="_blank" rel="noreferrer" className="font-medium hover:underline">
          {artist.name}
        </a>
        <p className="text-xs text-zinc-500">
          {artist.songs} {artist.songs === 1 ? "song" : "songs"}
        </p>
        <p role="status" className="text-xs text-zinc-700">
          {message}
        </p>
      </div>
      <div className="flex min-w-0 flex-1 basis-72 flex-wrap items-center gap-2">
        <input
          type="text"
          value={credit}
          onChange={(event) => setCredit(event.target.value)}
          maxLength={120}
          placeholder="Photo credit (optional)"
          aria-label={`Photo credit for ${artist.name}`}
          className="h-9 min-w-0 flex-1 basis-40 rounded-md border border-zinc-300 px-3 text-sm"
        />
        <input
          ref={input}
          type="file"
          accept="image/jpeg,image/png,image/webp"
          className="sr-only"
          aria-label={`Choose a photo of ${artist.name}`}
          onChange={(event) => {
            const file = event.target.files?.[0];
            if (file) void upload(file);
          }}
        />
        <button
          type="button"
          disabled={busy}
          onClick={() => input.current?.click()}
          className="h-9 rounded-md bg-zinc-900 px-3 text-sm font-medium text-white hover:bg-zinc-800 disabled:opacity-60"
        >
          {busy ? "Working…" : artist.photoUrl ? "Replace photo" : "Upload photo"}
        </button>
        {artist.photoUrl ? (
          <button
            type="button"
            disabled={busy}
            onClick={remove}
            className="h-9 rounded-md border border-zinc-300 px-3 text-sm hover:bg-zinc-100 disabled:opacity-60"
          >
            Remove
          </button>
        ) : null}
      </div>
    </li>
  );
}
