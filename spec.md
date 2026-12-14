# Техническая спецификация — CALIBR

> **Стек:** Next.js 16 (App Router, React 19, TypeScript) · Tailwind CSS v4 · Neon Postgres + Drizzle ORM · Google Gemini (`@google/genai`) + Groq fallback · `grammy` (Telegram Webhook + Local Polling) · Vercel Fluid Compute (Node.js runtime)

---

## 1. Архитектура системы

Приложение построено как единый монорепозиторий Next.js (Full-Stack TypeScript), в котором веб-интерфейс, REST API, AI-оркестрация, Resume Gap API и webhook Telegram-бота работают в одном проекте с общей облачной PostgreSQL БД и общим доменным слоем.

```mermaid
flowchart LR
    Web["Web App (Next.js App Router)"] --> API["Next.js Route Handlers (Node.js / Fluid Compute)"]
    ResumeExt["Внешний конструктор резюме"] -->|"POST /api/integrations/resume-gap"| API
    TG["Telegram API"] -->|"POST /api/telegram/webhook (Vercel)\nили Long Polling (Local)"| BotCore["Telegram Bot Core (grammy)"]
    BotCore --> Domain["Shared Domain Services\n(Training, Scoring, Adaptive, Mistakes, Plan)"]
    API --> Domain
    Domain --> AIRouter["AI Router\n(Gemini 4 Hydrogen -> Groq Fallback)"]
    Domain --> Speech["Speech Service\n(Web Speech API + Groq Whisper / Gemini Audio)"]
    Domain --> DB["Drizzle ORM\n(Neon Postgres / Local Postgres)"]
```

### Ключевые архитектурные решения
1. **Единый Node.js runtime (Fluid Compute на Vercel):** никаких устаревших `runtime = 'edge'`. Это гарантирует доступ к полному Node.js API (`crypto.scrypt`, бинарная обработка аудио, стабильные DB-соединения, таймаут до 300с).
2. **Общий доменный слой (`src/lib/services/`):** и веб-API, и Telegram-бот вызывают одни и те же сервисы (`training-service`, `evaluation-service`, `adaptive-service`, `mistake-service`, `resume-gap-service`), поэтому логика скоринга, сохранения контекста и истории полностью идентична в обоих каналах.
3. **Stateless Serverless + БД-состояние:** все активные сессии (и веб, и Telegram) хранятся в PostgreSQL — никаких in-memory Map, теряющихся между вызовами serverless-функций на Vercel.
4. **Бесплатные инструменты и отказоустойчивость:**
   - **БД:** Neon Postgres (бесплатный тариф на Vercel Marketplace / neon.tech) через `@neondatabase/serverless` + автоматический fallback на `pg` для локального PostgreSQL.
   - **LLM:** Google Gemini API (бесплатный тариф в Google AI Studio, `@google/genai` >= 3.8.0, Interactions API `gemini-4-hydrogen` и `gemini-3.5-flash-lite`) + резервный Groq API (бесплатный тариф, `llama-3.3-70b-versatile`) с автоматическим переключением при `429`/5xx/таймауте.
   - **Голос:** бесплатный браузерный Web Speech API + бесплатный серверный fallback через Groq Whisper (`whisper-large-v3-turbo`) или Gemini Audio (`gemini-3.5-transcribe` / `gemini-4-hydrogen`) — работает и в браузерах без Web Speech API, и для голосовых заметок Telegram.
   - **Аутентификация:** собственная лёгкая auth-система (`crypto.scrypt` + подписанные `HttpOnly` JWT через `jose`) + мгновенный гостевой аккаунт в БД (без платных auth-провайдеров).

---

## 2. Структура проекта (`calibr/`)

