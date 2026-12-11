import { z } from "zod";

export const MAX_UPLOAD_BYTES = 1 * 1024 * 1024;

export const uploadFieldsSchema = z.object({
  title: z.string().trim().min(1, "Title is required").max(200),
  artist: z.string().trim().min(1, "Artist is required").max(200),
  contributorName: z
    .string()
    .trim()
    .min(1, "Contributor name is required")
    .max(200),
});

export type UploadFields = z.infer<typeof uploadFieldsSchema>;

/**
 * Bulk legacy imports read the title and artist off the filename, which often
 * yields no artist at all, so only the contributor is required here.
 */
export const legacyUploadFieldsSchema = z.object({
  title: z.string().trim().max(200),
  artist: z.string().trim().max(200),
  contributorName: z
    .string()
    .trim()
    .min(1, "Contributor name is required")
    .max(200),
});