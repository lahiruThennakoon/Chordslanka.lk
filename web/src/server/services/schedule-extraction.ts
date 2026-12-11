import { after } from "next/server";
import { getDb } from "@/db";
import { runExtractionForSubmission } from "./run-extraction-job";

/**
 * Extraction takes seconds per page, so run it once the response has gone out
 * rather than making the uploader wait for OCR or leaving the job sitting
 * until the next cron tick.
 */
export function scheduleExtraction(submissionId: string): void {
  after(async () => {
    try {
      await runExtractionForSubmission(getDb(), submissionId);
    } catch (error) {
      // The job row keeps the failure; the cron will retry it.
      console.error(`[extraction] submission ${submissionId} threw`, error);
    }
  });
}
