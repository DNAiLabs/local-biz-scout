import type { Lead, Site } from "../types";
import type { StorageAdapter } from "./adapter";

/**
 * Upstash Redis over its REST API (free tier, no card). Works with either env pair:
 * UPSTASH_REDIS_REST_URL / UPSTASH_REDIS_REST_TOKEN, or KV_REST_API_URL / KV_REST_API_TOKEN
 * (what Vercel's Marketplace integration injects). Uses plain fetch, no SDK.
 * Data layout: hash "lbs:leads" (id -> JSON), hash "lbs:sites" (slug -> JSON).
 */
export function upstashEnv() {
  const url = process.env.UPSTASH_REDIS_REST_URL || process.env.KV_REST_API_URL;
  const token = process.env.UPSTASH_REDIS_REST_TOKEN || process.env.KV_REST_API_TOKEN;
  return url && token ? { url: url.replace(/\/$/, ""), token } : null;
}

export class UpstashAdapter implements StorageAdapter {
  readonly name = "upstash" as const;
  readonly ephemeral = false;
  readonly readOnly = false;
  constructor(private url: string, private token: string) {}

  private async cmd<T = unknown>(...args: string[]): Promise<T> {
    const res = await fetch(this.url, {
      method: "POST",
      headers: { Authorization: `Bearer ${this.token}`, "Content-Type": "application/json" },
      body: JSON.stringify(args),
      cache: "no-store",
    });
    const json = (await res.json()) as { result?: T; error?: string };
    if (!res.ok || json.error) throw new Error(`Upstash error: ${json.error || res.status}`);
    return json.result as T;
  }
  private async all<T>(key: string): Promise<T[]> {
    const flat = (await this.cmd<string[]>("HGETALL", key)) || [];
    const out: T[] = [];
    for (let i = 1; i < flat.length; i += 2) {
      try { out.push(JSON.parse(flat[i]) as T); } catch { /* skip bad row */ }
    }
    return out;
  }
  private async one<T>(key: string, field: string): Promise<T | null> {
    const v = await this.cmd<string | null>("HGET", key, field);
    return v ? (JSON.parse(v) as T) : null;
  }

  listLeads() { return this.all<Lead>("lbs:leads"); }
  getLead(id: string) { return this.one<Lead>("lbs:leads", id); }
  async putLead(l: Lead) { await this.cmd("HSET", "lbs:leads", l.id, JSON.stringify(l)); }
  async deleteLead(id: string) { await this.cmd("HDEL", "lbs:leads", id); }
  listSites() { return this.all<Site>("lbs:sites"); }
  getSite(slug: string) { return this.one<Site>("lbs:sites", slug); }
  async putSite(s: Site) { await this.cmd("HSET", "lbs:sites", s.slug, JSON.stringify(s)); }
  async deleteSite(slug: string) { await this.cmd("HDEL", "lbs:sites", slug); }
}
