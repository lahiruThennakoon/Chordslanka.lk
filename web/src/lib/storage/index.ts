import { getDb } from "@/db";
import { createPostgresBlobStore } from "./postgres-blob-store";

export function getBlobStore() {
  return createPostgresBlobStore(getDb());
}