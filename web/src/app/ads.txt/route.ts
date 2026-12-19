import { adsTxt } from "@/lib/ads";

export function GET() {
  const body = adsTxt();
  if (!body) return new Response("Not found\n", { status: 404 });
  return new Response(body, {
    headers: { "Content-Type": "text/plain; charset=utf-8", "Cache-Control": "public, max-age=3600" },
  });
}
