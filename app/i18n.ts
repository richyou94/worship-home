// Translated strings for the homepage, kept together so more sections can be
// added later without hunting through markup for copy.

export type Locale = "en" | "ko";

export const locales: readonly Locale[] = ["en", "ko"];

// First-time visitors always see English, regardless of browser language.
export const defaultLocale: Locale = "en";

// localStorage key used to remember a returning visitor's chosen language.
export const localeStorageKey = "worship-home-locale";

export function isLocale(value: string | null): value is Locale {
  return value === "en" || value === "ko";
}

// A tiny external store around localStorage so the saved locale can be read
// with useSyncExternalStore (safe to hydrate, no setState-in-effect needed).
// The native "storage" event only fires in other tabs, so same-tab writes
// notify subscribers manually via notifyLocaleListeners.
type LocaleListener = () => void;
const localeListeners = new Set<LocaleListener>();

export function subscribeToLocale(callback: LocaleListener): () => void {
  window.addEventListener("storage", callback);
  localeListeners.add(callback);
  return () => {
    window.removeEventListener("storage", callback);
    localeListeners.delete(callback);
  };
}

export function getStoredLocaleSnapshot(): Locale {
  const saved = window.localStorage.getItem(localeStorageKey);
  return isLocale(saved) ? saved : defaultLocale;
}

export function getServerLocaleSnapshot(): Locale {
  return defaultLocale;
}

export function setStoredLocale(locale: Locale): void {
  window.localStorage.setItem(localeStorageKey, locale);
  localeListeners.forEach((listener) => listener());
}

type Translation = {
  brandName: string;
  intro: string;
  youtubeButton: string;
  footer: string;
  languageSwitcher: {
    label: string;
    en: string;
    ko: string;
  };
};

export const translations: Record<Locale, Translation> = {
  en: {
    brandName: "Worship Home",
    intro:
      "We share moments of worship from our home. We hope this becomes a place where we can worship together.",
    youtubeButton: "Watch on YouTube",
    footer: "Worship Home",
    languageSwitcher: {
      label: "Language",
      en: "EN",
      ko: "한국어",
    },
  },
  ko: {
    brandName: "Worship Home",
    intro:
      "저희 가족이 집에서 드리는 예배를 나눕니다. 이곳이 함께 예배드리는 공간이 되기를 소망합니다.",
    youtubeButton: "YouTube에서 예배 영상 보기",
    footer: "Worship Home",
    languageSwitcher: {
      label: "Language",
      en: "EN",
      ko: "한국어",
    },
  },
};
