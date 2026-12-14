"use client";

import { useRef, useState } from "react";
import { Mic, Square, Loader2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils/cn";

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  isFinal: boolean;
  0: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechRecognitionResultLike>;
}

interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

type SpeechRecognitionCtor = new () => SpeechRecognitionLike;

export function VoiceButton({
  onTranscript,
  disabled,
}: {
  onTranscript: (text: string) => void;
  disabled?: boolean;
}) {
  const [recording, setRecording] = useState(false);
  const [transcribing, setTranscribing] = useState(false);
  const [lang, setLang] = useState<"ru-RU" | "en-US">("ru-RU");
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const mediaRecorderRef = useRef<MediaRecorder | null>(null);
  const mediaChunksRef = useRef<Blob[]>([]);

  const startServerRecorder = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      const mimeType = MediaRecorder.isTypeSupported("audio/webm;codecs=opus")
        ? "audio/webm;codecs=opus"
        : "audio/webm";
      const recorder = new MediaRecorder(stream, { mimeType });
      mediaChunksRef.current = [];

      recorder.ondataavailable = (e) => {
        if (e.data.size > 0) mediaChunksRef.current.push(e.data);
      };

      recorder.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        const blob = new Blob(mediaChunksRef.current, { type: mimeType });
        if (blob.size === 0) return;

        setTranscribing(true);
        setStatusMessage("Распознаю речь на сервере...");
        try {
          const form = new FormData();
          form.append("file", blob, "voice.webm");
          form.append("lang", lang);

          const res = await fetch("/api/speech/transcribe", { method: "POST", body: form });
          const data = await res.json();
          if (!res.ok) {
            setStatusMessage(data.error || "Ошибка распознавания речи.");
            return;
          }
          if (data.text) {
            onTranscript(data.text);
            setStatusMessage(null);
          }
        } catch {
          setStatusMessage("Сетевая ошибка при распознавании аудио.");
        } finally {
          setTranscribing(false);
        }
      };

      mediaRecorderRef.current = recorder;
      recorder.start();
      setRecording(true);
      setStatusMessage("Идёт запись аудио...");
    } catch {
      setStatusMessage("Нет доступа к микрофону. Разрешите доступ в настройках браузера.");
    }
  };

  const toggleRecording = () => {
    if (recording) {
      if (recognitionRef.current) {
        recognitionRef.current.stop();
        recognitionRef.current = null;
      }
      if (mediaRecorderRef.current && mediaRecorderRef.current.state !== "inactive") {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current = null;
      }
      setRecording(false);
      return;
    }

    setStatusMessage(null);
    const win = window as unknown as {
      SpeechRecognition?: SpeechRecognitionCtor;
      webkitSpeechRecognition?: SpeechRecognitionCtor;
    };
    const Ctor = win.SpeechRecognition || win.webkitSpeechRecognition;

    if (!Ctor) {
      void startServerRecorder();
      return;
    }

    const recognition = new Ctor();
    recognition.lang = lang;
    recognition.continuous = true;
    recognition.interimResults = false;

    recognition.onresult = (event) => {
      let chunk = "";
      for (let i = event.resultIndex; i < event.results.length; i++) {
        if (event.results[i].isFinal) {
          chunk += event.results[i][0].transcript + " ";
        }
      }
      if (chunk.trim()) {
        onTranscript(chunk.trim());
      }
    };

    recognition.onerror = () => {
      recognitionRef.current = null;
      setRecording(false);
      // Automatically fall back to MediaRecorder + server Whisper/Gemini STT
      void startServerRecorder();
    };

    recognition.onend = () => {
      setRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setRecording(true);
  };

  return (
    <div className="flex flex-wrap items-center gap-2">
      <Button
        type="button"
        variant={recording ? "danger" : "secondary"}
        size="sm"
        disabled={disabled || transcribing}
        onClick={toggleRecording}
        className={cn(recording && "animate-pulse")}
      >
        {transcribing ? (
          <Loader2 className="h-3.5 w-3.5 animate-spin" />
        ) : recording ? (
          <Square className="h-3.5 w-3.5 fill-current" />
        ) : (
          <Mic className="h-3.5 w-3.5" />
        )}
        {transcribing ? "Распознаю..." : recording ? "Остановить запись" : "Голосовой ответ"}
      </Button>

      <button
        type="button"
        onClick={() => setLang((prev) => (prev === "ru-RU" ? "en-US" : "ru-RU"))}
        className="rounded-md border border-[var(--border-hairline)] bg-[var(--bg-subtle)] px-2 py-1 font-mono text-[10px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-primary)] cursor-pointer"
        title="Переключить язык распознавания речи"
      >
        {lang === "ru-RU" ? "RU" : "EN"}
      </button>

      {statusMessage && <span className="text-[11px] text-[var(--text-tertiary)]">{statusMessage}</span>}
    </div>
  );
}
