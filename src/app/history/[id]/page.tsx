import { SectionShell } from "@/components/layout/SectionShell";

export default async function HistoryDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return (
    <SectionShell
      eyebrow={`Сессия · ${id}`}
      title="Детальный разбор тренировки"
      description="Пошаговый транскрипт, критерии оценки 0–100, проверка соблюдения методики и улучшенные варианты ответов."
      stepLabel="Шаг 4 (История, профиль, Resume Gap, интеграции)"
      highlights={["Пошаговый разбор", "Улучшенные ответы", "Экспорт Markdown / JSON"]}
    />
  );
}