```text
calibr/
├── prd.md
├── spec.md
├── tasks.md
├── vercel.ts                       # Типизированная конфигурация Vercel (@vercel/config)
├── drizzle.config.ts               # Конфигурация миграций Drizzle Kit
├── next.config.ts
├── package.json
├── .env.example
├── scripts/
│   ├── bot-dev.ts                  # Локальный запуск Telegram-бота (long-polling)
│   └── bot-set-webhook.ts          # Установка Telegram webhook для Vercel
└── src/
    ├── app/
    │   ├── layout.tsx              # Шрифты Manrope + JetBrains Mono, ThemeProvider, AppShell
    │   ├── globals.css             # Токены светлой и тёмной тем (Tailwind v4)
    │   ├── page.tsx                # Главный дашборд аналитики и быстрого старта
    │   ├── sales/page.tsx          # Настройка тренажёра продаж и маркетинга (12 методик)
    │   ├── interviews/page.tsx     # Настройка собеседований (5 форматов + по вакансии)
    │   ├── session/[id]/page.tsx   # Универсальный экран активной тренировки / экзамена
    │   ├── scenarios/page.tsx      # Конструктор и библиотека собственных сценариев
    │   ├── mistakes/page.tsx       # Работа над ошибками и повторение слабых тем
    │   ├── plan/page.tsx           # Персональный AI-план обучения
    │   ├── knowledge/
    │   │   ├── page.tsx            # База знаний (12 методик + гайды по интервью)
    │   │   └── [slug]/page.tsx     # Детальная статья методики/гайда + примеры
    │   ├── history/
    │   │   ├── page.tsx            # Архив и фильтры тренировок
    │   │   └── [id]/page.tsx       # Полный разбор завершённой сессии
    │   ├── gap/[code]/page.tsx     # Короткая персональная ссылка из конструктора резюме
    │   ├── integrations/page.tsx   # Telegram-бот + песочница и документация Resume Gap API
    │   ├── profile/page.tsx        # Личный кабинет, адаптивность, привязка Telegram
    │   ├── auth/page.tsx           # Вход / Регистрация / привязка гостевого профиля
    │   └── api/
    │       ├── health/route.ts
    │       ├── ai/status/route.ts
    │       ├── auth/{register,login,logout,me}/route.ts
    │       ├── profile/route.ts
    │       ├── speech/transcribe/route.ts
    │       ├── scenarios/route.ts
    │       ├── scenarios/[id]/route.ts
    │       ├── interviews/analyze-vacancy/route.ts
    │       ├── training/sessions/route.ts
    │       ├── training/sessions/[id]/route.ts
    │       ├── training/sessions/[id]/respond/route.ts
    │       ├── training/sessions/[id]/hint/route.ts
    │       ├── training/sessions/[id]/finish/route.ts
    │       ├── mistakes/route.ts
    │       ├── mistakes/[id]/route.ts
    │       ├── learning-plan/route.ts
    │       ├── analytics/dashboard/route.ts
    │       ├── integrations/resume-gap/route.ts
    │       ├── integrations/resume-gap/[code]/route.ts
    │       └── telegram/webhook/route.ts
    ├── components/
    │   ├── ui/                     # Примитивы дизайн-системы (Button, Card, Input, Tabs, ScoreRing...)
    │   ├── layout/                 # AppShell, Sidebar, Topbar, MobileNav, ThemeToggle
    │   ├── training/               # SessionWorkspace, MessageFeed, VoiceInput, EvaluationPanel, ExamTimer, QuizView, BugFixEditor
    │   ├── dashboard/              # ProgressChart, SkillsRadar, MethodologyBars, StreakCard
    │   ├── knowledge/              # MethodologyCard, BeforeAfterExample
    │   └── scenarios/              # ScenarioForm, ScenarioList
    ├── data/
    │   ├── methodologies.ts        # Полная спецификация 12 методик (PAS..HSO)
    │   ├── interview-domains.ts    # Направления, специализации и гайды
    │   └── knowledge-articles.ts   # Теоретические материалы по собеседованиям
    ├── db/
    │   ├── index.ts                # Ленивый getDb() (Neon HTTP / node-postgres)
    │   └── schema.ts               # Полная Drizzle-схема PostgreSQL
    └── lib/
        ├── auth/                   # scrypt, JWT (jose), getCurrentUser(), guest session
        ├── ai/
        │   ├── router.ts           # Gemini + Groq мульти-провайдер с fallback и Zod-валидацией
        │   ├── gemini.ts           # @google/genai (Interactions API)
        │   ├── groq.ts             # Groq OpenAI-compatible + Whisper STT
        │   ├── schemas.ts          # Zod-схемы генерации, диалога, скоринга, вакансии, плана
        │   └── prompts/            # Промпты продаж, интервью, оценки, плана, вакансии
        ├── services/               # Бизнес-логика (training, evaluation, adaptive, mistakes, plan, resume-gap)
        ├── telegram/               # grammy бот, inline-клавиатуры, обработчики callback_query/text/voice
        └── utils/                  # cn(), форматирование, валидация, rate-limiter
```

