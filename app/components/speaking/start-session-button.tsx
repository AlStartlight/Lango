"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { ArrowRight, Loader2 } from "lucide-react";

/**
 * Creates a session, then navigates into the room. Kept as a small client
 * component so the hub itself stays a server component.
 */
export function StartSessionButton({
  lang,
  scenarioId,
  language,
  label,
  variant = "primary",
}: {
  lang: string;
  scenarioId: string;
  language: string;
  label: string;
  variant?: "primary" | "ghost";
}) {
  const router = useRouter();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  async function start() {
    setError(null);
    try {
      const response = await fetch("/api/v1/speaking/sessions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ scenarioId, language, locale: lang }),
      });
      const payload = (await response.json()) as {
        success: boolean;
        data?: { session: { id: string } };
        error?: { message: string };
      };
      if (!response.ok || !payload.success || !payload.data) {
        setError(payload.error?.message ?? "Gagal memulai sesi.");
        return;
      }
      const id = payload.data.session.id;
      startTransition(() => {
        router.push(`/${lang}/bicara/${id}`);
      });
    } catch {
      setError("Koneksi gagal. Coba lagi.");
    }
  }

  const disabled = pending;

  return (
    <div className="flex flex-col items-start gap-1">
      <button
        type="button"
        onClick={start}
        disabled={disabled}
        className={
          variant === "primary"
            ? "exp-btn inline-flex items-center gap-2 rounded-xl bg-exp-primary px-4 py-2.5 text-sm font-extrabold text-exp-on-primary shadow-[0_3px_0_var(--exp-on-primary-fixed-variant)] disabled:opacity-60"
            : "inline-flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-extrabold text-exp-primary hover:bg-exp-container-high disabled:opacity-60"
        }
      >
        {pending ? (
          <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
        ) : null}
        {label}
        {!pending ? <ArrowRight className="h-4 w-4" aria-hidden="true" /> : null}
      </button>
      {error ? (
        <p className="text-[11px] font-bold text-exp-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
