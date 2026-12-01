"use client";

import { useEffect, useSyncExternalStore } from "react";
import Image from "next/image";
import {
  getServerLocaleSnapshot,
  getStoredLocaleSnapshot,
  locales,
  setStoredLocale,
  subscribeToLocale,
  translations,
  type Locale,
} from "./i18n";
import RecentWorshipVideos from "./RecentWorshipVideos";
import type { RecentVideo } from "./videos";

// The channel both language versions of the button link to. Leave it empty
// to render a disabled button if the URL ever needs to be removed.
const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@worshiphomekc";

function LanguageSwitcher({
  locale,
  onChange,
}: {
  locale: Locale;
  onChange: (locale: Locale) => void;
}) {
  const t = translations[locale].languageSwitcher;

  return (
    <div
      role="group"
      aria-label={t.label}
      className="absolute right-4 top-4 z-20 flex items-center gap-1 rounded-full border border-foreground/15 bg-background/90 p-1 shadow-sm backdrop-blur-sm sm:right-6 sm:top-6"
    >
      {locales.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={locale === option}
          onClick={() => onChange(option)}
          className={`min-w-11 rounded-full px-3 py-2 text-sm font-medium transition-colors ${
            locale === option
              ? "bg-foreground text-background"
              : "text-foreground/60 hover:text-foreground"
          }`}
        >
          {t[option]}
        </button>
      ))}
    </div>
  );
}

// A single gentle wave, reused (mirrored) at opposite corners of the hero.
// Subtle and colored from the page's own foreground token, so it reads as
// part of the background rather than a separate decorative image.
function DecorativeCurve({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 220 90"
      fill="none"
      aria-hidden="true"
      className={`text-foreground/10 ${className ?? ""}`}
    >
      <path
        d="M4 68C64 8 116 118 216 22"
        stroke="currentColor"
        strokeWidth={3}
        strokeLinecap="round"
      />
    </svg>
  );
}

export default function HomeClient({
  recentVideos,
  playlistUrl,
}: {
  /** Videos fetched server-side from the YouTube playlist (empty on failure). */
  recentVideos: RecentVideo[];
  /** Fallback link shown when there are no playable videos. */
  playlistUrl: string;
}) {
  // Reads the visitor's saved language from localStorage. The server (and
  // the client's first hydration pass) always see English, matching the
  // "English by default" requirement; useSyncExternalStore then safely picks
  // up a returning visitor's saved choice without a hydration mismatch.
  const locale = useSyncExternalStore(
    subscribeToLocale,
    getStoredLocaleSnapshot,
    getServerLocaleSnapshot,
  );

  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);

  function handleLocaleChange(next: Locale) {
    setStoredLocale(next);
  }

  const t = translations[locale];
  const hasYoutubeUrl = YOUTUBE_CHANNEL_URL.length > 0;

  return (
    <div className="relative flex flex-1 flex-col">
      <LanguageSwitcher locale={locale} onChange={handleLocaleChange} />

      <header className="relative isolate overflow-hidden">
        {/* The artwork already spells out the channel name, so the visible
            page heading stays hidden for screen readers only. */}
        <h1 className="sr-only">{t.brandName}</h1>

        {/* Subtle, page-colored curves — decoration only, never a visible box. */}
        <DecorativeCurve className="absolute -right-4 top-2 w-32 sm:right-2 sm:top-6 sm:w-44" />
        <DecorativeCurve className="absolute -left-4 bottom-0 w-32 rotate-180 sm:left-2 sm:w-44" />

        {/* A single transparent logo mark (symbol + lettering) centered
            directly on the page background at every breakpoint — no
            container, border, or fill behind it. */}
        <div className="flex justify-center px-6 pt-16 sm:pt-20">
          <Image
            src="/brand/worship-home-logo.png"
            alt=""
            width={601}
            height={361}
            priority
            sizes="(min-width: 640px) 320px, 220px"
            className="h-auto w-56 sm:w-80"
          />
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 pb-20 pt-6 sm:pt-8">
        <p className="whitespace-pre-line max-w-sm text-center text-base leading-8 text-foreground sm:max-w-md sm:text-lg sm:leading-9">
          {t.intro}
        </p>

        <div className="mt-6 sm:mt-8">
          {hasYoutubeUrl ? (
            <a
              href={YOUTUBE_CHANNEL_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center rounded-full bg-foreground px-8 py-3.5 text-base font-medium text-background transition-colors hover:bg-foreground/90"
            >
              {t.youtubeButton}
            </a>
          ) : (
            <button
              type="button"
              disabled
              aria-disabled="true"
              className="inline-flex cursor-not-allowed items-center justify-center rounded-full bg-foreground/40 px-8 py-3.5 text-base font-medium text-background"
            >
              {t.youtubeButton}
            </button>
          )}
        </div>

        <RecentWorshipVideos locale={locale} videos={recentVideos} playlistUrl={playlistUrl} />
      </main>

      <footer className="px-6 pb-8 text-center text-xs tracking-wide text-foreground/60">
        {t.footer}
      </footer>
    </div>
  );
}
