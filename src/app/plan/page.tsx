import { SectionShell } from "@/components/layout/SectionShell";

export default function PlanPage() {
  return (
    <SectionShell
      eyebrow="AI-наставник"
      title="Персональный план обучения"
      description="Структурированная дорожная карта на 7, 14 или 30 дней, сформированная AI по вашим результатам, слабым темам и пробелам резюме."
      stepLabel="Шаг 3 (База знаний, сценарии, ошибки, план)"
      highlights={["Горизонт 7/14/30 дней", "Запуск шага в 1 клик", "Трекинг прогресса"]}
    />
  );
}
