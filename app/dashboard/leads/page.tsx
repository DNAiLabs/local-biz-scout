import { listLeads } from "@/lib/store";
import LeadsTable from "./LeadsTable";
import { PageTitle, btnPrimary } from "@/components/dash/ui";

export const dynamic = "force-dynamic";

export default async function LeadsPage({ searchParams }: { searchParams: Promise<{ status?: string }> }) {
  const leads = await listLeads();
  const sp = await searchParams;
  return (
    <>
      <PageTitle title="Leads" sub="Everyone you might reach out to, and where each one stands."><a href="/dashboard/find" className={btnPrimary}>Find more</a></PageTitle>
      <LeadsTable initial={leads} initialStatus={sp.status || ""} />
    </>
  );
}
