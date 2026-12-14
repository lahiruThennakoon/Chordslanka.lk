import { Resend } from "resend";
import { getAuthEmailFrom, getResendApiKey, isAuthDevelopment } from "@/lib/auth-mail";

/**
 * Send the link that lets a member choose a new password. On a developer's
 * machine the link is printed instead of mailed. Returns whether it went out;
 * the caller tells the visitor the same thing either way.
 */
export async function sendPasswordResetEmail(to: string, link: string): Promise<boolean> {
  if (isAuthDevelopment()) {
    console.info("[account] Password reset link (dev):", link);
    return true;
  }
  const apiKey = getResendApiKey();
  if (!apiKey) {
    console.error("[account] RESEND_API_KEY is not set; the password reset email was not sent.");
    return false;
  }
  try {
    const { error } = await new Resend(apiKey).emails.send({
      from: `Chordslanka <${getAuthEmailFrom()}>`,
      to,
      subject: "Choose a new Chordslanka password",
      text: [
        "Someone asked to reset the password for the Chordslanka account with this email address.",
        "",
        "To choose a new password, open this link within one hour:",
        link,
        "",
        "If that was not you, ignore this email. Your password has not changed.",
      ].join("\n"),
      html: `<p>Someone asked to reset the password for the Chordslanka account with this email address.</p>
<p><a href="${link}">Choose a new password</a></p>
<p>The link works once, for one hour. If that was not you, ignore this email. Your password has not changed.</p>`,
    });
    if (error) {
      console.error("[account] Password reset email was refused:", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[account] Password reset email failed:", error);
    return false;
  }
}

/** Send the link that confirms a new member's email address. Same rules as the reset email. */
export async function sendVerificationEmail(to: string, link: string): Promise<boolean> {
  if (isAuthDevelopment()) {
    console.info("[account] Email confirmation link (dev):", link);
    return true;
  }
  const apiKey = getResendApiKey();
  if (!apiKey) {
    console.error("[account] RESEND_API_KEY is not set; the confirmation email was not sent.");
    return false;
  }
  try {
    const { error } = await new Resend(apiKey).emails.send({
      from: `Chordslanka <${getAuthEmailFrom()}>`,
      to,
      subject: "Confirm your email for Chordslanka",
      text: [
        "Welcome to Chordslanka.",
        "",
        "To confirm this is your email address, open this link within 24 hours:",
        link,
        "",
        "If you did not create an account, ignore this email.",
      ].join("\n"),
      html: `<p>Welcome to Chordslanka.</p>
<p><a href="${link}">Confirm your email address</a></p>
<p>The link works once, for 24 hours. If you did not create an account, ignore this email.</p>`,
    });
    if (error) {
      console.error("[account] Confirmation email was refused:", error);
      return false;
    }
    return true;
  } catch (error) {
    console.error("[account] Confirmation email failed:", error);
    return false;
  }
}
