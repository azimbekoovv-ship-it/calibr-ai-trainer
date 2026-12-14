import {
  pgTable,
  uuid,
  text,
  boolean,
  integer,
  timestamp,
  jsonb,
  index,
} from "drizzle-orm/pg-core";

export interface ScenarioConfigJson {
  // Sales
  methodology?: string;
  industry?: string;
  product?: string;
  targetAudience?: string;
  painPoints?: string;
  clientPersona?: string;
  salesFormat?: string;
  // Interview
  domain?: string;
  role?: string;
  stack?: string;
  interviewFormat?: string;
  vacancyText?: string;
}

export interface VacancyContextJson {
  position: string;
  grade: string;
  mustHave: string[];
  niceToHave?: string[];
  interviewFocus: string[];
  questionPlan: string[];
  rawText?: string;
}

export interface SessionPlanJson {
  title: string;
  contextSummary: string;
  focusSkills?: string[];
  quizQuestions?: Array<{
    id: string;
    topic: string;
    question: string;
    options: Array<{ id: string; label: string; explanation: string }>;
    correctOptionId: string;
  }>;
  bugFixTasks?: Array<{
    title: string;
    language: string;
    context: string;
    code: string;
    expectedIssues?: string[];
  }>;
}

export interface SessionSummaryJson {
  overallScore: number;
  verdict: string;
  strengths: string[];
  weaknesses: string[];
  recommendations: string[];
  nextFocus?: string;
}

export interface CriterionScoreJson {
  name: string;
  score: number;
  maxScore: number;
  comment: string;
}

export interface MethodologyStepCheckJson {
  step: string;
  status: "done" | "partial" | "missed";
  comment: string;
}

export interface LearningPlanItemJson {
  id: string;
  day: number;
  title: string;
  track: "sales" | "interview";
  format: string;
  methodology?: string;
  persona?: string;
  specialization?: string;
  difficulty: string;
  durationMin: number;
  reason: string;
  completed: boolean;
  completedSessionId?: string;
}

export interface TelegramStateJson {
  step:
    | "idle"
    | "choosing_sales_methodology"
    | "choosing_sales_format"
    | "choosing_interview_domain"
    | "choosing_interview_format"
    | "awaiting_custom_topic"
    | "awaiting_link_code"
    | "in_session";
  track?: "sales" | "interview";
  methodology?: string;
  format?: string;
  domain?: string;
  specialization?: string;
  resumeGapCode?: string;
  selectedGapSkill?: string;
}

export const users = pgTable("users", {
  id: uuid("id").defaultRandom().primaryKey(),
  email: text("email").unique(),
  passwordHash: text("password_hash"),
  name: text("name").notNull().default("Гость"),
  isGuest: boolean("is_guest").notNull().default(true),
  roleGoal: text("role_goal"),
  adaptiveEnabled: boolean("adaptive_enabled").notNull().default(true),
  adaptiveSalesLevel: text("adaptive_sales_level").notNull().default("middle"),
  adaptiveInterviewLevel: text("adaptive_interview_level").notNull().default("middle"),
  speechLang: text("speech_lang").notNull().default("ru-RU"),
  preferredTheme: text("preferred_theme").notNull().default("system"),
  telegramChatId: text("telegram_chat_id").unique(),
  telegramUsername: text("telegram_username"),
  telegramLinkCode: text("telegram_link_code").unique(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});

export const customScenarios = pgTable(
  "custom_scenarios",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    track: text("track").notNull(), // 'sales' | 'interview'
    title: text("title").notNull(),
    description: text("description").notNull().default(""),
    configJson: jsonb("config_json").$type<ScenarioConfigJson>().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("custom_scenarios_user_idx").on(table.userId, table.createdAt)]
);

export const resumeGapLinks = pgTable("resume_gap_links", {
  code: text("code").primaryKey(),
  position: text("position").notNull(),
  matchPercent: integer("match_percent").notNull(),
  missingSkills: jsonb("missing_skills").$type<string[]>().notNull(),
  vacancyDescription: text("vacancy_description").notNull(),
  candidateName: text("candidate_name"),
  resumeSummary: text("resume_summary"),
  externalRef: text("external_ref"),
  aiAnalysisJson: jsonb("ai_analysis_json").$type<VacancyContextJson | null>(),
  clicksCount: integer("clicks_count").notNull().default(0),
  expiresAt: timestamp("expires_at", { withTimezone: true }).notNull(),
  createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
});

