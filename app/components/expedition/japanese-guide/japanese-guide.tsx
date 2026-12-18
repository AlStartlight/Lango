"use client";

import { usePathname } from "next/navigation";
import { useState } from "react";
import { BookOpen, Lightbulb, X } from "lucide-react";
import {
  Dialog,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JAPANESE_GUIDE } from "./guide-content";
import {
  guideCopy,
  localize,
  resolveGuideLocale,
  type JapaneseGuideCopy,
} from "./guide-copy";
import {
  GUIDE_TABS,
  type CounterEntry,
  type GuideExample,
  type GuideLocale,
  type GuideTab,
  type GuideTabContent,
  type KanaChart,
  type KanjiEntry,
  type ParagraphSample,
  type ParticleEntry,
} from "./guide-types";

interface JapaneseGuideProps {
  locale: string;
  raised?: boolean;
}

function suggestedTabFromPath(pathname: string): GuideTab {
  const section = pathname.split("/").filter(Boolean)[1];
  if (section === "jejak") return "kanji";
  if (section === "reader" || section === "stories") return "paragraph";
  if (section === "bicara" || section === "visa-kerja") return "sentence";
  if (section === "vault") return "vocabulary";
  if (section === "practice" || section === "learn") return "grammar";
  return "hiragana";
}

function isGuideTab(value: unknown): value is GuideTab {
  return typeof value === "string" && (GUIDE_TABS as readonly string[]).includes(value);
}

function ExampleBlock({
  japanese,
  reading,
  romaji,
  translation,
  locale,
}: {
  japanese: string;
  reading?: string;
  romaji: string;
  translation: GuideExample["translation"];
  locale: GuideLocale;
}) {
  return (
    <div className="rounded-xl bg-exp-surface-low p-3">
      <p lang="ja" className="script-jpan text-[15px] font-bold leading-7">
        {japanese}
      </p>
      {reading && (
        <p lang="ja" className="script-jpan text-xs leading-6 text-exp-on-surface-muted">
          {reading}
        </p>
      )}
      <p className="mt-1 text-xs font-bold italic text-exp-tertiary">{romaji}</p>
      <p className="mt-1 text-xs leading-5 text-exp-on-surface-variant">
        {localize(translation, locale)}
      </p>
    </div>
  );
}

function GuideCard({
  card,
  locale,
  copy,
}: {
  card: GuideTabContent["cards"][number];
  locale: GuideLocale;
  copy: JapaneseGuideCopy;
}) {
  return (
    <section className="exp-card p-4 sm:p-5">
      <h3 className="text-[15px] font-extrabold leading-6 text-exp-on-surface">
        {localize(card.title, locale)}
      </h3>

      {card.formula && (
        <p className="script-jpan mt-3 inline-flex max-w-full rounded-xl bg-exp-container px-3 py-2 text-xs font-extrabold leading-5 text-exp-primary">
          {card.formula}
        </p>
      )}

      <p className="mt-3 text-sm leading-7 text-exp-on-surface-variant">
        {localize(card.body, locale)}
      </p>

      {card.bullets && (
        <ul className="mt-3 list-disc space-y-2 pl-5 text-sm leading-6 text-exp-on-surface-variant">
          {card.bullets.map((bullet, index) => (
            <li key={`${card.id}-bullet-${index}`}>{localize(bullet, locale)}</li>
          ))}
        </ul>
      )}

      {card.examples && (
        <div className="mt-4 border-t border-exp-container-high pt-3">
          <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-exp-outline">
            {copy.examplesLabel}
          </p>
          <div className="mt-2 grid gap-2">
            {card.examples.map((example, index) => (
              <ExampleBlock
                key={`${card.id}-example-${index}`}
                japanese={example.japanese}
                reading={example.reading}
                romaji={example.romaji}
                translation={example.translation}
                locale={locale}
              />
            ))}
          </div>
        </div>
      )}

      {card.tip && (
        <p className="mt-4 flex gap-2 rounded-xl bg-exp-surface-low p-3 text-xs leading-6 text-exp-on-surface-variant">
          <Lightbulb
            className="mt-0.5 h-4 w-4 shrink-0 text-exp-secondary"
            aria-hidden="true"
          />
          <span>
            <strong className="font-extrabold text-exp-on-surface">
              {copy.tipLabel}:
            </strong>{" "}
            {localize(card.tip, locale)}
          </span>
        </p>
      )}
    </section>
  );
}

