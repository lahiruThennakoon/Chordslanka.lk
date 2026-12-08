import { eq } from "drizzle-orm";
import type { Db } from "@/db";
import { blobObjects } from "@/db/schema";
import type { BlobMeta, BlobStore } from "./blob-store";

export function createPostgresBlobStore(db: Db): BlobStore {
  return {
    async put(key, data, meta) {
      await db
        .insert(blobObjects)
        .values({
          key,
          dataBase64: data.toString("base64"),
          contentType: meta.contentType,
          sizeBytes: meta.sizeBytes,
        })
        .onConflictDoUpdate({
          target: blobObjects.key,
          set: {
            dataBase64: data.toString("base64"),
            contentType: meta.contentType,
            sizeBytes: meta.sizeBytes,
          },
        });
    },
    async get(key) {
      const rows = await db
        .select()
        .from(blobObjects)
        .where(eq(blobObjects.key, key))
        .limit(1);
      const row = rows[0];
      if (!row) return null;
      return Buffer.from(row.dataBase64, "base64");
    },
    async delete(key) {
      await db.delete(blobObjects).where(eq(blobObjects.key, key));
    },
  };
}