---

## 3. Схема базы данных (PostgreSQL + Drizzle ORM)

Все таблицы используют `uuid` (или короткие строковые коды для публичных ссылок), timestamps в UTC и индексы по `user_id` / `created_at`.

### 3.1. `users`
| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `uuid` PK | Уникальный ID пользователя |
| `email` | `text` UNIQUE NULL | Email (NULL для гостевого профиля) |
| `password_hash` | `text` NULL | `salt:hash` (`crypto.scrypt`) |
| `name` | `text` NOT NULL | Имя пользователя (по умолчанию «Гость») |
| `is_guest` | `boolean` DEFAULT true | Гостевой аккаунт до регистрации |
| `role_goal` | `text` NULL | Целевая роль / специализация |
| `adaptive_enabled` | `boolean` DEFAULT true | Включена ли адаптивная сложность |
| `adaptive_sales_level` | `text` DEFAULT `'middle'` | Текущий расчётный уровень в продажах |
| `adaptive_interview_level` | `text` DEFAULT `'middle'` | Текущий расчётный уровень в собеседованиях |
| `preferred_theme` | `text` DEFAULT `'system'` | `'light' \| 'dark' \| 'system'` |
| `telegram_chat_id` | `text` UNIQUE NULL | Привязанный Telegram chat ID |
| `telegram_username` | `text` NULL | Username в Telegram |
| `telegram_link_code` | `text` UNIQUE NULL | Одноразовый код привязки веб ↔ Telegram |
| `created_at`, `updated_at` | `timestamp` | Метаданные |

### 3.2. `custom_scenarios`
| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `uuid` PK | ID сценария |
| `user_id` | `uuid` FK → `users.id` | Владелец |
| `track` | `text` NOT NULL | `'sales' \| 'interview'` |
| `title` | `text` NOT NULL | Название сценария |
| `description` | `text` NOT NULL | Краткое описание |
| `config_json` | `jsonb` NOT NULL | Для продаж: `{ methodology, industry, product, service, targetAudience, painPoints, clientPersona, format }`. Для интервью: `{ domain, specialization, roleContext, techStack, format, vacancyText }` |
| `created_at`, `updated_at` | `timestamp` | Метаданные |

### 3.3. `resume_gap_links`
| Поле | Тип | Описание |
|------|-----|----------|
| `code` | `text` PK | Короткий код `nanoid(8)` |
| `position` | `text` NOT NULL | Целевая должность |
| `match_percent` | `integer` NOT NULL | Процент совпадения (0–100) |
| `missing_skills` | `jsonb` NOT NULL | `string[]` недостающих навыков |
| `vacancy_description` | `text` NOT NULL | Полное описание вакансии |
| `candidate_name` | `text` NULL | Опциональное имя кандидата |
| `resume_summary` | `text` NULL | Опциональное краткое резюме |
| `external_ref` | `text` NULL | Внешний ID из конструктора резюме |
| `ai_analysis_json` | `jsonb` NULL | Кэш извлечённых требований и стартовых вопросов |
| `clicks_count` | `integer` DEFAULT 0 | Счётчик открытий |
| `expires_at` | `timestamp` NOT NULL | Срок действия (+30 дней) |
| `created_at` | `timestamp` | Дата создания |

