import { Suspense } from "react";
import { KnowledgeListView } from "@/components/knowledge/KnowledgeListView";

export default function KnowledgePage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />}>
      <KnowledgeListView />
    </Suspense>
  );
}
