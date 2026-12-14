import { Suspense } from "react";
import { SalesSetupView } from "@/components/sales/SalesSetupView";

export default function SalesPage() {
  return (
    <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-[var(--bg-subtle)]" />}>
      <SalesSetupView />
    </Suspense>
  );
}