### 3.4. `training_sessions`
| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `uuid` PK | ID сессии |
| `user_id` | `uuid` FK → `users.id` | Пользователь |
| `channel` | `text` DEFAULT `'web'` | `'web' \| 'telegram'` |
| `track` | `text` NOT NULL | `'sales' \| 'interview'` |
| `format` | `text` NOT NULL | Формат тренировки (`client_sim`, `objections`, `copywriting`, `presentation`, `free_answer`, `quiz`, `interview_sim`, `case_study`, `bug_fix`) |
| `methodology` | `text` NULL | Код методики (для продаж: `PAS`..`HSO`) |
| `domain` | `text` NULL | Сфера бизнеса или направление интервью |
| `specialization` | `text` NULL | Специализация (для интервью) |
| `client_persona` | `text` NULL | `'skeptical' \| 'aggressive' \| 'hesitant' \| 'interested'` |
| `difficulty` | `text` NOT NULL | `'junior' \| 'middle' \| 'senior' \| 'expert'` |
| `is_adaptive` | `boolean` DEFAULT false | Была ли сложность выбрана адаптивно |
| `is_exam` | `boolean` DEFAULT false | Режим экзамена (таймер, без подсказок) |
| `exam_duration_sec` | `integer` NULL | Лимит времени экзамена в секундах |
| `exam_expires_at` | `timestamp` NULL | Серверный дедлайн экзамена |
| `scenario_id` | `uuid` FK NULL | Ссылка на пользовательский сценарий |
| `resume_gap_code` | `text` FK NULL | Ссылка на пакет из Resume Gap API |
| `vacancy_context_json` | `jsonb` NULL | Разобранная вакансия (если старт по вакансии/резюме) |
| `session_plan_json` | `jsonb` NOT NULL | Сгенерированный контекст задания, этапы/вопросы, текущий индекс шага |
| `status` | `text` DEFAULT `'active'` | `'active' \| 'completed' \| 'expired' \| 'abandoned'` |
| `current_turn` | `integer` DEFAULT 1 | Текущий шаг/вопрос |
| `total_turns` | `integer` DEFAULT 5 | Плановое число шагов |
| `overall_score` | `integer` NULL | Итоговый балл сессии (0–100) |
| `summary_json` | `jsonb` NULL | Итоговый отчёт: сильные/слабые стороны, рекомендации, вердикт |
| `started_at`, `completed_at` | `timestamp` | Временные метки |

### 3.5. `session_messages`
| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `uuid` PK | ID сообщения |
| `session_id` | `uuid` FK → `training_sessions.id` | Сессия |
| `turn_number` | `integer` NOT NULL | Номер шага |
| `role` | `text` NOT NULL | `'assistant' \| 'user' \| 'system'` |
| `input_mode` | `text` DEFAULT `'text'` | `'text' \| 'voice' \| 'quiz_choice'` |
| `content` | `text` NOT NULL | Текст вопроса / реплики / ответа |
| `payload_json` | `jsonb` NULL | Доп. данные (варианты теста, фрагмент с ошибками, подсказка) |
| `created_at` | `timestamp` | Время сообщения |

### 3.6. `evaluations`
| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `uuid` PK | ID оценки |
| `session_id` | `uuid` FK → `training_sessions.id` | Сессия |
| `message_id` | `uuid` FK → `session_messages.id` | Ответ пользователя |
| `turn_number` | `integer` NOT NULL | Номер шага |
| `score` | `integer` NOT NULL | Балл 0–100 |
| `criteria_json` | `jsonb` NOT NULL | Массив критериев `{ name, score, maxScore, comment }` |
| `methodology_check_json` | `jsonb` NULL | Для продаж: `{ step, status: 'done' \| 'partial' \| 'missed', comment }[]` |
| `strengths_json` | `jsonb` NOT NULL | `string[]` сильных сторон |
| `weaknesses_json` | `jsonb` NOT NULL | `string[]` слабых сторон |
| `recommendations_json` | `jsonb` NOT NULL | `string[]` рекомендаций |
| `improved_answer` | `text` NOT NULL | Эталонный улучшенный ответ |
| `ai_provider` | `text` NOT NULL | `'gemini' \| 'groq'` |
| `created_at` | `timestamp` | Время оценки |

