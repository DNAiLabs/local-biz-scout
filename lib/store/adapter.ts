import type { Lead, Site } from "../types";

/**
 * Every storage backend implements this. Swap backends with env vars only;
 * no app code changes. See README "Storage".
 */
export interface StorageAdapter {
  readonly name: "file" | "upstash" | "content";
  /** true when writes do not survive (e.g. file adapter on Vercel /tmp) or are impossible. */
  readonly ephemeral: boolean;
  readonly readOnly: boolean;

  listLeads(): Promise<Lead[]>;
  getLead(id: string): Promise<Lead | null>;
  putLead(lead: Lead): Promise<void>;
  deleteLead(id: string): Promise<void>;

  listSites(): Promise<Site[]>;
  getSite(slug: string): Promise<Site | null>;
  putSite(site: Site): Promise<void>;
  deleteSite(slug: string): Promise<void>;
}

/**
 * Image storage for owner/customer photo uploads. First pass is URL-only:
 * owners paste an image link (Google Photos share link, Instagram image URL,
 * Imgur, etc). To accept real file uploads, implement putImage() with a free
 * blob store (e.g. Vercel Blob on the Hobby plan, or Supabase Storage free tier)
 * and return its public URL. See README "Photo uploads".
 */
export interface MediaAdapter {
  readonly supportsUpload: boolean;
  putImage(file: { name: string; type: string; data: ArrayBuffer }): Promise<string>;
}
