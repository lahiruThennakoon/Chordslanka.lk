import type { Metadata } from "next";
import Link from "next/link";
import { PasswordCard } from "@/components/site/password-card";
import { ResetPasswordForm } from "@/components/site/password-forms";

export const instant = false;

export const metadata: Metadata = {
  title: "Choose a new password",
  robots: { index: false },
  // The link in the address is a key; it is not passed on to any other site.
  referrer: "no-referrer",
};

type PageProps = { searchParams: Promise<{ token?: string }> };

export default async function Page({ searchParams }: PageProps) {
  const { token } = await searchParams;
  return (
    <PasswordCard title="Choose a new password" lead="Pick a password you do not use anywhere else.">
      {token ? (
        <ResetPasswordForm token={token} />
      ) : (
        <p className="text-sm text-zinc-700">
          This page opens from the link in the email.{" "}
          <Link href="/forgot-password" className="font-medium text-rose-700 underline">
            Ask for a link
          </Link>
          .
        </p>
      )}
    </PasswordCard>
  );
}
