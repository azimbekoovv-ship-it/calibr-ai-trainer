import { z } from "zod";

export const quizOptionSchema = z.object({
  id: z.string().min(1),
  label: z.string().min(1),
  explanation: z.string().min(1),
});

export const quizQuestionSchema = z.object({
  id: z.string().min(1),
  topic: z.string().min(1),
  question: z.string().min(5),
  options: z.array(quizOptionSchema).length(4),
  correctOptionId: z.string().min(1),
});

export const bugFixTaskSchema = z.object({
  title: z.string().min(3),
  language: z.string().min(1),
  context: z.string().min(10),
  code: z.string().min(10),
  expectedIssues: z.array(z.string()).min(1).max(6),
});

export const sessionStartSchema = z.object({
  title: z.string().min(3).max(180),
  contextSummary: z.string().min(10).max(800),
  openingPrompt: z.string().min(10).max(2500),
  focusSkills: z.array(z.string()).max(8).optional(),
  quizQuestions: z.array(quizQuestionSchema).optional(),
  bugFixTasks: z.array(bugFixTaskSchema).optional(),
});

export const criterionScoreSchema = z.object({
  name: z.string().min(2),
  score: z.number().int().min(0).max(100),
  maxScore: z.number().int().min(1).max(100),
  comment: z.string().min(3),
});

export const methodologyStepCheckSchema = z.object({
  step: z.string().min(1),
  status: z.enum(["done", "partial", "missed"]),
  comment: z.string().min(3),
});

export const turnEvaluationSchema = z.object({
  score: z.number().int().min(0).max(100),
  criteria: z.array(criterionScoreSchema).min(2).max(5),
  methodologyCheck: z.array(methodologyStepCheckSchema).optional(),
  strengths: z.array(z.string()).min(1).max(4),
  weaknesses: z.array(z.string()).min(1).max(4),
  recommendations: z.array(z.string()).min(1).max(4),
  improvedAnswer: z.string().min(15),
  followUpMessage: z.string().optional(),
  weakTopicLabel: z.string().optional(),
});

export const sessionSummarySchema = z.object({
  overallScore: z.number().int().min(0).max(100),
  verdict: z.string().min(5).max(300),
  strengths: z.array(z.string()).min(1).max(5),
  weaknesses: z.array(z.string()).min(1).max(5),
  recommendations: z.array(z.string()).min(1).max(5),
  nextFocus: z.string().min(3).max(240),
});

export const vacancyAnalysisSchema = z.object({
  position: z.string().min(2).max(180),
  grade: z.string().min(2).max(40),
  mustHave: z.array(z.string()).min(2).max(10),
  niceToHave: z.array(z.string()).max(6).optional(),
  interviewFocus: z.array(z.string()).min(2).max(6),
  questionPlan: z.array(z.string()).min(3).max(7),
});

export const hintResponseSchema = z.object({
  hint: z.string().min(10).max(800),
  checklistTip: z.string().min(5).max(300),
});

export const learningPlanItemSchema = z.object({
  id: z.string().min(1),
  day: z.number().int().min(1).max(30),
  title: z.string().min(4).max(180),
  track: z.enum(["sales", "interview"]),
  format: z.string().min(2),
  methodology: z.string().optional(),
  persona: z.string().optional(),
  specialization: z.string().optional(),
  difficulty: z.enum(["junior", "middle", "senior", "expert"]),
  durationMin: z.number().int().min(5).max(45),
  reason: z.string().min(8).max(300),
});

export const generatedLearningPlanSchema = z.object({
  title: z.string().min(4).max(160),
  items: z.array(learningPlanItemSchema).min(3).max(12),
});
