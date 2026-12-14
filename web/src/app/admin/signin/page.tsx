import { auth } from "@/auth";
import { getAdminAuthEnvStatus } from "@/lib/auth-env-status";
import { redirect } from "next/navigation";
import { SignInForm } from "./sign-in-form";

type PageProps = {
  searchParams: Promise<{ check?: string; callbackUrl?: string }>;
};

export default async function AdminSignInPage({ searchParams }: PageProps) {
  let session = null;
  try {
    session = await auth();
  } catch (error) {
    console.error("[admin/signin] session lookup failed:", error);
  }
  if (session?.user) {
    redirect("/admin/queue");
  }

  const params = await searchParams;
  const checkEmail = params.check === "email";
  const envStatus = getAdminAuthEnvStatus();

  return (
    <div className="mx-auto max-w-sm space-y-6">
      <div className="space-y-1 text-center">
        <h1 className="text-xl font-semibold">Admin sign in</h1>
        <p className="text-sm text-zinc-600">Magic link for chordslanka.lk staff</p>
      </div>
      {checkEmail ? (
        <p className="rounded-md border border-zinc-200 bg-white p-4 text-sm text-zinc-700">
          {envStatus.isProduction ? (
            <>
              Check your inbox (and spam) for the magic link from Resend. The
              link expires in 15 minutes.
            </>
          ) : (
            <>
              If you use Resend, check your inbox. Otherwise copy the magic link
              from the terminal where <code className="text-xs">npm run dev</code>{" "}
              is running (look for{" "}
              <code className="text-xs">[auth] Magic link</code>). The link expires
              in 15 minutes.
            </>
          )}
        </p>
      ) : (
        <SignInForm
          callbackUrl={params.callbackUrl ?? "/admin/queue"}
          // The admin's address is shown only on a developer's machine, never on the live site.
          configuredAdminEmail={
            envStatus.isProduction ? undefined : process.env.ADMIN_SEED_EMAIL?.toLowerCase()
          }
          envStatus={envStatus}
        />
      )}
    </div>
  );
}