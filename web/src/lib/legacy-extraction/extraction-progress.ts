import { AsyncLocalStorage } from "node:async_hooks";

/**
 * Where an extraction currently is. A run that times out on a host whose logs
 * are out of reach would otherwise say only that it was slow; this lets the
 * failure name the step it never got past.
 */
export class ExtractionProgress {
  private readonly startedAt = Date.now();
  private stage = "starting";
  private detail = "";
  private stageStartedAt = this.startedAt;
  private readonly finished: string[] = [];

  /** Close the current step and open the next one. */
  mark(stage: string): void {
    const now = Date.now();
    this.finished.push(`${this.stage} ${seconds(now - this.stageStartedAt)}`);
    this.stage = stage;
    this.detail = "";
    this.stageStartedAt = now;
  }

  /** Finer status within the current step, such as an OCR percentage. */
  note(detail: string): void {
    this.detail = detail;
  }

  elapsed(): string {
    return seconds(Date.now() - this.startedAt);
  }

  describe(): string {
    const current = this.detail ? `${this.stage}: ${this.detail}` : this.stage;
    const stuck = `stuck in "${current}" for ${seconds(Date.now() - this.stageStartedAt)}`;
    const before = this.finished.slice(-5).join(", ");
    return before ? `${stuck}; before that: ${before}` : stuck;
  }
}

function seconds(ms: number): string {
  return `${Math.round(ms / 100) / 10}s`;
}

const storage = new AsyncLocalStorage<ExtractionProgress>();

export function trackExtraction<T>(
  progress: ExtractionProgress,
  work: () => Promise<T>,
): Promise<T> {
  return storage.run(progress, work);
}

/** The run in flight, if the caller started one. */
export function currentProgress(): ExtractionProgress | undefined {
  return storage.getStore();
}

export function markStage(stage: string): void {
  storage.getStore()?.mark(stage);
}
