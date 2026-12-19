/** Plain reading pages: about, privacy, copyright. */
export function Prose({ children }: { children: React.ReactNode }) {
  return (
    <div className="space-y-4 rounded-3xl border border-zinc-200 bg-white p-6 text-[15px] leading-7 text-zinc-700 sm:p-8 [&_a]:font-medium [&_a]:text-rose-700 [&_a]:underline [&_h2]:mt-8 [&_h2]:text-lg [&_h2]:font-semibold [&_h2]:text-zinc-900 [&_h2:first-child]:mt-0 [&_li]:ml-5 [&_li]:list-disc [&_ul]:space-y-1.5">
      {children}
    </div>
  );
}
