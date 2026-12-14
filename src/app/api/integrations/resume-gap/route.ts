import { NextResponse } from "next/server";
import { nanoid } from "nanoid";
import { z } from "zod";
import { getDb, isDatabaseConfigured, schema } from "@/db";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
  "Access-Control-Allow-Headers": "Content-Type, X-API-Key, Authorization",
};

const resumeGapSchema = z.object({
  position: z.string().trim().min(2, "Укажите должность (position)").max(180),
  matchPercent: z.coerce.number().min(0).max(100),
  missingSkills: z
    .array(z.string().trim().min(1).max(120))
    .min(1, "Укажите хотя бы один недостающий навык (missingSkills)")
    .max(20),
  vacancyDescription: z
    .string()
    .trim()
    .min(10, "Передайте описание вакансии (vacancyDescription)")
    .max(12000),
  candidateName: z.string().trim().max(100).optional(),
  resumeSummary: z.string().trim().max(4000).optional(),
  externalRef: z.string().trim().max(120).optional(),
});

// Simple per-instance sliding window rate limit (30 requests/minute per IP)
const ipHits = new Map<string, number[]>();
const WINDOW_MS = 60_000;
const MAX_REQUESTS_PER_WINDOW = 30;

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const timestamps = (ipHits.get(ip) ?? []).filter((t) => now - t < WINDOW_MS);
  if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
    ipHits.set(ip, timestamps);
    return false;
  }
  timestamps.push(now);
  ipHits.set(ip, timestamps);
  return true;
}

function resolveAppBaseUrl(request: Request): string {
  const envUrl = process.env.NEXT_PUBLIC_APP_URL?.trim();
  if (envUrl) return envUrl.replace(/\/+$/, "");
  const vercelUrl = process.env.VERCEL_PROJECT_PRODUCTION_URL || process.env.VERCEL_URL;
  if (vercelUrl) return `https://${vercelUrl.replace(/^https?:\/\//, "").replace(/\/+$/, "")}`;
  const reqUrl = new URL(request.url);
  return `${reqUrl.protocol}//${reqUrl.host}`;
}

export async function OPTIONS() {
  return new NextResponse(null, { status: 204, headers: corsHeaders });
}

export async function POST(request: Request) {
  // Optional API key check (open by default when RESUME_API_KEY is empty)
  const expectedKey = process.env.RESUME_API_KEY?.trim();
  if (expectedKey) {
    const providedKey =
      request.headers.get("x-api-key")?.trim() ||
      request.headers.get("authorization")?.replace(/^Bearer\s+/i, "").trim();
    if (providedKey !== expectedKey) {
      return NextResponse.json(
        { error: "Неверный или отсутствующий API-ключ (X-API-Key)." },
        { status: 401, headers: corsHeaders }
      );
    }
  }

  const clientIp =
    request.headers.get("x-forwarded-for")?.split(",")[0]?.trim() ||
    request.headers.get("x-real-ip")?.trim() ||
    "unknown";

  if (!checkRateLimit(clientIp)) {
    return NextResponse.json(
      { error: "Превышен лимит запросов (30 в минуту). Попробуйте чуть позже." },
      { status: 429, headers: corsHeaders }
    );
  }

  if (!isDatabaseConfigured()) {
    return NextResponse.json(
      { error: "База данных не подключена. Добавьте DATABASE_URL в переменные окружения." },
      { status: 503, headers: corsHeaders }
    );
  }

  try {
    const body = await request.json();
    const parsed = resumeGapSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        {
          error: parsed.error.issues[0]?.message || "Проверьте формат входных данных.",
          issues: parsed.error.issues,
        },
        { status: 400, headers: corsHeaders }
      );
    }

    const code = nanoid(8).toLowerCase();
    const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
    const db = getDb();

    const [created] = await db
      .insert(schema.resumeGapLinks)
      .values({
        code,
        position: parsed.data.position,
        matchPercent: Math.round(parsed.data.matchPercent),
        missingSkills: parsed.data.missingSkills,
        vacancyDescription: parsed.data.vacancyDescription,
        candidateName: parsed.data.candidateName || null,
        resumeSummary: parsed.data.resumeSummary || null,
        externalRef: parsed.data.externalRef || null,
        expiresAt,
      })
      .returning();

    const baseUrl = resolveAppBaseUrl(request);
    const botUsername = (process.env.TELEGRAM_BOT_USERNAME?.trim() || "calibr_trainer_bot").replace(/^@/, "");

    return NextResponse.json(
      {
        code: created.code,
        position: created.position,
        matchPercent: created.matchPercent,
        missingSkills: created.missingSkills,
        webUrl: `${baseUrl}/gap/${created.code}`,
        telegramUrl: `https://t.me/${botUsername}?start=gap_${created.code}`,
        expiresAt: created.expiresAt.toISOString(),
      },
      { status: 201, headers: corsHeaders }
    );
  } catch (error) {
    console.error("[POST /api/integrations/resume-gap]", error);
    return NextResponse.json(
      { error: "Не удалось создать персональную ссылку для тренировки по пробелам." },
      { status: 500, headers: corsHeaders }
    );
  }
}
