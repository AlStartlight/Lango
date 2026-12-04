import type { ReactNode } from "react";
import { LanguageRail } from "@/components/expedition/language-rail";
import { LevelPills, type LevelPill } from "@/components/expedition/level-pills";

/**
 * Molecule: content-language rail + story-level pills + optional trailing
 * action. Used by every story surface so the selector stays one component
 * instead of five near-identical markup blocks.
 */
export function StudyFilters({
  activeLanguage,
  languageLabel,
  languageHrefFor,
  levels,
  activeTier,
  levelLabel,
  levelHrefFor,
  trailing,
  card = true,
  className = "",
}: {
  activeLanguage: string;
  languageLabel: string;
  languageHrefFor: (code: string) => string;
  levels: LevelPill[];
  activeTier: string | null;
  levelLabel: string;
  levelHrefFor: (tier: string) => string;
  trailing?: ReactNode;
  /** Wrap in an `exp-card` panel (false for pages that already have a panel). */
  card?: boolean;
  className?: string;
}) {
  return (
    <div
      className={
        card
          ? `exp-card flex flex-col gap-2 p-3.5 ${className}`
          : `flex flex-col gap-2 ${className}`
      }
    >
      <LanguageRail
        active={activeLanguage}
        label={languageLabel}
        hrefFor={languageHrefFor}
      />
      <div className="flex flex-wrap items-center justify-between gap-3">
        <LevelPills
          levels={levels}
          activeTier={activeTier}
          label={levelLabel}
          hrefFor={levelHrefFor}
        />
        {trailing ? (
          <div className="flex flex-wrap items-center gap-2">{trailing}</div>
        ) : null}
      </div>
    </div>
  );
}
