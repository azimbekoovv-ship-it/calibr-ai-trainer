import { NextResponse } from "next/server";
import { z } from "zod";
import { AINotConfiguredError } from "@/lib/ai/router";
import { analyzeVacancyText } from "@/lib/services/training-service";

const schema = z.object({
  vacancyText: z.string().trim().min(20, "Вставьте описание вакансии (минимум 20 символов).").max(8000),
});

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const parsed = schema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "Неверный текст вакансии." }, { status: 400 });
    }

    const result = await analyzeVacancyText(parsed.data.vacancyText);
    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AINotConfiguredError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 503 });
    }
    console.error("[POST /api/interviews/analyze-vacancy]", error);
    return NextResponse.json({ error: "Не удалось разобрать вакансию." }, { status: 500 });
  }
}
