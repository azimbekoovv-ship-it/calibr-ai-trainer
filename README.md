# CALIBR — AI-тренажёр профессиональных навыков

Полноценное веб-приложение, встроенный Telegram-бот и открытое API интеграции с внешним конструктором резюме для системной отработки навыков в двух направлениях: **Продажи и маркетинг** и **Подготовка к собеседованиям**.

## Основные возможности

### 1. Тренажёр продаж и маркетинга
- **12 методик:** `PAS`, `AIDA`, `BAB`, `4P`, `4U`, `FAB`, `ACCA`, `PASTOR`, `QUEST`, `SLAP`, `STAR`, `HSO`.
- **4 формата:** симуляция общения с клиентом, отработка возражений, составление продающих текстов, презентация товаров и услуг.
- **4 характера клиента:** скептичный, агрессивный, сомневающийся, заинтересованный.
- **Проверка соблюдения методики:** поэтапный разбор (`done` / `partial` / `missed`) + эталонный улучшенный вариант ответа.
- **Собственные сценарии:** описание продукта, услуги, целевой аудитории и болей с сохранением в PostgreSQL.

### 2. Подготовка к собеседованиям
- **5 форматов:** свободный ответ, тестирование с вариантами (разбор правильного ответа и ловушек), многоходовая симуляция с уточняющими вопросами, решение практических кейсов, поиск и исправление ошибок в коде/решении.
- **Интервью по конкретной вакансии:** вставьте текст вакансии — AI извлечёт должность, грейд, Must-Have навыки и сформирует индивидуальную программу собеседования.

### 3. Общий функционал платформы
- **Контекстный AI-движок с fallback:** Google Gemini (`@google/genai`, `gemini-4-hydrogen` / `gemini-3.5-flash-lite`) + автоматический резерв на Groq (`llama-3.3-70b-versatile`). Все ключи хранятся строго на сервере.
- **Текстовые и голосовые ответы:** браузерный Web Speech API (RU/EN) + автоматический серверный fallback на Groq Whisper (`whisper-large-v3-turbo`) / Gemini Audio (`POST /api/speech/transcribe`).
- **Объективная оценка 0–100:** разбивка по 4 взвешенным критериям, сильные/слабые стороны, персональные рекомендации и эталонный ответ.
- **Адаптивная сложность:** автоматическая калибровка уровня (`junior` → `middle` → `senior` → `expert`) по скользящему среднему оценок.
- **Работа над ошибками (`/mistakes`):** ответы `< 70/100` попадают в очередь интервального повторения и закрываются при повторном прохождении на `≥ 80/100`.
- **Персональный AI-план обучения (`/plan`):** генерация дорожной карты на 7/14/30 дней по истории и слабым темам с запуском шагов в 1 клик.
- **Режим экзамена:** серверный контроль дедлайна (`examExpiresAt`), блокировка подсказок и промежуточных оценок на уровне API и UI, автозавершение по истечении времени.
- **Дашборд аналитики и история (`/`, `/history`):** графики прогресса, радар компетенций, матрица 12 методик, серия дней (streak) и экспорт отчёта (Markdown / JSON / печать).
- **База знаний (`/knowledge`):** справочник всех 12 методик и гайды по интервью с примерами «Плохо → Хорошо».
- **Личный кабинет и темы:** гостевой режим с сохранением в БД, регистрация/вход (`crypto.scrypt` + `HttpOnly` JWT), светлая и тёмная темы без мерцания.

### 4. Telegram-бот и открытое Resume Gap API
- **Telegram-бот (`grammy` + PostgreSQL state):** управление полностью через inline-кнопки без текстовых команд (направление, 12 методик, 5 форматов, своя тема, ошибки, подсказка, следующий вопрос, смена навыка, завершение с итогами), поддержка голосовых сообщений и привязка к веб-профилю.
- **Открытое Resume Gap API:** принимает данные от внешнего конструктора резюме и возвращает короткие персональные ссылки на веб-тренажёр (`/gap/<code>`) и Telegram-бота (`t.me/<bot>?start=gap_<code>`).

---

## Технологический стек (Free Tier + Vercel-ready)

- **Фреймворк:** Next.js 16 (App Router, React 19, TypeScript, Tailwind CSS v4, Node.js runtime / Fluid Compute)
- **Облачная БД:** Neon Postgres (или локальный PostgreSQL) + Drizzle ORM
- **AI и речь:** Google Gemini API (`@google/genai`), Groq API (`llama-3.3-70b-versatile` + `whisper-large-v3-turbo`), Web Speech API
- **Telegram:** `grammy` (Vercel Webhook `POST /api/telegram/webhook` + локальный long-polling `npm run bot:dev`)
- **Графики и UI:** Recharts, Framer Motion, Lucide React, Zod, Jose

