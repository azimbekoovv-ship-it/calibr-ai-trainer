import Link from "next/link";
import { ArrowLeft, Layers } from "lucide-react";
import { PageHeader } from "@/components/layout/PageHeader";
import { EmptyState } from "@/components/ui/EmptyState";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";

export function SectionShell({
  eyebrow,
  title,
  description,
  stepLabel,
  highlights,
}: {
  eyebrow: string;
  title: string;
  description: string;
  stepLabel: string;
  highlights: string[];
}) {
  return (
    <div className="space-y-6">
      <PageHeader
        eyebrow={eyebrow}
        title={title}
        description={description}
        actions={
          <Link href="/">
            <Button variant="secondary" size="sm">
              <ArrowLeft className="h-3.5 w-3.5" />
              На дашборд
            </Button>
          </Link>
        }
      />

      <EmptyState
        icon={Layers}
        title={`Экран готовится в рамках: ${stepLabel}`}
        description="Маршрут и навигация уже подключены в каркасе CALIBR. Полный интерактивный интерфейс этого раздела будет собран на ближайшем визуальном шаге."
        action={
          <div className="flex flex-wrap justify-center gap-1.5 max-w-lg">
            {highlights.map((item) => (
              <Badge key={item} tone="neutral">
                {item}
              </Badge>
            ))}
          </div>
        }
      />
    </div>
  );
}
