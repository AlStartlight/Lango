"use client";

import type { ContentLanguage } from "@/lib/i18n/locales";
import { GrammarProvider } from "./module-context";
import { GrammarModule } from "./grammar-module";

/**
 * Grammar provider + module are loaded together as a lazy chunk. Keeping the
 * provider here (instead of around the whole Survival workspace) stops the
 * ~1 MB grammar dataset from being shipped on every camp/number-name visit.
 */
export default function GrammarExperience({ lang }: { lang: ContentLanguage }) {
  return (
    <GrammarProvider>
      <GrammarModule lang={lang} />
    </GrammarProvider>
  );
}
