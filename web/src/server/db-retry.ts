/** Whether an error is the database being briefly unreachable, not a fault in the query. */
function isTransient(error: unknown): boolean {
  let current: unknown = error;
  for (let depth = 0; depth < 5 && current; depth++) {
    const message = current instanceof Error ? current.message : String(current);
    if (/fetch failed|Error connecting to database|ETIMEDOUT|ECONNRESET|socket hang up|timeout/i.test(message)) {
      return true;
    }
    current = current instanceof Error ? (current as { cause?: unknown }).cause : undefined;
  }
  return false;
}

/**
 * Run a database step again if the connection dropped. Only for steps that
 * are safe to repeat: reads, and writes that do nothing the second time.
 */
export async function withDbRetry<T>(run: () => Promise<T>, tries = 3): Promise<T> {
  for (let attempt = 1; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      if (attempt >= tries || !isTransient(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, 250 * attempt));
    }
  }
}
