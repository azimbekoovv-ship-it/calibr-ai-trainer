import { SectionShell } from "@/components/layout/SectionShell";

export default function HistoryPage() {
  return (
    <SectionShell
      eyebrow="Архив"
      title="История тренировок"
      description="Все завершённые сессии с фильтрами по направлению, методике, формату, режиму экзамена и детальным разбором каждого ответа."
      stepLabel="Шаг 4 (История, профиль, Resume Gap, интеграции)"
      highlights={["Фильтры и поиск", "Полный транскрипт", "Экспорт отчёта"]}
    />
  );
}
