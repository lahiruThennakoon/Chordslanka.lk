import type { Metadata } from "next";
import { PasswordCard } from "@/components/site/password-card";
import { ForgotPasswordForm } from "@/components/site/password-forms";

export const metadata: Metadata = { title: "Forgot your password", robots: { index: false } };

export default function Page() {
  return (
    <PasswordCard title="Forgot your password?" lead="Enter the email you signed up with and we will send a link to choose a new one.">
      <ForgotPasswordForm />
    </PasswordCard>
  );
}
