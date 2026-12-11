"use client";

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  useSyncExternalStore,
} from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AlertCircle, ArrowRight, Loader2, Mic, Square, Volume2 } from "lucide-react";
import { toSpeechLocale } from "@/lib/i18n/locales";
import { useSpeech, useSpeechGender } from "@/lib/use-speech";
import { speakingCopy } from "./speaking-copy";
import type {
  SpeakingCoach,
  SpeakingMessageDto,
  SpeakingSessionDto,
} from "@/lib/speaking/types";

// Web Speech recognition types are not in the DOM lib yet.
interface SpeechResultLike {
  isFinal: boolean;
  0: { transcript: string };
}
interface SpeechResultEventLike {
  resultIndex: number;
  results: ArrayLike<SpeechResultLike>;
}
interface SpeechErrorEventLike {
  error?: string;
}
interface SpeechRecognitionLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechResultEventLike) => void) | null;
  onerror: ((event: SpeechErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}
type SpeechRecognitionConstructor = new () => SpeechRecognitionLike;

function getRecognitionConstructor(): SpeechRecognitionConstructor | null {
  if (typeof window === "undefined") return null;
  const candidate = window as unknown as {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  };
  return candidate.SpeechRecognition ?? candidate.webkitSpeechRecognition ?? null;
}

function subscribeNothing(): () => void {
  return () => undefined;
}

function newTurnId(): string {
  if (typeof crypto !== "undefined" && "randomUUID" in crypto) {
    return crypto.randomUUID().replace(/-/g, "").slice(0, 24);
  }
  return `turn${Date.now().toString(36)}`;
}

interface SpeakingRoomProps {
  lang: string;
  locale: "en" | "id" | "ja";
  session: SpeakingSessionDto;
  scenarioTitle: string;
  initialMessages: SpeakingMessageDto[];
  remainingTurns: number;
  ttsMode: "browser" | "deepseek" | "off";
}

export function SpeakingRoom({
  lang,
  locale,
  session,
  scenarioTitle,
  initialMessages,
  remainingTurns,
  ttsMode,
}: SpeakingRoomProps) {
  const copy = speakingCopy(locale);
  const router = useRouter();
  const { speak, cancel } = useSpeech();
  const [gender] = useSpeechGender(session.language);
  const speechLocale = toSpeechLocale(session.language);

  const [messages, setMessages] = useState<SpeakingMessageDto[]>(initialMessages);
  const [draft, setDraft] = useState("");
  const [status, setStatus] = useState<
    "idle" | "listening" | "thinking" | "speaking" | "sending"
  >("idle");
  const [streaming, setStreaming] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [turnsLeft, setTurnsLeft] = useState(remainingTurns);
  const [ending, setEnding] = useState(false);
  // Set when the server reports the session is over (time/turn limit or ended).
  const [closed, setClosed] = useState(session.status !== "active");
  // Capability is read from the browser, so it must not be part of SSR output.
  const micAvailable = useSyncExternalStore(
    subscribeNothing,
    () => getRecognitionConstructor() !== null,
    () => false,
  );

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);
  const baseTranscriptRef = useRef("");
  const endRef = useRef<HTMLDivElement | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth", block: "end" });
  }, [messages, streaming]);

  useEffect(() => {
    return () => {
      abortRef.current?.abort();
      cancel();
      recognitionRef.current?.stop();
    };
  }, [cancel]);

  const speakReply = useCallback(
    (text: string) => {
      if (ttsMode === "off") return;
      setStatus("speaking");
      const result = speak(text, speechLocale, {
        gender,
        rate: 0.95,
        onEnd: () => setStatus("idle"),
        onError: () => setStatus("idle"),
      });
      if (!result.ok) setStatus("idle");
    },
    [gender, speak, speechLocale, ttsMode],
  );

  function stopSpeaking() {
    cancel();
    setStatus("idle");
  }

  function describeMicError(code: string | undefined): string {
    switch (code) {
      case "not-allowed":
      case "service-not-allowed":
        return copy.room.micBlocked;
      case "audio-capture":
        return copy.room.micUnavailable;
      case "no-speech":
        return copy.room.micNoSpeech;
      case "network":
        return copy.room.micNetwork;
      default:
        return copy.room.micDenied;
    }
  }

  /**
   * Web Speech recognition does not reliably trigger the browser's mic prompt,
   * so we request the stream first. That also turns a `Permissions-Policy`
   * block into a concrete `NotAllowedError` instead of a vague "denied".
   */
  async function requestMicAccess(): Promise<boolean> {
    if (typeof navigator === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return true;
    }
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      for (const track of stream.getTracks()) track.stop();
      return true;
    } catch (caught) {
      const name = (caught as { name?: string })?.name ?? "";
      if (name === "NotAllowedError" || name === "SecurityError") {
        setError(copy.room.micBlocked);
      } else if (name === "NotFoundError" || name === "OverconstrainedError") {
        setError(copy.room.micUnavailable);
      } else {
        setError(copy.room.micDenied);
      }
      return false;
    }
  }

  async function startDictation() {
    const Recognition = getRecognitionConstructor();
    if (!Recognition) {
      setError(copy.room.noMic);
      return;
    }
    setError(null);
    const allowed = await requestMicAccess();
    if (!allowed) {
      setStatus("idle");
      return;
    }
    stopSpeaking();

    const recognition = new Recognition();
    recognition.lang = speechLocale;
    recognition.continuous = true;
    recognition.interimResults = true;

    baseTranscriptRef.current = draft ? `${draft.trim()} ` : "";

    recognition.onresult = (event) => {
      let finalText = "";
      let interim = "";
      for (let index = event.resultIndex; index < event.results.length; index += 1) {
        const result = event.results[index];
        if (result.isFinal) finalText += result[0].transcript;
        else interim += result[0].transcript;
      }
      if (finalText) {
        baseTranscriptRef.current += finalText;
      }
      setDraft((baseTranscriptRef.current + interim).slice(0, 500));
    };
    recognition.onerror = (event) => {
      setStatus("idle");
      const code = event?.error;
      // A learner stopping the recording is not an error.
      if (code === "aborted") return;
      setError(describeMicError(code));
    };
    recognition.onend = () => {
      setStatus("idle");
    };

    recognitionRef.current = recognition;
    try {
      recognition.start();
      setStatus("listening");
    } catch {
      setError(copy.room.micDenied);
      setStatus("idle");
    }
  }

  function stopDictation() {
    recognitionRef.current?.stop();
    recognitionRef.current = null;
    setStatus("idle");
  }

  async function sendTurn() {
    const transcript = draft.trim();
    if (!transcript) {
      setError(copy.room.emptyTranscript);
      return;
    }
    stopDictation();
    stopSpeaking();

    const clientTurnId = newTurnId();
    setError(null);
    setStatus("thinking");
    setStreaming("");
    setDraft("");

    const userMessage: SpeakingMessageDto = {
      id: `local-${clientTurnId}`,
      role: "user",
      text: transcript,
      translation: null,
      reading: null,
      coach: null,
      status: "complete",
      audioMs: null,
      createdAt: new Date().toISOString(),
    };
    setMessages((current) => [...current, userMessage]);

    const controller = new AbortController();
    abortRef.current = controller;

    try {
      const response = await fetch(
        `/api/v1/speaking/sessions/${session.id}/turns`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ clientTurnId, transcript }),
          signal: controller.signal,
        },
      );

      if (!response.ok) {
        const payload = (await response.json().catch(() => null)) as
          | { error?: { code?: string; message?: string } }
          | null;
        const code = payload?.error?.code;
        if (
          code === "SESSION_ENDED" ||
          code === "SESSION_TIME_LIMIT" ||
          code === "SESSION_TURN_LIMIT"
        ) {
          setClosed(true);
        }
        setError(payload?.error?.message ?? copy.errors.generic);
        setStatus("idle");
        setStreaming(null);
        return;
      }

      if (!response.body) {
        setError(copy.errors.generic);
        setStatus("idle");
        setStreaming(null);
        return;
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let assembled = "";
      let coach: SpeakingCoach | null = null;
      let reading: string | null = null;
      let translation: string | null = null;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        let boundary = buffer.indexOf("\n\n");
        while (boundary !== -1) {
          const frame = buffer.slice(0, boundary);
          buffer = buffer.slice(boundary + 2);

          let event = "message";
          let data = "";
          for (const line of frame.split("\n")) {
            if (line.startsWith("event:")) event = line.slice(6).trim();
            else if (line.startsWith("data:")) data += line.slice(5).trim();
          }

          if (data) {
            try {
              const parsed = JSON.parse(data) as Record<string, unknown>;
              if (event === "delta" && typeof parsed.text === "string") {
                assembled += parsed.text;
                setStreaming(assembled);
              } else if (event === "coach") {
                coach = {
                  correction: (parsed.correction ??
                    null) as SpeakingCoach["correction"],
                  newWords: (parsed.newWords ??
                    []) as SpeakingCoach["newWords"],
                  tip: (parsed.tip as string | null) ?? null,
                  level: (parsed.level as string) ?? session.level ?? "A1",
                };
                reading = (parsed.reading as string | null) ?? null;
                translation = (parsed.translation as string | null) ?? null;
              } else if (event === "error") {
                setError((parsed.message as string) ?? copy.errors.generic);
              } else if (event === "done") {
                const remaining = parsed.remaining as
                  | { turns?: number }
                  | undefined;
                if (typeof remaining?.turns === "number") {
                  setTurnsLeft(remaining.turns);
                }
              }
            } catch {
              // Ignore malformed frames.
            }
          }

          boundary = buffer.indexOf("\n\n");
        }
      }

      if (assembled) {
        setMessages((current) => [
          ...current,
          {
            id: `reply-${clientTurnId}`,
            role: "assistant",
            text: assembled,
            translation,
            reading,
            coach,
            status: "complete",
            audioMs: null,
            createdAt: new Date().toISOString(),
          },
        ]);
        speakReply(assembled);
      }
      setStreaming(null);
      setStatus((current) => (current === "speaking" ? current : "idle"));
    } catch (caught) {
      if ((caught as Error).name === "AbortError") return;
      setError(copy.errors.generic);
      setStatus("idle");
      setStreaming(null);
    } finally {
      abortRef.current = null;
    }
  }

  async function endSession() {
    setEnding(true);
    stopSpeaking();
    stopDictation();
    try {
      await fetch(`/api/v1/speaking/sessions/${session.id}/end`, {
        method: "POST",
      });
      router.push(`/${lang}/bicara/${session.id}/ringkasan`);
    } catch {
      setEnding(false);
      setError(copy.errors.generic);
    }
  }

  const statusLabel =
    status === "listening"
      ? copy.room.listening
      : status === "thinking"
        ? copy.room.thinking
        : status === "speaking"
          ? copy.room.speaking
          : copy.room.textMode;

  return (
    <div className="mx-auto flex w-full max-w-4xl flex-col gap-4 px-4 py-5 sm:px-6 lg:py-8">
      <header className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-4">
        <div className="min-w-0">
          <p className="text-[10px] font-extrabold uppercase tracking-wide text-exp-outline">
            {session.tutorName}
          </p>
          <h1 className="text-lg font-extrabold text-exp-on-surface">
            {copy.scenario[session.scenarioId]?.title ?? scenarioTitle}
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <span className="exp-pill bg-exp-container-high text-exp-on-surface">
            {session.language} · {session.level ?? "A1"}
          </span>
          <span className="text-[11px] font-extrabold text-exp-on-surface-variant">
            {turnsLeft} {copy.room.remaining}
          </span>
          <button
            type="button"
            onClick={endSession}
            disabled={ending}
            className="rounded-xl bg-exp-primary px-3 py-2 text-[11px] font-extrabold text-exp-on-primary disabled:opacity-60"
          >
            {ending ? copy.room.ending : copy.room.end}
          </button>
        </div>
      </header>

      <section
        aria-live="polite"
        aria-label="Transkrip percakapan"
        className="flex min-h-[16rem] flex-col gap-3 rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-4"
      >
        {messages.length === 0 && !streaming ? (
          <p className="text-xs font-semibold text-exp-on-surface-variant">
            {copy.room.placeholder}
          </p>
        ) : null}

        {messages.map((message) => (
          <article
            key={message.id}
            className={
              message.role === "user"
                ? "ml-auto max-w-[85%] rounded-2xl rounded-br-sm bg-exp-primary-container px-3.5 py-2.5 text-exp-on-primary-container"
                : "mr-auto max-w-[85%] rounded-2xl rounded-bl-sm bg-exp-container-low px-3.5 py-2.5 text-exp-on-surface"
            }
          >
            <p className="whitespace-pre-wrap text-sm font-semibold leading-6">
              {message.text}
            </p>
            {message.reading ? (
              <p className="mt-1 text-[11px] font-semibold text-exp-on-surface-variant">
                {message.reading}
              </p>
            ) : null}
            {message.translation ? (
              <p className="mt-1 text-[11px] font-semibold text-exp-on-surface-variant">
                {message.translation}
              </p>
            ) : null}

            {message.coach ? (
              <div className="mt-2 rounded-xl border border-exp-outline-variant bg-exp-surface-lowest p-2.5 text-exp-on-surface">
                <p className="text-[10px] font-extrabold uppercase tracking-wide text-exp-outline">
                  {copy.coach.title}
                </p>
                {message.coach.correction ? (
                  <p className="mt-1 text-[11px] font-semibold">
                    <span className="line-through decoration-exp-error/60">
                      {message.coach.correction.original}
                    </span>{" "}
                    → <span className="font-extrabold">{message.coach.correction.corrected}</span>
                  </p>
                ) : (
                  <p className="mt-1 text-[11px] font-semibold text-exp-on-surface-variant">
                    {copy.coach.none}
                  </p>
                )}
                {message.coach.correction ? (
                  <p className="text-[11px] font-semibold text-exp-on-surface-variant">
                    {message.coach.correction.explanation}
                  </p>
                ) : null}
                {message.coach.newWords.length > 0 ? (
                  <p className="mt-1 text-[11px] font-semibold">
                    {copy.coach.newWords}:{" "}
                    {message.coach.newWords
                      .map((word) => `${word.term} (${word.meaning})`)
                      .join(", ")}
                  </p>
                ) : null}
                <p className="mt-1 text-[10px] font-semibold text-exp-outline">
                  {copy.coach.practiceSignal}
                </p>
              </div>
            ) : null}

            {message.role === "assistant" && ttsMode !== "off" ? (
              <button
                type="button"
                onClick={() => speakReply(message.text)}
                className="mt-2 inline-flex items-center gap-1.5 rounded-lg px-2 py-1 text-[11px] font-extrabold text-exp-primary hover:bg-exp-container-high"
              >
                <Volume2 className="h-3.5 w-3.5" aria-hidden="true" />
                {copy.room.speaking}
              </button>
            ) : null}
          </article>
        ))}

        {streaming ? (
          <article className="mr-auto max-w-[85%] rounded-2xl rounded-bl-sm bg-exp-container-low px-3.5 py-2.5 text-exp-on-surface">
            <p className="whitespace-pre-wrap text-sm font-semibold leading-6">
              {streaming}
            </p>
          </article>
        ) : null}

        <div ref={endRef} />
      </section>

      {error ? (
        <p
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-exp-error-container px-3 py-2 text-xs font-bold text-exp-on-error-container"
        >
          <AlertCircle className="h-4 w-4" aria-hidden="true" />
          {error}
        </p>
      ) : null}

      {closed ? (
        <section className="rounded-2xl border border-exp-primary/40 bg-exp-primary-container p-4 text-exp-on-primary-container">
          <h2 className="text-sm font-extrabold">{copy.room.sessionClosedTitle}</h2>
          <p className="mt-1 text-xs font-semibold leading-5 text-exp-on-primary-container/80">
            {copy.room.sessionClosedBody}
          </p>
          <Link
            href={`/${lang}/bicara/${session.id}/ringkasan`}
            className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-exp-surface-lowest px-3 py-2 text-xs font-extrabold text-exp-primary"
          >
            {copy.room.viewRecap}
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
        </section>
      ) : null}

      <section className="rounded-2xl border border-exp-outline-variant bg-exp-surface-lowest p-3">
        <div className="flex items-center justify-between gap-2 pb-2 text-[11px] font-extrabold text-exp-on-surface-variant">
          <span>{statusLabel}</span>
          <span>{copy.room.hint}</span>
        </div>

        <div className="flex items-end gap-2">
          <button
            type="button"
            onClick={() => {
              if (status === "listening") stopDictation();
              else if (status === "speaking") stopSpeaking();
              else void startDictation();
            }}
            disabled={!micAvailable || closed}
            aria-label={status === "listening" ? copy.room.stop : copy.room.mic}
            className={`grid h-12 w-12 shrink-0 place-items-center rounded-full text-exp-on-primary ${
              status === "listening"
                ? "bg-exp-error"
                : status === "speaking"
                  ? "bg-exp-secondary"
                  : "bg-exp-primary"
            } disabled:opacity-40`}
          >
            {status === "listening" ? (
              <Square className="h-5 w-5" aria-hidden="true" />
            ) : (
              <Mic className="h-5 w-5" aria-hidden="true" />
            )}
          </button>

          <textarea
            value={draft}
            onChange={(event) => setDraft(event.target.value.slice(0, 500))}
            onKeyDown={(event) => {
              if (event.key === "Enter" && !event.shiftKey) {
                event.preventDefault();
                if (status !== "thinking") void sendTurn();
              }
            }}
            rows={2}
            disabled={closed}
            placeholder={copy.room.placeholder}
            className="min-h-[3rem] flex-1 resize-y rounded-xl border border-exp-outline-variant bg-exp-container-lowest px-3 py-2 text-sm font-semibold text-exp-on-surface outline-none focus:border-exp-primary"
          />

          <button
            type="button"
            onClick={() => void sendTurn()}
            disabled={closed || status === "thinking" || status === "sending"}
            className="inline-flex h-12 shrink-0 items-center gap-1.5 rounded-xl bg-exp-primary px-4 text-sm font-extrabold text-exp-on-primary disabled:opacity-60"
          >
            {status === "thinking" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            )}
            {status === "thinking" ? copy.room.sending : copy.room.send}
          </button>
        </div>

        {!micAvailable ? (
          <p className="mt-2 text-[11px] font-semibold text-exp-on-surface-variant">
            {copy.room.noMic}
          </p>
        ) : null}
      </section>
    </div>
  );
}
