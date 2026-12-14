import { PageHeading } from "@/components/site/site-shell";

/** The frame the two password pages share. */
export function PasswordCard({ title, lead, children }: { title: string; lead: string; children: React.ReactNode }) {
  return (
    <div className="mx-auto max-w-md">
      <PageHeading eyebrow="Account" title={title} lead={lead} />
      <div className="rounded-3xl border border-zinc-200 bg-white p-6 sm:p-8">{children}</div>
    </div>
  );
}
