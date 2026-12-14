import { SectionShell } from "@/components/layout/SectionShell";

export default function AuthPage() {
  return (
    <SectionShell
      eyebrow="Авторизация"
      title="Вход и сохранение прогресса"
      description="Создайте аккаунт или привяжите текущую гостевую сессию к email и паролю, чтобы синхронизировать прогресс между устройствами и Telegram."
      stepLabel="Шаг 4 (UI) и Шаг 5 (Auth + БД)"
      highlights={["Вход / Регистрация", "Гостевой режим с сохранением", "HttpOnly JWT"]}
    />
  );
}
