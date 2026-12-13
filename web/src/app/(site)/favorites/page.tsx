import type { Metadata } from "next";
import { PageHeading } from "@/components/site/site-shell";
import { FavoritesList } from "./_components/favorites-list";

export const metadata: Metadata = { title: "Favourites", robots: { index: false } };

export default function FavoritesPage() {
  return (
    <>
      <PageHeading
        eyebrow="Yours"
        title="Favourites"
        lead="Songs you saved, kept in this browser. No account needed."
      />
      <FavoritesList />
    </>
  );
}