### 3.7. `mistake_items`
| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `uuid` PK | ID записи ошибки |
| `user_id` | `uuid` FK → `users.id` | Пользователь |
| `source_session_id` | `uuid` FK NULL | Откуда пришла ошибка |
| `track` | `text` NOT NULL | `'sales' \| 'interview'` |
| `topic_key` | `text` NOT NULL | Ключ навыка/методики (напр. `PAS`, `sql-optimization`) |
| `topic_label` | `text` NOT NULL | Читаемое название темы |
| `prompt_snapshot` | `text` NOT NULL | Исходный вопрос/возражение |
| `user_answer_snapshot` | `text` NOT NULL | Неудачный ответ пользователя |
| `improved_answer` | `text` NOT NULL | Эталонный вариант |
| `last_score` | `integer` NOT NULL | Последний балл (< 70 при создании) |
| `best_score` | `integer` NOT NULL | Лучший балл при повторении |
| `attempts` | `integer` DEFAULT 1 | Число попыток |
| `status` | `text` DEFAULT `'open'` | `'open' \| 'in_progress' \| 'mastered'` (закрывается при ≥ 80) |
| `next_review_at` | `timestamp` NOT NULL | Рекомендуемая дата повторения |
| `created_at`, `updated_at` | `timestamp` | Метаданные |

### 3.8. `learning_plans`
| Поле | Тип | Описание |
|------|-----|----------|
| `id` | `uuid` PK | ID плана |
| `user_id` | `uuid` FK → `users.id` | Пользователь |
| `title` | `text` NOT NULL | Название плана |
| `goal` | `text` NOT NULL | Цель обучения |
| `horizon_days` | `integer` NOT NULL | `7 \| 14 \| 30` |
| `focus_track` | `text` NOT NULL | `'sales' \| 'interview' \| 'mixed'` |
| `items_json` | `jsonb` NOT NULL | Массив шагов `{ id, day, title, track, format, methodology?, topic, difficulty, reason, completed, completedSessionId? }` |
| `is_active` | `boolean` DEFAULT true | Активный план |
| `created_at`, `updated_at` | `timestamp` | Метаданные |

### 3.9. `telegram_sessions`
| Поле | Тип | Описание |
|------|-----|----------|
| `chat_id` | `text` PK | Telegram Chat ID |
| `user_id` | `uuid` FK → `users.id` | Пользователь CALIBR |
| `active_session_id` | `uuid` FK NULL | Текущая активная тренировка |
| `state_json` | `jsonb` NOT NULL | FSM-состояние кнопочного меню (выбранное направление, тема, пробелы резюме, ожидание ввода своей темы) |
| `updated_at` | `timestamp` | Время обновления |

---

## 4. Спецификация AI-движка и промптинга

### 4.1. Мульти-LLM маршрутизатор (`src/lib/ai/router.ts`)
- **Основной провайдер:** Google Gemini (`@google/genai` >= 3.8.0) через `client.interactions.create(...)`:
  - `GEMINI_MODEL` (по умолчанию `gemini-4-hydrogen`) — для глубокой оценки, анализа вакансий, многоходовых симуляций и планов обучения;
  - `GEMINI_FAST_MODEL` (по умолчанию `gemini-3.5-flash-lite`) — для быстрых подсказок и генерации квизов.
- **Резервный провайдер:** Groq (`https://api.groq.com/openai/v1/chat/completions`):
  - `GROQ_MODEL` (по умолчанию `llama-3.3-70b-versatile`) — автоматический fallback при отсутствии `GEMINI_API_KEY`, ошибке `429`, 5xx или таймауте > 25с.
- **Строгий структурированный вывод:** все AI-ответы проходят парсинг JSON + валидацию `zod` с автоматическим 1 repair-повтором при сбое формата.
- **Сохранение контекста:** на каждый ход тренировки в промпт передаются системные параметры (методика/вакансия/характер/сложность), краткий контекст задания и полная история предыдущих ходов сессии (`session_messages`), поэтому AI помнит каждое утверждение пользователя и задаёт точные уточняющие вопросы.

