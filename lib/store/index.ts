import "server-only";
import type { Lead, Site } from "../types";
import type { StorageAdapter } from "./adapter";
import { ContentAdapter, readContentLeads, readContentSites } from "./content";
import { normalizeSite } from "../playbooks";
import { FileAdapter } from "./file";
import { UpstashAdapter, upstashEnv } from "./upstash";

let cached: StorageAdapter | null = null;

export function getAdapter(): StorageAdapter {
  if (cached) return cached;
  const forced = (process.env.STORAGE_ADAPTER || "").toLowerCase();
  const up = upstashEnv();
  if (forced === "content") cached = new ContentAdapter();
  else if (forced === "file") cached = new FileAdapter();
  else if (forced === "upstash" || up) {
    if (!up) throw new Error("STORAGE_ADAPTER=upstash but UPSTASH_REDIS_REST_URL/TOKEN are not set.");
    cached = new UpstashAdapter(up.url, up.token);
  } else cached = new FileAdapter();
  return cached;
}

export function storageInfo() {
  const a = getAdapter();
  return { name: a.name, ephemeral: a.ephemeral, readOnly: a.readOnly };
}

/* ---------- Leads ---------- */
/* Leads: database first, then seed leads committed in /content/leads (DB copy wins once edited). */
export async function listLeads(): Promise<Lead[]> {
  const [db, seed] = await Promise.all([getAdapter().listLeads(), readContentLeads()]);
  const map = new Map<string, Lead>();
  for (const l of seed) map.set(l.id, l);
  for (const l of db) map.set(l.id, l);
  return [...map.values()].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
}
export async function getLead(id: string): Promise<Lead | null> {
  return (await getAdapter().getLead(id)) || (await readContentLeads()).find((l) => l.id === id) || null;
}
export const putLead = (l: Lead) => getAdapter().putLead(l);
export const deleteLead = (id: string) => getAdapter().deleteLead(id);

/* ---------- Sites: database first, then committed /content/sites as fallback ---------- */
export async function listSites(): Promise<(Site & { fromContent?: boolean })[]> {
  const [db, content] = await Promise.all([getAdapter().listSites(), readContentSites()]);
  const map = new Map<string, Site & { fromContent?: boolean }>();
  for (const s of content) map.set(s.slug, { ...s, fromContent: true });
  for (const s of db) map.set(s.slug, normalizeSite(s));
  return [...map.values()].sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}
export async function getSite(slug: string): Promise<Site | null> {
  const s = await getAdapter().getSite(slug);
  if (s) return normalizeSite(s);
  return (await readContentSites()).find((c) => c.slug === slug) || null;
}
export const putSite = (s: Site) => getAdapter().putSite(s);
export const deleteSite = (slug: string) => getAdapter().deleteSite(slug);

export async function uniqueSlug(base: string): Promise<string> {
  let slug = base, n = 2;
  while (await getSite(slug)) slug = `${base}-${n++}`;
  return slug;
}
