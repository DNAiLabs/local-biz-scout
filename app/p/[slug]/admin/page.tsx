import OwnerApp from "@/components/owner/OwnerApp";

export const metadata = { title: "Owner app", robots: { index: false } };

export default async function OwnerPage({ params }: { params: Promise<{ slug: string }> }) {
  return <OwnerApp slug={(await params).slug} />;
}
