import { type ZodType } from "zod";
import { callGeminiText, getGeminiModel, isGeminiConfigured } from "./gemini";
import { callGroqText, getGroqModel, getGroqWhisperModel, isGroqConfigured } from "./groq";

export type AIProviderName = "gemini" | "groq";

export class AINotConfiguredError extends Error {
  code = "AI_NOT_CONFIGURED" as const;
  constructor() {
    super(
      "AI-провайдеры не настроены. Добавьте GEMINI_API_KEY и/или GROQ_API_KEY в .env.local (или в переменные Vercel)."
    );
    this.name = "AINotConfiguredError";
  }
}

export function getAIProviderStatus() {
  const gemini = isGeminiConfigured();
  const groq = isGroqConfigured();
  return {
    ready: gemini || groq,
    primary: gemini ? "gemini" : groq ? "groq" : null,
    providers: {
      gemini: {
        configured: gemini,
        model: getGeminiModel(false),
        fastModel: getGeminiModel(true),
      },
      groq: {
        configured: groq,
        model: getGroqModel(),
        whisperModel: getGroqWhisperModel(),
      },
    },
  };
}

function extractJsonString(raw: string): string {
  const trimmed = raw.trim();
  const fenced = trimmed.match(/```(?:json)?\s*([\s\S]*?)```/i);
  if (fenced?.[1]) {
    return fenced[1].trim();
  }
  const firstBrace = trimmed.indexOf("{");
  const lastBrace = trimmed.lastIndexOf("}");
  if (firstBrace !== -1 && lastBrace > firstBrace) {
    return trimmed.slice(firstBrace, lastBrace + 1);
  }
  return trimmed;
}

async function runProviderCall(
  provider: AIProviderName,
  options: {
    systemInstruction: string;
    userPrompt: string;
    fast?: boolean;
    maxOutputTokens?: number;
    jsonMode?: boolean;
  }
): Promise<{ text: string; provider: AIProviderName; model: string }> {
  if (provider === "gemini") {
    const res = await callGeminiText(options);
    return { ...res, provider: "gemini" };
  }
  const res = await callGroqText(options);
  return { ...res, provider: "groq" };
}

function getProviderOrder(): AIProviderName[] {
  const order: AIProviderName[] = [];
  if (isGeminiConfigured()) order.push("gemini");
  if (isGroqConfigured()) order.push("groq");
  return order;
}

export async function generateTextWithFallback(options: {
  systemInstruction: string;
  userPrompt: string;
  fast?: boolean;
  maxOutputTokens?: number;
}): Promise<{ text: string; provider: AIProviderName; model: string }> {
  const providers = getProviderOrder();
  if (providers.length === 0) {
    throw new AINotConfiguredError();
  }

  let lastError: unknown = null;
  for (const provider of providers) {
    try {
      return await runProviderCall(provider, { ...options, jsonMode: false });
    } catch (error) {
      console.warn(`[AIRouter] ${provider} failed, trying fallback:`, error instanceof Error ? error.message : error);
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("All AI providers failed.");
}

export async function generateStructuredWithFallback<T>(options: {
  schema: ZodType<T>;
  systemInstruction: string;
  userPrompt: string;
  fast?: boolean;
  maxOutputTokens?: number;
}): Promise<{ data: T; provider: AIProviderName; model: string }> {
  const providers = getProviderOrder();
  if (providers.length === 0) {
    throw new AINotConfiguredError();
  }

  let lastError: unknown = null;

  for (const provider of providers) {
    try {
      const first = await runProviderCall(provider, { ...options, jsonMode: true });
      const parsedFirst = tryParseAndValidate(first.text, options.schema);
      if (parsedFirst.ok) {
        return { data: parsedFirst.data, provider: first.provider, model: first.model };
      }

      // Single repair pass on the same provider if JSON schema validation failed
      const repairPrompt = `Твой предыдущий JSON не прошёл строгую проверку схемы.\nОшибка: ${parsedFirst.error}\n\nИсправь структуру и верни ТОЛЬКО валидный JSON-объект, строго соблюдая все типы и обязательные поля.\n\nИсходный ответ:\n${first.text.slice(0, 3500)}`;
      const repaired = await runProviderCall(provider, {
        systemInstruction: options.systemInstruction,
        userPrompt: repairPrompt,
        fast: true,
        maxOutputTokens: options.maxOutputTokens ?? 2800,
        jsonMode: true,
      });

      const parsedRepair = tryParseAndValidate(repaired.text, options.schema);
      if (parsedRepair.ok) {
        return { data: parsedRepair.data, provider: repaired.provider, model: repaired.model };
      }
      throw new Error(`Invalid JSON schema from ${provider}: ${parsedRepair.error}`);
    } catch (error) {
      console.warn(`[AIRouter] ${provider} structured call failed:`, error instanceof Error ? error.message : error);
      lastError = error;
    }
  }

  throw lastError instanceof Error ? lastError : new Error("All AI providers failed to return structured output.");
}

function tryParseAndValidate<T>(
  raw: string,
  schema: ZodType<T>
): { ok: true; data: T } | { ok: false; error: string } {
  try {
    const jsonText = extractJsonString(raw);
    const json = JSON.parse(jsonText);
    const validated = schema.safeParse(json);
    if (validated.success) {
      return { ok: true, data: validated.data };
    }
    return {
      ok: false,
      error: validated.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`).join("; "),
    };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "JSON parse error",
    };
  }
}