function KanaChartCard({
  chart,
  locale,
}: {
  chart: KanaChart;
  locale: GuideLocale;
}) {
  return (
    <section className="exp-card p-4 sm:p-5">
      <h3 className="text-[15px] font-extrabold leading-6">
        {localize(chart.title, locale)}
      </h3>
      <p className="mt-2 text-xs leading-6 text-exp-on-surface-variant">
        {localize(chart.description, locale)}
      </p>

      <div className="mt-3 flex flex-col gap-1.5">
        {chart.rows.map((row) => (
          <div
            key={localize(row.label, "en")}
            className="grid grid-cols-[2.5rem_repeat(5,minmax(0,1fr))] gap-1.5"
          >
            <span className="flex items-center text-[10px] font-extrabold uppercase tracking-wide text-exp-outline">
              {localize(row.label, locale)}
            </span>
            {row.cells.map((cell) => (
              <span
                key={`${row.label.en}-${cell.kana}`}
                className="rounded-xl bg-exp-surface-low px-1 py-1.5 text-center sm:py-2"
              >
                <span
                  lang="ja"
                  className="script-jpan block text-lg font-extrabold leading-7"
                >
                  {cell.kana}
                </span>
                <span className="block text-[10px] font-bold text-exp-on-surface-muted">
                  {cell.romaji}
                </span>
              </span>
            ))}
          </div>
        ))}
      </div>
    </section>
  );
}