### 4.2. Контракт объективного скоринга (0–100)
Для каждого ответа AI возвращает строгий JSON:
- `score`: целое число `0..100` (равное сумме критериев);
- `criteria`: 4 критерия с фиксированными весами (сумма = 100):
  - **Для продаж и маркетинга:**
    1. Соблюдение этапов методики (0–30)
    2. Убедительность, конкретика и ценность (0–25)
    3. Работа с характером/болью клиента (0–25)
    4. Ясность, структура и призыв к действию (0–20)
  - **Для собеседований:**
    1. Техническая / профессиональная точность (0–35)
    2. Глубина аргументации и примеры/компромиссы (0–25)
    3. Структурность и полнота ответа (0–20)
    4. Соответствие грейду и требованиям роли (0–20)
- `methodologyCheck` *(для продаж)*: массив по каждому шагу методики (например, `Problem`, `Agitate`, `Solve`) со статусом `done | partial | missed` и комментарием.
- `strengths`: 2–3 сильные стороны.
- `weaknesses`: 2–3 конкретных недочёта.
- `recommendations`: 2–3 прикладных совета.
- `improvedAnswer`: переписанный качественный ответ, демонстрирующий 95+ баллов.
- `followUp`: следующая реплика клиента/интервьюера или уточняющий вопрос (если сессия не завершена).

### 4.3. Распознавание речи
1. **Клиент (мгновенно, бесплатно):** Web Speech API (`SpeechRecognition` / `webkitSpeechRecognition`, `lang = 'ru-RU'`, переключение на `en-US`, промежуточные результаты `interimResults = true`).
2. **Серверный fallback и Telegram Voice (`POST /api/speech/transcribe`):**
   - Принимает `audio/webm`, `audio/ogg` (Telegram voice), `audio/mp4`, `audio/wav` (до 4 MB, в рамках лимита Vercel Functions 4.5 MB).
   - Отправляет в **Groq Whisper** (`whisper-large-v3-turbo`, бесплатно и сверхбыстро) с резервным переключением на **Gemini Audio** (`gemini-3.5-transcribe` / `gemini-4-hydrogen`).

---

## 5. Спецификация открытого Resume Gap API

### `POST /api/integrations/resume-gap`
**Заголовки:** `Content-Type: application/json`, опционально `X-API-Key` (если задан `RESUME_API_KEY` в env; если не задан — открытый публичный доступ с rate-limit 30 req/min на IP). CORS разрешён (`Access-Control-Allow-Origin: *` для интеграции с внешним конструктором резюме).

**Запрос:**
```json
{
  "position": "Senior Frontend Engineer",
  "matchPercent": 64,
  "missingSkills": ["Next.js App Router caching", "Web Performance / CWV", "System Design"],
  "vacancyDescription": "Ищем Senior Frontend Engineer для развития высоконагруженного маркетплейса...",
  "candidateName": "Алексей",
  "resumeSummary": "4 года коммерческой разработки на React и TypeScript..."
}
```

**Ответ `201 Created`:**
```json
{
  "code": "k7x9m2p4",
  "position": "Senior Frontend Engineer",
  "matchPercent": 64,
  "missingSkills": ["Next.js App Router caching", "Web Performance / CWV", "System Design"],
  "webUrl": "https://calibr.vercel.app/gap/k7x9m2p4",
  "telegramUrl": "https://t.me/calibr_trainer_bot?start=gap_k7x9m2p4",
  "expiresAt": "2027-01-13T15:00:00.000Z"
}
```

---

## 6. Спецификация Telegram-бота

