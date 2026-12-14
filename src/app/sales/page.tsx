import { SectionShell } from "@/components/layout/SectionShell";

export default function SalesPage() {
  return (
    <SectionShell
      eyebrow="Направление 1"
      title="Тренажёр продаж и маркетинга"
      description="Выбор методики (PAS, AIDA, BAB, 4P, 4U, FAB, ACCA, PASTOR, QUEST, SLAP, STAR, HSO), сферы бизнеса, характера клиента и формата тренировки."
      stepLabel="Шаг 2 (Визуальный интерфейс тренажёров)"
      highlights={[
        "12 методик продаж",
        "4 формата тренировок",
        "4 характера клиента",
        "Собственные сценарии",
        "Режим экзамена",
      ]}
    />
  );
}
