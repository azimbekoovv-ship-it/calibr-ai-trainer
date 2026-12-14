import { SectionShell } from "@/components/layout/SectionShell";

export default function MistakesPage() {
  return (
    <SectionShell
      eyebrow="Интервальное повторение"
      title="Работа над ошибками и слабые темы"
      description="Темы и вопросы с оценкой ниже 70/100 автоматически попадают в очередь повторения до уверенного закрытия."
      stepLabel="Шаг 3 (База знаний, сценарии, ошибки, план)"
      highlights={["Автосбор слабых тем", "Сравнение Было → Стало", "Точечная пересдача"]}
    />
  );
}
