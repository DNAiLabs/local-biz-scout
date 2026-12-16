import { promises as fs } from "fs";
import path from "path";
import type { Lead, Site } from "../types";
import type { StorageAdapter } from "./adapter";

interface DB { leads: Record<string, Lead>; sites: Record<string, Site> }

/**
 * Local JSON file database (data/db.json). Perfect for `npm run dev`.
 * On Vercel the project folder is read-only, so it falls back to /tmp, which is
 * wiped often: fine for a quick look, NOT for real use. Use Upstash there.
 */
export class FileAdapter implements StorageAdapter {
  readonly name = "file" as const;
  readonly readOnly = false;
  readonly ephemeral: boolean;
  private file: string;
  private lock: Promise<unknown> = Promise.resolve();

  constructor() {
    this.ephemeral = !!process.env.VERCEL;
    this.file = this.ephemeral ? "/tmp/local-biz-scout-db.json" : path.join(process.cwd(), "data", "db.json");
  }

  private async read(): Promise<DB> {
    try {
      const db = JSON.parse(await fs.readFile(this.file, "utf8")) as DB;
      return { leads: db.leads || {}, sites: db.sites || {} };
    } catch {
      return { leads: {}, sites: {} };
    }
  }
  private async write(db: DB) {
    await fs.mkdir(path.dirname(this.file), { recursive: true });
    const tmp = this.file + ".tmp";
    await fs.writeFile(tmp, JSON.stringify(db, null, 2));
    await fs.rename(tmp, this.file);
  }
  private mutate(fn: (db: DB) => void): Promise<void> {
    const run = this.lock.then(async () => {
      const db = await this.read();
      fn(db);
      await this.write(db);
    });
    this.lock = run.catch(() => undefined);
    return run;
  }

  async listLeads() { return Object.values((await this.read()).leads); }
  async getLead(id: string) { return (await this.read()).leads[id] || null; }
  putLead(lead: Lead) { return this.mutate((db) => { db.leads[lead.id] = lead; }); }
  deleteLead(id: string) { return this.mutate((db) => { delete db.leads[id]; }); }
  async listSites() { return Object.values((await this.read()).sites); }
  async getSite(slug: string) { return (await this.read()).sites[slug] || null; }
  putSite(site: Site) { return this.mutate((db) => { db.sites[site.slug] = site; }); }
  deleteSite(slug: string) { return this.mutate((db) => { delete db.sites[slug]; }); }
}
