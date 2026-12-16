import { promises as fs } from "fs";
import path from "path";
import type { Lead, Site } from "../types";
import type { StorageAdapter } from "./adapter";
import { normalizeSite } from "../playbooks";

/** Published sites committed to the repo as JSON in /content/sites/<slug>.json. Read-only at runtime. */
export const CONTENT_DIR = path.join(process.cwd(), "content", "sites");
export const LEADS_DIR = path.join(process.cwd(), "content", "leads");

async function readDir<T>(dir: string): Promise<T[]> {
  try {
    const files = (await fs.readdir(dir)).filter((f) => f.endsWith(".json"));
    const out = await Promise.all(files.map(async (f) => {
      try { return JSON.parse(await fs.readFile(path.join(dir, f), "utf8")) as T; } catch { return null; }
    }));
    return out.filter(Boolean) as T[];
  } catch {
    return [];
  }
}

/** Seed leads committed to the repo (content/leads/*.json). */
export async function readContentLeads(): Promise<Lead[]> {
  return (await readDir<Lead>(LEADS_DIR)).filter((l) => !!l.id);
}

export async function readContentSites(): Promise<Site[]> {
  return (await readDir<Site>(CONTENT_DIR)).filter((s) => !!s.slug).map((s) => normalizeSite(s));
}

export class ContentAdapter implements StorageAdapter {
  readonly name = "content" as const;
  readonly ephemeral = true;
  readonly readOnly = true;
  async listLeads() { return readContentLeads(); }
  async getLead(id: string) { return (await readContentLeads()).find((l) => l.id === id) || null; }
  async putLead(): Promise<void> { throw new Error("Read-only storage: set up Upstash (see README) to save leads on Vercel."); }
  async deleteLead(): Promise<void> { throw new Error("Read-only storage."); }
  async listSites() { return readContentSites(); }
  async getSite(slug: string) { return (await readContentSites()).find((s) => s.slug === slug) || null; }
  async putSite(): Promise<void> { throw new Error("Read-only storage: download the site JSON and commit it to /content/sites, or set up Upstash."); }
  async deleteSite(): Promise<void> { throw new Error("Read-only storage."); }
}