function KanjiGrid({
  entries,
  locale,
  copy,
}: {
  entries: KanjiEntry[];
  locale: GuideLocale;
  copy: JapaneseGuideCopy;
}) {
  return (
    <section>
      <h3 className="text-[15px] font-extrabold leading-6">
        {copy.commonKanjiTitle}
      </h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {entries.map((entry) => (
          <article key={entry.character} className="exp-card p-4">
            <div className="flex items-center gap-3">
              <span
                lang="ja"
                className="script-jpan grid h-12 w-12 shrink-0 place-items-center rounded-xl bg-exp-container text-2xl font-extrabold text-exp-primary"
              >
                {entry.character}
              </span>
              <span className="text-sm font-extrabold leading-5">
                {localize(entry.meaning, locale)}
              </span>
            </div>

            <dl className="mt-3 grid grid-cols-2 gap-2 text-[11px]">
              <div>
                <dt className="font-extrabold uppercase tracking-wide text-exp-outline">
                  {copy.onyomiLabel}
                </dt>
                <dd lang="ja" className="script-jpan mt-1 font-bold">
                  {entry.onyomi}
                </dd>
              </div>
              <div>
                <dt className="font-extrabold uppercase tracking-wide text-exp-outline">
                  {copy.kunyomiLabel}
                </dt>
                <dd lang="ja" className="script-jpan mt-1 font-bold">
                  {entry.kunyomi}
                </dd>
              </div>
            </dl>

            <div className="mt-3 rounded-xl bg-exp-surface-low p-3">
              <p lang="ja" className="script-jpan text-sm font-bold leading-6">
                {entry.example}
              </p>
              <p lang="ja" className="script-jpan text-[11px] leading-5 text-exp-on-surface-muted">
                {entry.exampleReading}
              </p>
              <p className="mt-1 text-[11px] font-bold italic text-exp-tertiary">
                {entry.exampleRomaji}
              </p>
              <p className="mt-1 text-xs leading-5 text-exp-on-surface-variant">
                {localize(entry.exampleTranslation, locale)}
              </p>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function CounterGrid({
  entries,
  locale,
  copy,
}: {
  entries: CounterEntry[];
  locale: GuideLocale;
  copy: JapaneseGuideCopy;
}) {
  return (
    <section>
      <h3 className="text-[15px] font-extrabold leading-6">{copy.countersTitle}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {entries.map((entry) => (
          <article key={entry.counter} className="exp-card p-4">
            <div className="flex items-baseline gap-2">
              <span lang="ja" className="script-jpan text-2xl font-extrabold">
                {entry.counter}
              </span>
              <span className="script-jpan text-xs font-bold text-exp-on-surface-muted">
                {entry.reading}
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-exp-on-surface-variant">
              {localize(entry.usage, locale)}
            </p>
            <div className="mt-2">
              <ExampleBlock
                japanese={entry.example}
                reading={entry.exampleReading}
                romaji={entry.exampleRomaji}
                translation={entry.exampleTranslation}
                locale={locale}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ParticleGrid({
  entries,
  locale,
  copy,
}: {
  entries: ParticleEntry[];
  locale: GuideLocale;
  copy: JapaneseGuideCopy;
}) {
  return (
    <section>
      <h3 className="text-[15px] font-extrabold leading-6">{copy.particlesTitle}</h3>
      <div className="mt-3 grid gap-3 sm:grid-cols-2">
        {entries.map((entry) => (
          <article key={entry.particle} className="exp-card p-4">
            <div className="flex items-baseline gap-2">
              <span lang="ja" className="script-jpan text-2xl font-extrabold">
                {entry.particle}
              </span>
              <span className="text-xs font-extrabold text-exp-tertiary">
                {entry.reading}
              </span>
            </div>
            <p className="mt-1 text-xs leading-5 text-exp-on-surface-variant">
              {localize(entry.usage, locale)}
            </p>
            <div className="mt-2">
              <ExampleBlock
                japanese={entry.example}
                reading={entry.exampleReading}
                romaji={entry.exampleRomaji}
                translation={entry.exampleTranslation}
                locale={locale}
              />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function ParagraphCard({
  sample,
  locale,
  copy,
}: {
  sample: ParagraphSample;
  locale: GuideLocale;
  copy: JapaneseGuideCopy;
}) {
  return (
    <section className="exp-card p-4 sm:p-5">
      <h3 className="text-[15px] font-extrabold leading-6">
        {localize(sample.title, locale)}
      </h3>
      <p lang="ja" className="script-jpan mt-3 text-base font-bold leading-8">
        {sample.japanese}
      </p>
      <p lang="ja" className="script-jpan mt-2 text-xs leading-6 text-exp-on-surface-muted">
        {sample.reading}
      </p>
      <p className="mt-2 text-xs font-bold italic leading-5 text-exp-tertiary">
        {sample.romaji}
      </p>
      <p className="mt-3 text-sm leading-7 text-exp-on-surface-variant">
        {localize(sample.translation, locale)}
      </p>

      <div className="mt-4 border-t border-exp-container-high pt-3">
        <p className="text-[10px] font-extrabold uppercase tracking-[0.16em] text-exp-outline">
          {copy.noteLabel}
        </p>
        <div className="mt-2 grid gap-2 sm:grid-cols-2">
          {sample.notes.map((note, index) => (
            <div key={`${sample.title.en}-note-${index}`} className="rounded-xl bg-exp-surface-low p-3">
              <p className="text-[10px] font-extrabold uppercase tracking-wide text-exp-secondary">
                {localize(note.label, locale)}
              </p>
              <p className="mt-1 text-xs leading-5 text-exp-on-surface-variant">
                {localize(note.text, locale)}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}

function GuidePanel({
  tab,
  locale,
  copy,
}: {
  tab: GuideTabContent;
  locale: GuideLocale;
  copy: JapaneseGuideCopy;
}) {
  return (
    <article className="flex flex-col gap-4">
      <header>
        <h2 className="text-xl font-extrabold leading-7">
          {localize(tab.title, locale)}
        </h2>
        <p className="mt-2 max-w-3xl text-[15px] leading-7 text-exp-on-surface-variant">
          {localize(tab.intro, locale)}
        </p>
      </header>

      {tab.kana?.map((chart) => (
        <KanaChartCard key={chart.id} chart={chart} locale={locale} />
      ))}

      {tab.cards.map((card) => (
        <GuideCard key={card.id} card={card} locale={locale} copy={copy} />
      ))}

      {tab.kanji && <KanjiGrid entries={tab.kanji} locale={locale} copy={copy} />}
      {tab.counters && (
        <CounterGrid entries={tab.counters} locale={locale} copy={copy} />
      )}
      {tab.particles && (
        <ParticleGrid entries={tab.particles} locale={locale} copy={copy} />
      )}
      {tab.paragraph && (
        <ParagraphCard sample={tab.paragraph} locale={locale} copy={copy} />
      )}
    </article>
  );
}

export function JapaneseGuide({ locale, raised = false }: JapaneseGuideProps) {
  const pathname = usePathname();
  const guideLocale = resolveGuideLocale(locale);
  const copy = guideCopy(guideLocale);
  const [open, setOpen] = useState(false);
  const [tab, setTab] = useState<GuideTab>(() => suggestedTabFromPath(pathname));

  return (
    <Dialog
      open={open}
      onOpenChange={(nextOpen) => {
        if (nextOpen) setTab(suggestedTabFromPath(pathname));
        setOpen(nextOpen);
      }}
    >
      <DialogTrigger
        type="button"
        aria-label={copy.triggerAria}
        style={{
          bottom: raised
            ? "calc(5.5rem + env(safe-area-inset-bottom))"
            : "calc(1rem + env(safe-area-inset-bottom))",
        }}
        className="fixed left-4 z-[45] inline-flex min-h-11 items-center gap-2 rounded-full border border-exp-container-high bg-exp-surface-lowest px-4 text-xs font-extrabold text-exp-primary shadow-[0_14px_30px_-14px_rgba(17,28,45,0.55)] transition-colors hover:bg-exp-container focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-exp-tertiary-container/50 lg:left-[19rem]"
      >
        <BookOpen className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">{copy.trigger}</span>
        <span className="sm:hidden">{copy.triggerShort}</span>
      </DialogTrigger>

      <DialogContent
        showCloseButton={false}
        overlayClassName="z-[80] bg-exp-inverse-surface/45 backdrop-blur-sm"
        className="fixed left-1/2 top-1/2 z-[90] grid h-[min(54rem,calc(100dvh-2rem))] w-[min(66rem,calc(100vw-2rem))] max-w-[calc(100vw-2rem)] -translate-x-1/2 -translate-y-1/2 grid-cols-1 grid-rows-[auto_minmax(0,1fr)] gap-0 overflow-hidden rounded-3xl border border-exp-container-high bg-exp-surface-lowest p-0 text-left text-exp-on-surface shadow-2xl outline-none sm:max-w-6xl"
      >
        <header className="flex min-w-0 items-start justify-between gap-4 border-b border-exp-container-high bg-exp-surface-low px-4 py-4 sm:px-6">
          <div className="flex min-w-0 items-start gap-3">
            <span className="grid h-11 w-11 shrink-0 place-items-center rounded-2xl bg-exp-primary-container text-exp-on-primary-container shadow-[0_3px_0_var(--exp-primary)]">
              <BookOpen className="h-5 w-5" aria-hidden="true" />
            </span>
            <div className="min-w-0">
              <DialogTitle className="text-lg font-extrabold leading-6 text-exp-on-surface sm:text-xl">
                {copy.title}
              </DialogTitle>
              <DialogDescription className="mt-1 text-xs leading-5 text-exp-on-surface-variant sm:text-sm">
                {copy.subtitle}
              </DialogDescription>
            </div>
          </div>
          <DialogClose
            aria-label={copy.close}
            className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-exp-container text-exp-on-surface-variant transition-colors hover:bg-exp-container-high focus-visible:outline-none focus-visible:ring-4 focus-visible:ring-exp-tertiary-container/50"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </DialogClose>
        </header>

        <Tabs
          value={tab}
          onValueChange={(value) => {
            if (isGuideTab(value)) setTab(value);
          }}
          className="flex min-h-0 min-w-0 flex-1 flex-col gap-0"
        >
          <div className="min-w-0 border-b border-exp-container-high px-4 py-3 sm:px-6">
            <TabsList
              aria-label={copy.tabListLabel}
              className="flex h-auto w-full max-w-full justify-start gap-1 overflow-x-auto rounded-2xl bg-exp-container p-1 exp-scroll-hide"
            >
              {GUIDE_TABS.map((id) => (
                <TabsTrigger
                  key={id}
                  value={id}
                  className="min-h-10 shrink-0 rounded-xl px-3 text-xs font-extrabold text-exp-on-surface-variant data-active:bg-exp-surface-lowest data-active:text-exp-primary"
                >
                  {localize(JAPANESE_GUIDE.tabs[id].title, guideLocale)}
                </TabsTrigger>
              ))}
            </TabsList>
          </div>

          {GUIDE_TABS.map((id) => (
            <TabsContent
              key={id}
              value={id}
              className="min-h-0 overflow-y-auto p-4 sm:p-6"
            >
              <GuidePanel
                tab={JAPANESE_GUIDE.tabs[id]}
                locale={guideLocale}
                copy={copy}
              />
            </TabsContent>
          ))}
        </Tabs>
      </DialogContent>
    </Dialog>
  );
}
