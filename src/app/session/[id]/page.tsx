import { Suspense } from "react";
import { SessionWorkspace } from "@/components/training/SessionWorkspace";

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />}>
      <SessionWorkspace sessionId={id} />
    </Suspense>
  );
}