- Библиотека: `grammy` (чистый TypeScript, нативная поддержка `webhookCallback(bot, 'std/http')` для Next.js App Router).
- **Принцип Zero-Commands UX:** пользователь управляет всем через inline-кнопки (`callback_query`). Текстом или голосом пользователь вводит только сами ответы на тренировочные задания (или формулировку «своей темы», если нажал кнопку `✍️ Своя тема`).
- **Навигация на кнопках:**
  - Главное меню: `💼 Продажи и маркетинг` | `🎯 Собеседования` | `✍️ Своя тема` | `🧩 Работа над ошибками` | `📊 Мой прогресс`
  - Выбор навыка/методики: пагинированные сетки inline-кнопок (12 методик продаж или направления/форматы интервью).
  - Панель под каждым вопросом/оценкой:
    - `[💡 Подсказка] [➡️ Следующий вопрос]`
    - `[🎯 Сменить навык] [🏁 Завершить с итогами]`
  - Deep-link из Resume Gap API (`/start gap_<code>`):
    - бот загружает пакет из `resume_gap_links`, показывает должность, % совпадения и кнопки для каждого недостающего навыка + кнопку `🚀 Начать комплексную тренировку по всем пробелам`.
- **Локальный режим vs Vercel:**
  - Локально: `npm run bot:dev` вызывает `bot.start()` (long-polling).
  - На Vercel: `POST /api/telegram/webhook` проверяет `X-Telegram-Bot-Api-Secret-Token === process.env.TELEGRAM_WEBHOOK_SECRET` и передаёт `Request` в `webhookCallback(bot, 'std/http')`.

---

## 7. Переменные окружения (`.env.example`)

```env
# База данных (Neon Postgres на Vercel или локальный PostgreSQL)
DATABASE_URL=postgresql://user:password@host/dbname?sslmode=require

# Авторизация (секрет для подписи HttpOnly JWT, минимум 32 символа)
AUTH_SECRET=replace-with-32-plus-char-random-secret

# Базовый URL приложения (для генерации коротких ссылок Resume Gap API)
NEXT_PUBLIC_APP_URL=http://localhost:3000

# AI-провайдеры (достаточно хотя бы одного; рекомендуются оба для fallback)
GEMINI_API_KEY=
GEMINI_MODEL=gemini-4-hydrogen
GEMINI_FAST_MODEL=gemini-3.5-flash-lite

GROQ_API_KEY=
GROQ_MODEL=llama-3.3-70b-versatile
GROQ_WHISPER_MODEL=whisper-large-v3-turbo

# Telegram-бот
TELEGRAM_BOT_TOKEN=
TELEGRAM_BOT_USERNAME=
TELEGRAM_WEBHOOK_SECRET=

# Опциональный ключ защиты Resume Gap API (оставьте пустым для полностью открытого API)
RESUME_API_KEY=
```

---

## 8. Дизайн-система (без шаблонного AI-дизайна)

- **Эстетика:** Swiss Editorial / High-Trust Analytical Tool (вдохновлено Linear, Stripe Docs, Notion Calendar). Никаких кислотных фиолетово-розовых градиентов, светящихся карточек и декоративного шума.
- **Типографика:**
  - `Manrope` (400, 500, 600, 700) — основной шрифт интерфейса и заголовков с безупречной кириллицей.
  - `JetBrains Mono` (400, 500, 600) — числовые оценки `/100`, таймер экзамена, формулы методик, код в заданиях `bug_fix` и API-сниппеты.
- **Цветовые токены:**
  - **Светлая тема:** фон `#FAF9F6`, поверхность `#FFFFFF`, вторичная поверхность `#F3F1EB`, текст `#141517`, приглушённый текст `#5E626A`, hairline-граница `#E5E2D9`, основной акцент `#1D4ED8` (глубокий кобальт).
  - **Тёмная тема:** фон `#0E1013`, поверхность `#15181D`, вторичная поверхность `#1C2027`, текст `#F2F1ED`, приглушённый текст `#949BA6`, hairline-граница `#262B34`, основной акцент `#60A5FA`.
  - **Семантика скоринга:** Отлично (80–100) — `#15803D` / `#4ADE80`; Средне (55–79) — `#B45309` / `#FBBF24`; Требует доработки (0–54) — `#B91C1C` / `#F87171`.
- **Анимации:** сдержанные микровзаимодействия Framer Motion (150–240мс, ease-out) только для функциональных переходов: появление оценки, прогресс-кольцо, переключение вкладок и мобильного меню.
