import type { MediaAdapter } from "./adapter";

/** First pass: no file storage. Photos are added by pasting an image URL. */
class UrlOnlyMedia implements MediaAdapter {
  readonly supportsUpload = false;
  async putImage(): Promise<string> {
    throw new Error("File uploads are not set up yet. Paste an image link instead (see README: Photo uploads).");
  }
}

export function getMedia(): MediaAdapter {
  // Future: if (process.env.BLOB_READ_WRITE_TOKEN) return new VercelBlobMedia();
  return new UrlOnlyMedia();
}
