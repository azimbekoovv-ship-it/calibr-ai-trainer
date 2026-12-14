import { SectionShell } from "@/components/layout/SectionShell";

export default function ScenariosPage() {
  return (
    <SectionShell
      eyebrow="Конструктор"
      title="Мои сценарии"
      description="Создание и хранение собственных тренировочных сценариев с описанием продукта, услуги, целевой аудитории или контекста собеседования."
      stepLabel="Шаг 3 (База знаний, сценарии, ошибки, план)"
      highlights={["Сценарии продаж", "Сценарии интервью", "ЦА и боли", "Характер клиента"]}
    />
  );
}
