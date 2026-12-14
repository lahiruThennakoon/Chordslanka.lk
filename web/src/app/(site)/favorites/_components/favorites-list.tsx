"use client";

import Link from "next/link";
import { useState } from "react";
import {
  createCategory,
  deleteCategory,
  groupFavorites,
  MAX_CATEGORIES,
  MAX_CATEGORY_NAME,
  moveFavorite,
  renameCategory,
  toggleFavorite,
  UNFILED,
  useFavoriteCategories,
  useFavorites,
  type Favorite,
  type FavoriteCategory,
} from "@/lib/favorites";
import { resendVerificationAction, type ResendResult } from "@/app/(site)/verify-actions";
import { useMember } from "@/lib/member";

const smallButton =
  "flex h-9 items-center rounded-md px-2 text-sm text-zinc-600 hover:bg-zinc-100 hover:text-zinc-900";
const inputClass =
  "h-10 min-w-0 flex-1 basis-48 rounded-lg border border-zinc-300 bg-white px-3 text-base outline-none focus:border-rose-400 sm:text-sm";

/** A nudge for a member who has not yet opened the link sent to their inbox. */
function ConfirmEmail({ email }: { email: string }) {
  const [result, setResult] = useState<ResendResult | "sending" | null>(null);
  const said =
    result === "sent"
      ? "Sent. Look in your inbox, and the spam folder."
      : result === "wait"
        ? "We have sent a few already. Try again in an hour."
        : result === "failed"
          ? "That could not be sent just now. Try again later."
          : null;
  return (
    <div className="mb-4 rounded-xl border border-accent/60 bg-accent/10 px-4 py-3 text-sm text-zinc-800">
      <p>
        <span className="font-semibold">Confirm your email.</span> We sent a link to{" "}
        <span className="break-all font-medium">{email}</span>. Opening it proves the address is yours, so you can
        always get back into your account.
      </p>
      <p className="mt-2 flex flex-wrap items-center gap-x-3 gap-y-1">
        <button
          type="button"
          disabled={result === "sending"}
          onClick={() => {
            setResult("sending");
            void resendVerificationAction().then(setResult, () => setResult("failed"));
          }}
          className="h-9 rounded-full border border-zinc-300 bg-white px-4 font-semibold text-zinc-900 hover:border-accent disabled:opacity-60"
        >
          {result === "sending" ? "Sending…" : "Send the link again"}
        </button>
        <span role="status">{said}</span>
      </p>
    </div>
  );
}

/** Where the list is kept, and for a guest how to keep it everywhere. */
function Where() {
  const member = useMember();
  if (member.status === "unknown") return null;
  return member.status === "member" ? (
    <>
      <p className="mb-4 text-sm text-zinc-600">
        Saved to your account, {member.name.split(" ")[0]}. They follow you wherever you sign in.
      </p>
      {member.emailVerified ? null : <ConfirmEmail email={member.email} />}
    </>
  ) : (
    <p className="mb-4 rounded-xl border border-dashed border-zinc-300 px-4 py-3 text-sm text-zinc-600">
      These are kept in this browser only.{" "}
      <Link href="/signin?next=/favorites" className="font-semibold text-rose-700 underline">
        Sign in
      </Link>{" "}
      to keep them on every device.
    </p>
  );
}

function NewCategory({ full }: { full: boolean }) {
  const [name, setName] = useState("");
  if (full) {
    return <p className="mb-6 text-sm text-zinc-500">You have {MAX_CATEGORIES} categories, the most allowed.</p>;
  }
  return (
    <form
      className="mb-6 flex flex-wrap gap-2"
      onSubmit={(event) => {
        event.preventDefault();
        if (createCategory(name)) setName("");
      }}
    >
      <label htmlFor="new-category" className="sr-only">
        New category name
      </label>
      <input
        id="new-category"
        value={name}
        onChange={(event) => setName(event.target.value)}
        maxLength={MAX_CATEGORY_NAME}
        placeholder="New category, e.g. Sunday setlist"
        className={inputClass}
      />
      <button
        type="submit"
        disabled={!name.trim()}
        className="h-10 shrink-0 rounded-lg bg-accent px-4 text-sm font-semibold text-onaccent disabled:opacity-50"
      >
        Add category
      </button>
    </form>
  );
}

function SongRow({
  song,
  list,
  categories,
}: {
  song: Favorite;
  list: string;
  categories: FavoriteCategory[];
}) {
  return (
    <li className="flex flex-wrap items-center gap-x-3 gap-y-1 px-4 py-2.5">
      <Link href={`/songs/${song.id}?list=${list}`} className="group min-w-0 flex-1 basis-48">
        <span className="block truncate font-lyric font-medium group-hover:text-rose-700">{song.title}</span>
        <span className="block truncate font-lyric text-sm text-zinc-600">
          {song.artist ?? "Unknown artist"}
        </span>
      </Link>
      {categories.length > 0 ? (
        <select
          aria-label={`Category for ${song.title}`}
          value={list === UNFILED ? "" : list}
          onChange={(event) => moveFavorite(song.id, event.target.value || null)}
          className="h-9 min-w-0 max-w-[11rem] flex-1 rounded-md border border-zinc-300 bg-white px-2 text-sm text-zinc-700"
        >
          <option value="">No category</option>
          {categories.map((category) => (
            <option key={category.id} value={category.id}>
              {category.name}
            </option>
          ))}
        </select>
      ) : null}
      <button type="button" onClick={() => toggleFavorite(song)} className={smallButton}>
        Remove<span className="sr-only"> {song.title}</span>
      </button>
    </li>
  );
}

