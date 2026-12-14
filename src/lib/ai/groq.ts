const GROQ_BASE_URL = "https://api.groq.com/openai/v1";

export function isGroqConfigured(): boolean {
  return Boolean(process.env.GROQ_API_KEY && process.env.GROQ_API_KEY.trim().length > 0);
}

export function getGroqModel(): string {
  return process.env.GROQ_MODEL?.trim() || "llama-3.3-70b-versatile";
}

export function getGroqWhisperModel(): string {
  return process.env.GROQ_WHISPER_MODEL?.trim() || "whisper-large-v3-turbo";
}

export async function callGroqText(options: {
  systemInstruction: string;
  userPrompt: string;
  maxOutputTokens?: number;
  jsonMode?: boolean;
}): Promise<{ text: string; model: string }> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured.");
  }
  const model = getGroqModel();

  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 30_000);

  try {
    const res = await fetch(`${GROQ_BASE_URL}/chat/completions`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${apiKey}`,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        messages: [
          {
            role: "system",
            content: options.jsonMode
              ? `${options.systemInstruction}\n\nВерни строго валидный JSON-объект без markdown и пояснений.`
              : options.systemInstruction,
          },
          { role: "user", content: options.userPrompt },
        ],
        max_tokens: options.maxOutputTokens ?? 2800,
        temperature: 0.4,
        ...(options.jsonMode ? { response_format: { type: "json_object" } } : {}),
      }),
      signal: controller.signal,
    });

    if (!res.ok) {
      const errBody = await res.text().catch(() => "");
      throw new Error(`Groq API error ${res.status}: ${errBody.slice(0, 240)}`);
    }

    const data = (await res.json()) as {
      choices?: Array<{ message?: { content?: string } }>;
    };
    const text = data.choices?.[0]?.message?.content?.trim();
    if (!text) {
      throw new Error("Groq returned empty completion.");
    }
    return { text, model };
  } finally {
    clearTimeout(timeout);
  }
}

export async function transcribeWithGroqWhisper(options: {
  audioBuffer: Buffer;
  filename: string;
  mimeType: string;
  language?: string;
}): Promise<{ text: string; model: string }> {
  const apiKey = process.env.GROQ_API_KEY?.trim();
  if (!apiKey) {
    throw new Error("GROQ_API_KEY is not configured.");
  }
  const model = getGroqWhisperModel();

  const form = new FormData();
  const bytes = new Uint8Array(options.audioBuffer);
  const blob = new Blob([bytes], { type: options.mimeType });
  form.append("file", blob, options.filename);
  form.append("model", model);
  form.append("response_format", "json");
  if (options.language) {
    form.append("language", options.language.split("-")[0]);
  }

  const res = await fetch(`${GROQ_BASE_URL}/audio/transcriptions`, {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
    },
    body: form,
  });

  if (!res.ok) {
    const errBody = await res.text().catch(() => "");
    throw new Error(`Groq Whisper error ${res.status}: ${errBody.slice(0, 240)}`);
  }

  const data = (await res.json()) as { text?: string };
  const text = data.text?.trim();
  if (!text) {
    throw new Error("Groq Whisper returned empty transcription.");
  }
  return { text, model };
}
