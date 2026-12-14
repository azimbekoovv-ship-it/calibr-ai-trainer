export interface InterviewDomain {
  id: string;
  label: string;
  description: string;
  specializations: string[];
  coreTopics: string[];
}

export const INTERVIEW_DOMAINS: InterviewDomain[] = [
  {
    id: "engineering",
    label: "IT и разработка",
    description: "Архитектура, алгоритмы, код-ревью, производительность, базы данных и системный дизайн.",
    specializations: [
      "Frontend Engineer (React / Next.js)",
      "Backend Engineer (Node.js / Go / Python)",
      "Fullstack Engineer",
      "QA / Test Automation Engineer",
      "DevOps / SRE Engineer",
      "Data Engineer / ML Engineer",
      "Mobile Engineer (iOS / Android)",
    ],
    coreTopics: ["System Design", "SQL и оптимизация", "Асинхронность", "Безопасность", "Code Review"],
  },
  {
    id: "product",
    label: "Продукт и аналитика",
    description: "Метрики, продуктовые гипотезы, A/B-тестирование, юнит-экономика и приоритизация.",
    specializations: [
      "Product Manager",
      "Product Analyst / BI Analyst",
      "Business Analyst / Systems Analyst",
      "Project / Delivery Manager",
      "Growth Product Manager",
    ],
    coreTopics: ["Юнит-экономика", "A/B-тесты", "Product Discovery", "Приоритизация", "Метрики удержания"],
  },
  {
    id: "design",
    label: "Дизайн и UX",
    description: "Проектирование сценариев, дизайн-системы, UX-исследования и защита решений.",
    specializations: [
      "Product Designer (UX/UI)",
      "UX Researcher",
      "Design Systems Lead",
      "Brand & Communication Designer",
    ],
    coreTopics: ["UX-исследования", "Дизайн-системы", "Метрики удобства", "Доступность", "Критика макетов"],
  },
  {
    id: "marketing_sales",
    label: "Маркетинг и продажи",
    description: "Воронки привлечения, перформанс, B2B-продажи, CRM-маркетинг и стратегия роста.",
    specializations: [
      "Performance Marketer",
      "Head of Marketing / CMO",
      "B2B Account Executive",
      "Sales Team Lead / РОП",
      "Content & Brand Strategist",
    ],
    coreTopics: ["CAC / LTV", "Атрибуция", "Управление воронкой", "Переговоры", "Go-to-Market"],
  },
  {
    id: "finance_business",
    label: "Финансы, стратегия и управление",
    description: "Финансовое моделирование, P&L, операционное управление, HR и лидерство.",
    specializations: [
      "Financial Analyst / FP&A",
      "Operations Manager / COO",
      "HRBP / Tech Recruiter",
      "Strategy Consultant",
    ],
    coreTopics: ["P&L и Cashflow", "Управление рисками", "Оргструктура", "Обратная связь", "Найм и удержание"],
  },
];

export type InterviewFormat = "free_answer" | "quiz" | "interview_sim" | "case_study" | "bug_fix";

export const INTERVIEW_FORMATS: {
  id: InterviewFormat;
  label: string;
  badge: string;
  description: string;
  turns: number;
}[] = [
  {
    id: "free_answer",
    label: "Свободный ответ",
    badge: "Открытые вопросы",
    description: "Профильные и поведенческие вопросы с детальной проверкой глубины, структуры и аргументации.",
    turns: 5,
  },
  {
    id: "quiz",
    label: "Тестирование с вариантами",
    badge: "4 варианта",
    description: "AI генерирует точные вопросы с вариантами ответа, проверяет выбор и объясняет каждую ловушку.",
    turns: 6,
  },
  {
    id: "interview_sim",
    label: "Симуляция реального собеседования",
    badge: "Уточняющие вопросы",
    description: "Многоходовый диалог: AI-интервьюер цепляется за ваши ответы и копает глубже в детали и компромиссы.",
    turns: 5,
  },
  {
    id: "case_study",
    label: "Решение практических кейсов",
    badge: "Бизнес / система",
    description: "Реалистичная рабочая задача с ограничениями, метриками и оценкой вашего подхода к решению.",
    turns: 3,
  },
  {
    id: "bug_fix",
    label: "Поиск и исправление ошибок",
    badge: "Аудит решения",
    description: "Фрагмент кода, SQL, архитектуры или расчёта с намеренными изъянами: найдите баги и исправьте решение.",
    turns: 3,
  },
];

export const INTERVIEW_GRADES = [
  { id: "adaptive", label: "Адаптивный", hint: "Подбирается автоматически по вашим прошлым оценкам" },
  { id: "junior", label: "Intern / Junior", hint: "Фундаментальная база и типовые задачи" },
  { id: "middle", label: "Middle", hint: "Боевой опыт, компромиссы и самостоятельность" },
  { id: "senior", label: "Senior", hint: "Архитектура, масштаб, нестандартные кейсы" },
  { id: "expert", label: "Lead / Staff", hint: "Системные решения, стратегия, влияние на бизнес" },
] as const;
