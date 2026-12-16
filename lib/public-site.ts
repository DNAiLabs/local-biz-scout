import "server-only";
import { notFound } from "next/navigation";
import { getSite } from "./store";
import { isAdmin } from "./server-auth";
import type { VariantId } from "./types";
import { toPublic } from "./util";
import { effectiveVariant } from "./playbooks";
import type { SiteCtx } from "@/components/site/Sections";

export type SP = Promise<Record<string, string | string[] | undefined>>;

export async function loadSiteCtx(slug: string, sp: SP): Promise<{ ctx: SiteCtx; draft: boolean }> {
  const site = await getSite(slug);
  if (!site) notFound();
  const admin = await isAdmin();
  if (!site.published && !admin) notFound();
  const params = await sp;
  const raw = typeof params.v === "string" ? params.v : "";
  const vid = (["a", "b", "c"].includes(raw) ? raw : site.defaultVariant) as VariantId;
  const v = effectiveVariant(site, site.variants.find((x) => x.id === vid) || site.variants[0]);
  const q = raw && vid !== site.defaultVariant ? `?v=${vid}` : raw ? `?v=${vid}` : "";
  return { ctx: { site: toPublic(site), v, base: `/p/${site.slug}`, q }, draft: !site.published };
}
