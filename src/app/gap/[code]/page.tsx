import { ResumeGapLandingView } from "@/components/integrations/ResumeGapLandingView";

export default async function ResumeGapPage({ params }: { params: Promise<{ code: string }> }) {
  const { code } = await params;
  return <ResumeGapLandingView code={code} />;
}
