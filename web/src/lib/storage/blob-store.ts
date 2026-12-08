export type BlobMeta = {
  contentType: string;
  sizeBytes: number;
};

export interface BlobStore {
  put(key: string, data: Buffer, meta: BlobMeta): Promise<void>;
  get(key: string): Promise<Buffer | null>;
  delete(key: string): Promise<void>;
}