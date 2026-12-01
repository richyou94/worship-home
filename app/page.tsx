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

// The channel both language versions of the button link to. Leave it empty
// to render a disabled button if the URL ever needs to be removed.
const YOUTUBE_CHANNEL_URL = "https://www.youtube.com/@worshiphomekc";

// Splits a two-sentence copy string into lines for display, preserving the
// exact wording while keeping the existing line-break treatment.
function splitIntoLines(text: string): string[] {
  const sentences = text.split(". ");
  return sentences.map((sentence, index) =>
    index < sentences.length - 1 ? `${sentence}.` : sentence,
  );
}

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
      className="absolute right-4 top-3 z-20 flex items-center gap-1 rounded-full border border-foreground/15 bg-background/90 p-1 text-xs font-medium shadow-sm backdrop-blur-sm sm:right-6 sm:top-6"
    >
      {locales.map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={locale === option}
          onClick={() => onChange(option)}
          className={`rounded-full px-2.5 py-1 transition-colors ${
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

export default function Home() {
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

      <header>
        {/* The artwork already spells out the channel name, so the visible
            page heading stays hidden for screen readers only. */}
        <h1 className="sr-only">{t.brandName}</h1>

        {/* Desktop / tablet: shallow wide banner, capped at its native width
            so the matching off-white background blends in on larger screens. */}
        <div className="mx-auto hidden w-full max-w-3xl sm:block">
          <Image
            src="/brand/worship-home-banner.jpg"
            alt=""
            width={1365}
            height={768}
            priority
            sizes="(min-width: 768px) 768px, 100vw"
            className="h-auto w-full"
          />
        </div>

        {/* Mobile: square logo mark, sized to leave room for the
            introduction and button on a single, comfortable screen. */}
        <div className="flex justify-center px-6 pt-12 sm:hidden">
          <Image
            src="/brand/worship-home-profile.png"
            alt=""
            width={768}
            height={768}
            priority
            sizes="160px"
            className="h-auto w-36"
          />
        </div>
      </header>

      <main className="flex flex-1 flex-col items-center px-6 pb-20 pt-8 sm:pt-10">
        <p className="max-w-xs text-center text-base leading-8 text-foreground sm:max-w-sm sm:text-lg sm:leading-9">
          {splitIntoLines(t.intro).map((line, index, lines) => (
            <span key={index}>
              {line}
              {index < lines.length - 1 && <br />}
            </span>
          ))}
        </p>

        <div className="mt-10 sm:mt-12">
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

        {/* Add a "Recent Worship Videos" section here. */}
      </main>

      <footer className="px-6 pb-8 text-center text-xs tracking-wide text-foreground/60">
        {t.footer}
      </footer>
    </div>
  );
}