export const trainingSessions = pgTable(
  "training_sessions",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    channel: text("channel").notNull().default("web"), // 'web' | 'telegram'
    track: text("track").notNull(), // 'sales' | 'interview'
    format: text("format").notNull(),
    methodology: text("methodology"),
    domain: text("domain"),
    specialization: text("specialization"),
    clientPersona: text("client_persona"),
    difficulty: text("difficulty").notNull().default("middle"),
    isAdaptive: boolean("is_adaptive").notNull().default(false),
    isExam: boolean("is_exam").notNull().default(false),
    examDurationSec: integer("exam_duration_sec"),
    examExpiresAt: timestamp("exam_expires_at", { withTimezone: true }),
    scenarioId: uuid("scenario_id").references(() => customScenarios.id, { onDelete: "set null" }),
    resumeGapCode: text("resume_gap_code").references(() => resumeGapLinks.code, { onDelete: "set null" }),
    vacancyContextJson: jsonb("vacancy_context_json").$type<VacancyContextJson | null>(),
    sessionPlanJson: jsonb("session_plan_json").$type<SessionPlanJson>().notNull(),
    status: text("status").notNull().default("active"), // 'active' | 'completed' | 'expired' | 'abandoned'
    currentTurn: integer("current_turn").notNull().default(1),
    totalTurns: integer("total_turns").notNull().default(5),
    overallScore: integer("overall_score"),
    summaryJson: jsonb("summary_json").$type<SessionSummaryJson | null>(),
    startedAt: timestamp("started_at", { withTimezone: true }).defaultNow().notNull(),
    completedAt: timestamp("completed_at", { withTimezone: true }),
  },
  (table) => [
    index("training_sessions_user_idx").on(table.userId, table.startedAt),
    index("training_sessions_status_idx").on(table.userId, table.status),
  ]
);

export const sessionMessages = pgTable(
  "session_messages",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => trainingSessions.id, { onDelete: "cascade" }),
    turnNumber: integer("turn_number").notNull(),
    role: text("role").notNull(), // 'assistant' | 'user' | 'system'
    inputMode: text("input_mode").notNull().default("text"), // 'text' | 'voice' | 'quiz_choice'
    content: text("content").notNull(),
    payloadJson: jsonb("payload_json").$type<Record<string, unknown> | null>(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("session_messages_session_idx").on(table.sessionId, table.turnNumber)]
);

export const evaluations = pgTable(
  "evaluations",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    sessionId: uuid("session_id")
      .notNull()
      .references(() => trainingSessions.id, { onDelete: "cascade" }),
    messageId: uuid("message_id")
      .notNull()
      .references(() => sessionMessages.id, { onDelete: "cascade" }),
    turnNumber: integer("turn_number").notNull(),
    score: integer("score").notNull(),
    criteriaJson: jsonb("criteria_json").$type<CriterionScoreJson[]>().notNull(),
    methodologyCheckJson: jsonb("methodology_check_json").$type<MethodologyStepCheckJson[] | null>(),
    strengthsJson: jsonb("strengths_json").$type<string[]>().notNull(),
    weaknessesJson: jsonb("weaknesses_json").$type<string[]>().notNull(),
    recommendationsJson: jsonb("recommendations_json").$type<string[]>().notNull(),
    improvedAnswer: text("improved_answer").notNull(),
    aiProvider: text("ai_provider").notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("evaluations_session_idx").on(table.sessionId, table.turnNumber)]
);

export const mistakeItems = pgTable(
  "mistake_items",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    sourceSessionId: uuid("source_session_id").references(() => trainingSessions.id, { onDelete: "set null" }),
    track: text("track").notNull(),
    topicKey: text("topic_key").notNull(),
    topicLabel: text("topic_label").notNull(),
    format: text("format").notNull().default("client_sim"),
    methodology: text("methodology"),
    persona: text("persona"),
    specialization: text("specialization"),
    promptSnapshot: text("prompt_snapshot").notNull(),
    userAnswerSnapshot: text("user_answer_snapshot").notNull(),
    improvedAnswer: text("improved_answer").notNull(),
    firstScore: integer("first_score").notNull(),
    lastScore: integer("last_score").notNull(),
    bestScore: integer("best_score").notNull(),
    attempts: integer("attempts").notNull().default(1),
    status: text("status").notNull().default("open"), // 'open' | 'in_progress' | 'mastered'
    nextReviewAt: timestamp("next_review_at", { withTimezone: true }).defaultNow().notNull(),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("mistake_items_user_status_idx").on(table.userId, table.status, table.nextReviewAt)]
);

export const learningPlans = pgTable(
  "learning_plans",
  {
    id: uuid("id").defaultRandom().primaryKey(),
    userId: uuid("user_id")
      .notNull()
      .references(() => users.id, { onDelete: "cascade" }),
    title: text("title").notNull(),
    goal: text("goal").notNull(),
    horizonDays: integer("horizon_days").notNull().default(7),
    focusTrack: text("focus_track").notNull().default("mixed"), // 'sales' | 'interview' | 'mixed'
    itemsJson: jsonb("items_json").$type<LearningPlanItemJson[]>().notNull(),
    isActive: boolean("is_active").notNull().default(true),
    createdAt: timestamp("created_at", { withTimezone: true }).defaultNow().notNull(),
    updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
  },
  (table) => [index("learning_plans_user_idx").on(table.userId, table.isActive)]
);

export const telegramSessions = pgTable("telegram_sessions", {
  chatId: text("chat_id").primaryKey(),
  userId: uuid("user_id")
    .notNull()
    .references(() => users.id, { onDelete: "cascade" }),
  activeSessionId: uuid("active_session_id").references(() => trainingSessions.id, { onDelete: "set null" }),
  stateJson: jsonb("state_json").$type<TelegramStateJson>().notNull(),
  updatedAt: timestamp("updated_at", { withTimezone: true }).defaultNow().notNull(),
});
