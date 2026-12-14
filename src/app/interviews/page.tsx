import { Suspense } from "react";
import { InterviewSetupView } from "@/components/interviews/InterviewSetupView";

export default function InterviewsPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />}>
      <InterviewSetupView />
    </Suspense>
  );
}
