import { SectionShell } from "@/components/layout/SectionShell";

export default function ProfilePage() {
  return (
    <SectionShell
      eyebrow="Аккаунт"
      title="Личный кабинет"
      description="Настройки профиля, адаптивной сложности, распознавания речи, темы оформления и привязка Telegram-бота."
      stepLabel="Шаг 4 (UI) и Шаг 5 (БД и Auth)"
      highlights={["Адаптивная сложность", "Привязка Telegram", "Светлая/тёмная тема", "Статус AI"]}
    />
  );
}
