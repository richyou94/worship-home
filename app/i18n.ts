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
  recentVideos: {
    heading: string;
    // "{title}" is replaced with the video's title when building the label.
    playAriaLabelTemplate: string;
    closeLabel: string;
    previousLabel: string;
    nextLabel: string;
    embedUnavailableMessage: string;
    watchOnYoutubeLink: string;
    // Shown instead of the grid when the playlist has no playable videos.
    openPlaylistLink: string;
    // Carousel group navigation (distinct from the in-player previousLabel/
    // nextLabel above, which switch videos rather than scrolling thumbnails).
    previousGroupLabel: string;
    nextGroupLabel: string;
  };
};

export const translations: Record<Locale, Translation> = {
  en: {
    brandName: "Worship Home",
    intro:
      "We share moments of worship from our home.\nWe hope this becomes a place where we can worship together.",
    youtubeButton: "Watch on YouTube",
    footer: "Worship Home",
    languageSwitcher: {
      label: "Language",
      en: "EN",
      ko: "한국어",
    },
    recentVideos: {
      heading: "Recent Worship Videos",
      playAriaLabelTemplate: "Play {title}",
      closeLabel: "Close",
      previousLabel: "Previous",
      nextLabel: "Next",
      embedUnavailableMessage: "This video can't be played here.",
      watchOnYoutubeLink: "Watch on YouTube",
      openPlaylistLink: "Watch the Playlist on YouTube",
      previousGroupLabel: "Previous videos",
      nextGroupLabel: "Next videos",
    },
  },
  ko: {
    brandName: "Worship Home",
    intro:
      "저희 가족이 집에서 드리는 예배를 나눕니다.\n이곳이 함께 예배드리는 공간이 되기를 소망합니다.",
    youtubeButton: "YouTube에서 예배 영상 보기",
    footer: "Worship Home",
    languageSwitcher: {
      label: "Language",
      en: "EN",
      ko: "한국어",
    },
    recentVideos: {
      heading: "최근 예배 영상",
      playAriaLabelTemplate: "{title} 재생",
      closeLabel: "닫기",
      previousLabel: "이전",
      nextLabel: "다음",
      embedUnavailableMessage: "이 영상은 여기서 재생할 수 없습니다.",
      watchOnYoutubeLink: "YouTube에서 보기",
      openPlaylistLink: "YouTube에서 재생목록 보기",
      previousGroupLabel: "이전 영상",
      nextGroupLabel: "다음 영상",
    },
  },
};
