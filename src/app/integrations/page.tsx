import { SectionShell } from "@/components/layout/SectionShell";

export default function IntegrationsPage() {
  return (
    <SectionShell
      eyebrow="Экосистема"
      title="Telegram-бот и Resume Gap API"
      description="Встроенный Telegram-бот с полностью кнопочным управлением и открытое API интеграции с внешним конструктором резюме."
      stepLabel="Шаг 4 (UI) и Шаг 9 (живой бот и API)"
      highlights={["Inline-кнопки Telegram", "POST /api/integrations/resume-gap", "Короткие ссылки /gap/[code]"]}
    />
  );
}
