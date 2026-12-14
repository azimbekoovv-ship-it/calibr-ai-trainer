import { SectionShell } from "@/components/layout/SectionShell";

export default function KnowledgePage() {
  return (
    <SectionShell
      eyebrow="Справочник"
      title="База знаний и методики"
      description="Теория, разбор каждого этапа всех 12 методик продаж и маркетинга, гайды по собеседованиям и реальные примеры «Плохо → Хорошо»."
      stepLabel="Шаг 3 (База знаний, сценарии, ошибки, план)"
      highlights={["12 методик продаж", "Гайды по интервью", "Примеры До → После", "Старт практики"]}
    />
  );
}
