import { pgEnum } from "drizzle-orm/pg-core";

export const songStatusEnum = pgEnum("song_status", [
  "draft",
  "pending",
  "published",
  "hidden",
  "removed",
]);

export const submissionStatusEnum = pgEnum("submission_status", [
  "pending",
  "approved",
  "rejected",
]);

export const sourceBadgeEnum = pgEnum("source_badge", ["legacy", "public"]);

export const songSourceEnum = pgEnum("song_source", ["legacy", "public"]);

export const personRoleEnum = pgEnum("person_role", [
  "artist",
  "melodist",
  "singer",
]);

export const extractionJobStatusEnum = pgEnum("extraction_job_status", [
  "queued",
  "processing",
  "succeeded",
  "failed",
]);