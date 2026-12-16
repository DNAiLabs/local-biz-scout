import { notFound } from "next/navigation";
import { getSite } from "@/lib/store";
import SiteEditor from "./SiteEditor";

export const dynamic = "force-dynamic";

export default async function EditSitePage({ params }: { params: Promise<{ slug: string }> }) {
  const site = await getSite((await params).slug);
  if (!site) notFound();
  return <SiteEditor initial={site} />;
}