---

## Быстрый локальный запуск

### 1. Установка зависимостей
```bash
npm install
```

### 2. Настройка переменных окружения
Скопируйте `.env.example` в `.env.local` и заполните бесплатные ключи:
```bash
cp .env.example .env.local
```

Где бесплатно получить ключи:
1. **`DATABASE_URL`** — создайте бесплатную облачную БД на [neon.tech](https://neon.tech) (или подключите через Vercel Marketplace: `vercel integration add neon`), либо используйте локальный PostgreSQL.
2. **`AUTH_SECRET`** — любая случайная строка длиной 32+ символа.
3. **`GEMINI_API_KEY`** — бесплатный ключ в [Google AI Studio](https://aistudio.google.com/apikey) и/или **`GROQ_API_KEY`** в [console.groq.com](https://console.groq.com/keys) (рекомендуются оба для автоматического fallback и Whisper STT).
4. **`TELEGRAM_BOT_TOKEN` и `TELEGRAM_BOT_USERNAME`** — создайте бота через `@BotFather` в Telegram.
5. **`TELEGRAM_WEBHOOK_SECRET`** — случайная строка для защиты webhook-эндпоинта на Vercel.

### 3. Применение схемы базы данных
```bash
npm run db:push
```

### 4. Запуск веб-приложения и Telegram-бота локально
```bash
# Терминал 1 — веб-приложение (http://localhost:3000)
npm run dev

# Терминал 2 — встроенный Telegram-бот в режиме long-polling (туннели не нужны)
npm run bot:dev
```

---

## Деплой на Vercel (без доработок)

1. Импортируйте репозиторий в **Vercel** (или выполните `vercel`).
2. Подключите Neon Postgres через Vercel Marketplace или задайте `DATABASE_URL` в **Environment Variables**.
3. Добавьте переменные окружения в Vercel:
   - `DATABASE_URL`
   - `AUTH_SECRET`
   - `NEXT_PUBLIC_APP_URL` (ваш домен, например `https://calibr-ai-trainer.vercel.app`)
   - `GEMINI_API_KEY` и/или `GROQ_API_KEY`
   - `TELEGRAM_BOT_TOKEN`, `TELEGRAM_BOT_USERNAME`, `TELEGRAM_WEBHOOK_SECRET`
   - `RESUME_API_KEY` *(опционально; оставьте пустым для полностью открытого Resume Gap API)*
4. Примените схему к облачной БД:
   ```bash
   npm run db:push
   ```
5. Зарегистрируйте Telegram webhook на ваш Vercel-домен одной командой:
   ```bash
   npm run bot:set-webhook
   ```
   Эндпоинт `POST /api/telegram/webhook` сразу начнёт обрабатывать обновления в serverless-режиме.

---

## Открытое API интеграции с конструктором резюме

### `POST /api/integrations/resume-gap`
Поддерживает CORS (`*`), валидацию Zod и rate-limit (30 запросов/мин на IP). Если задан `RESUME_API_KEY`, передавайте заголовок `X-API-Key`.

**Запрос:**
```json
{
  "position": "Senior Frontend Engineer",
  "matchPercent": 64,
  "missingSkills": [
    "Next.js App Router caching",
    "Core Web Vitals (LCP/INP)",
    "Web Security (CSP/XSS)"
  ],
  "vacancyDescription": "Полный текст описания вакансии...",
  "candidateName": "Алексей"
}
```

**Ответ (`201 Created`):**
```json
{
  "code": "k7x9m2p4",
  "position": "Senior Frontend Engineer",
  "matchPercent": 64,
  "missingSkills": [
    "Next.js App Router caching",
    "Core Web Vitals (LCP/INP)",
    "Web Security (CSP/XSS)"
  ],
  "webUrl": "https://your-app.vercel.app/gap/k7x9m2p4",
  "telegramUrl": "https://t.me/your_bot?start=gap_k7x9m2p4",
  "expiresAt": "2027-01-15T15:00:00.000Z"
}
```

### `GET /api/integrations/resume-gap/:code`
Возвращает сохранённые данные по короткому коду и увеличивает счётчик переходов.

### `GET /api/health` и `GET /api/ai/status`
Служебные эндпоинты диагностики состояния БД, AI-провайдеров и Telegram-бота (без раскрытия секретов).
