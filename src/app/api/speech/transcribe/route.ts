import { NextResponse } from "next/server";
import { transcribeAudioBuffer } from "@/lib/ai/speech";
import { AINotConfiguredError } from "@/lib/ai/router";

const MAX_AUDIO_BYTES = 4 * 1024 * 1024; // 4 MB (within Vercel 4.5 MB limit)
const ALLOWED_MIME_PREFIXES = ["audio/", "video/webm", "application/ogg"];

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const lang = typeof formData.get("lang") === "string" ? String(formData.get("lang")) : "ru-RU";

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "Аудиофайл не передан (поле file)." }, { status: 400 });
    }

    if (file.size === 0 || file.size > MAX_AUDIO_BYTES) {
      return NextResponse.json(
        { error: "Размер аудио должен быть от 1 байта до 4 МБ." },
        { status: 400 }
      );
    }

    const mimeType = file.type || "audio/webm";
    if (!ALLOWED_MIME_PREFIXES.some((prefix) => mimeType.startsWith(prefix))) {
      return NextResponse.json({ error: `Неподдерживаемый формат аудио: ${mimeType}` }, { status: 400 });
    }

    const arrayBuffer = await file.arrayBuffer();
    const audioBuffer = Buffer.from(arrayBuffer);

    const result = await transcribeAudioBuffer({
      audioBuffer,
      filename: file.name || "recording.webm",
      mimeType,
      language: lang,
    });

    return NextResponse.json(result);
  } catch (error) {
    if (error instanceof AINotConfiguredError) {
      return NextResponse.json({ error: error.message, code: error.code }, { status: 503 });
    }
    console.error("[POST /api/speech/transcribe]", error);
    return NextResponse.json({ error: "Не удалось распознать речь. Попробуйте записать ещё раз." }, { status: 500 });
  }
}
