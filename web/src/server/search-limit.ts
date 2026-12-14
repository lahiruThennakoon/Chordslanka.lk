import { headers } from "next/headers";
import { getDb } from "@/db";
import { clientIpFrom } from "@/lib/http/client-ip";
import { countAttempt } from "@/lib/rate-limit/attempts";

/** Far more searches than a person types in an hour; a script hammering the search is cut off. */
const SEARCHES_PER_HOUR = 300;

/**
 * Whether this visitor may search again. Every search reads the whole
 * catalogue, so one address cannot run them without end. If the count itself
 * cannot be taken the search goes ahead: a counter must not break searching.
 */
export async function searchAllowed(): Promise<boolean> {
  try {
    const address = clientIpFrom(await headers());
    return (await countAttempt(getDb(), `search:${address}`)) <= SEARCHES_PER_HOUR;
  } catch {
    return true;
  }
}
