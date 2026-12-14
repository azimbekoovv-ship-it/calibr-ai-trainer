import { HistoryDetailView } from "@/components/history/HistoryDetailView";

export default async function HistoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <HistoryDetailView sessionId={id} />;
}