function CategoryHeading({ category, count, first }: { category: FavoriteCategory; count: number; first?: Favorite }) {
  const [editing, setEditing] = useState(false);
  const [name, setName] = useState(category.name);

  if (editing) {
    return (
      <form
        className="flex flex-wrap items-center gap-2 px-4 py-3"
        onSubmit={(event) => {
          event.preventDefault();
          if (renameCategory(category.id, name)) setEditing(false);
        }}
      >
        <label htmlFor={`rename-${category.id}`} className="sr-only">
          Category name
        </label>
        <input
          id={`rename-${category.id}`}
          autoFocus
          value={name}
          onChange={(event) => setName(event.target.value)}
          maxLength={MAX_CATEGORY_NAME}
          className={inputClass}
        />
        <button type="submit" disabled={!name.trim()} className={`${smallButton} font-semibold`}>
          Save
        </button>
        <button
          type="button"
          className={smallButton}
          onClick={() => {
            setName(category.name);
            setEditing(false);
          }}
        >
          Cancel
        </button>
      </form>
    );
  }

  return (
    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-4 py-3">
      <h2 className="min-w-0 flex-1 truncate font-semibold">
        {category.name} <span className="font-normal text-zinc-500">· {count}</span>
      </h2>
      {first ? (
        <Link
          href={`/songs/${first.id}?list=${category.id}`}
          className="flex h-9 items-center rounded-md bg-accent px-3.5 text-sm font-semibold text-onaccent"
        >
          Open
        </Link>
      ) : null}
      <button type="button" className={smallButton} onClick={() => setEditing(true)}>
        Rename<span className="sr-only"> {category.name}</span>
      </button>
      <button
        type="button"
        className={smallButton}
        onClick={() => {
          const note = count > 0 ? " Its songs stay in your favourites." : "";
          if (window.confirm(`Delete the category "${category.name}"?${note}`)) deleteCategory(category.id);
        }}
      >
        Delete<span className="sr-only"> {category.name}</span>
      </button>
    </div>
  );
}

const cardClass = "mb-5 overflow-hidden rounded-2xl border border-zinc-200 bg-white";

export function FavoritesList() {
  const favorites = useFavorites();
  const categories = useFavoriteCategories();
  const groups = groupFavorites(favorites, categories);
  const unfiled = groups[groups.length - 1].songs;

  return (
    <>
      <Where />
      <NewCategory full={categories.length >= MAX_CATEGORIES} />

      {favorites.length === 0 ? (
        <p className="mb-5 rounded-2xl border border-dashed border-zinc-300 bg-white px-4 py-12 text-center text-sm text-zinc-500">
          Nothing saved yet. Open a song and press Save to keep it here.{" "}
          <Link href="/top" className="font-medium text-rose-700 underline">
            See what others are playing
          </Link>
          .
        </p>
      ) : null}

      {groups.slice(0, -1).map(({ category, songs }) =>
        category ? (
          <section key={category.id} className={cardClass}>
            <CategoryHeading category={category} count={songs.length} first={songs[0]} />
            {songs.length > 0 ? (
              <ul className="divide-y divide-zinc-100 border-t border-zinc-100">
                {songs.map((song) => (
                  <SongRow key={song.id} song={song} list={category.id} categories={categories} />
                ))}
              </ul>
            ) : (
              <p className="border-t border-zinc-100 px-4 py-4 text-sm text-zinc-500">
                No songs here yet. Pick this category beside a saved song to file it here.
              </p>
            )}
          </section>
        ) : null,
      )}

      {unfiled.length > 0 ? (
        <section className={cardClass}>
          {categories.length > 0 ? (
            <div className="flex items-center gap-2 px-4 py-3">
              <h2 className="min-w-0 flex-1 font-semibold">
                Not in a category <span className="font-normal text-zinc-500">· {unfiled.length}</span>
              </h2>
              <Link
                href={`/songs/${unfiled[0].id}?list=${UNFILED}`}
                className="flex h-9 items-center rounded-md bg-accent px-3.5 text-sm font-semibold text-onaccent"
              >
                Open
              </Link>
            </div>
          ) : null}
          <ul className={`divide-y divide-zinc-100 ${categories.length > 0 ? "border-t border-zinc-100" : ""}`}>
            {unfiled.map((song) => (
              <SongRow key={song.id} song={song} list={UNFILED} categories={categories} />
            ))}
          </ul>
        </section>
      ) : null}
    </>
  );
}
