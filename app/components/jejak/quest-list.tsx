"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { Check, Gift, Sparkles } from "lucide-react";
import type { JejakQuest } from "@/lib/jejak/progress";
import type { JejakCopy } from "./copy";

const QUEST_META = {
  scene: { title: "questScene", body: "questSceneBody" },
  correct: { title: "questCorrect", body: "questCorrectBody" },
  review: { title: "questReview", body: "questReviewBody" },
} as const;

export function JejakQuestList({
  quests,
  copy,
}: {
  quests: JejakQuest[];
  copy: JejakCopy;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState<string | null>(null);

  const claim = async (key: JejakQuest["key"]) => {
    setBusy(key);
    setError(null);
    try {
      const response = await fetch("/api/v1/jejak/quests/claim", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ key }),
      });
      const payload = await response.json().catch(() => null);
      if (!response.ok || !payload?.data) {
        throw new Error(payload?.error?.message ?? "Belum bisa mengklaim.");
      }
      startTransition(() => router.refresh());
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Belum bisa mengklaim.");
    } finally {
      setBusy(null);
    }
  };

  return (
    <div className="exp-card p-4 sm:p-5">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="flex items-center gap-2 text-[16px] font-extrabold">
            <Sparkles className="h-4 w-4 text-exp-secondary" aria-hidden="true" />
            {copy.dailyQuests}
          </h2>
          <p className="mt-1 text-[11px] font-semibold text-exp-on-surface-variant">
            {copy.heartRegen}
          </p>
        </div>
        <span className="exp-pill bg-exp-secondary-fixed text-exp-secondary">
          {quests.filter((quest) => quest.done).length}/{quests.length}
        </span>
      </div>

      <div className="mt-4 flex flex-col gap-2.5">
        {quests.map((quest) => {
          const meta = QUEST_META[quest.key];
          const percent = Math.min(
            100,
            Math.round((quest.current / Math.max(1, quest.target)) * 100),
          );
          return (
            <div
              key={quest.key}
              className={`rounded-xl border px-3 py-3 ${
                quest.claimed
                  ? "border-exp-primary/20 bg-exp-primary-fixed/20"
                  : "border-exp-container-high bg-exp-surface-lowest"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[12px] font-extrabold leading-tight">
                    {copy[meta.title]}
                  </p>
                  <p className="mt-0.5 text-[10px] font-semibold leading-snug text-exp-on-surface-variant">
                    {copy[meta.body]}
                  </p>
                </div>
                <span className="flex shrink-0 items-center gap-1 rounded-full bg-exp-secondary-fixed px-2 py-1 text-[9px] font-extrabold text-exp-secondary">
                  <Gift className="h-3 w-3" aria-hidden="true" />
                  {quest.rewardXp} XP
                </span>
              </div>
              <div className="mt-2 flex items-center gap-2">
                <div className="exp-progress flex-1">
                  <span
                    className={quest.done ? "bg-exp-primary" : ""}
                    style={{ width: `${percent}%` }}
                  />
                </div>
                <span className="text-[10px] font-extrabold text-exp-on-surface-variant">
                  {quest.current}/{quest.target}
                </span>
                {quest.claimed ? (
                  <span className="flex items-center gap-1 rounded-full bg-exp-primary px-2.5 py-1 text-[9px] font-extrabold text-exp-on-primary">
                    <Check className="h-3 w-3" aria-hidden="true" />
                    {copy.claimed}
                  </span>
                ) : (
                  <button
                    type="button"
                    disabled={!quest.done || busy === quest.key || isPending}
                    onClick={() => void claim(quest.key)}
                    className="exp-btn exp-btn-primary min-h-8 px-2.5 py-1 text-[10px] disabled:cursor-not-allowed disabled:opacity-45"
                  >
                    {busy === quest.key ? "…" : copy.claim}
                  </button>
                )}
              </div>
            </div>
          );
        })}
      </div>
      {error ? (
        <p className="mt-2 text-[11px] font-semibold text-exp-error" role="alert">
          {error}
        </p>
      ) : null}
    </div>
  );
}
