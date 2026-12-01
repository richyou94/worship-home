"use client";

import { useEffect, useId, useRef, useState } from "react";
import { translations, type Locale } from "./i18n";
import type { RecentVideo } from "./videos";

// --- Minimal YouTube IFrame Player API types & loader -----------------------
// Only the subset of the API this component actually uses. No API key is
// needed for embedding/playing videos (a key is only required server-side,
// for the separate YouTube Data API call that builds this video list).

type YTPlayerInstance = {
  destroy: () => void;
};

type YTPlayerOptions = {
  videoId: string;
  playerVars?: Record<string, number | string>;
  events?: {
    onError?: (event: { data: number }) => void;
  };
};

type YTNamespace = {
  Player: new (
    container: HTMLElement,
    options: YTPlayerOptions,
  ) => YTPlayerInstance;
};

declare global {
  interface Window {
    YT?: YTNamespace;
    onYouTubeIframeAPIReady?: () => void;
  }
}

let youtubeApiPromise: Promise<YTNamespace> | null = null;

// Loads the YouTube IFrame API script once, on first use (i.e. the first
// time a visitor opens the modal), and reuses the same promise afterwards.
function loadYouTubeIframeApi(): Promise<YTNamespace> {
  if (window.YT?.Player) {
    return Promise.resolve(window.YT);
  }
  if (!youtubeApiPromise) {
    youtubeApiPromise = new Promise((resolve) => {
      const previousReady = window.onYouTubeIframeAPIReady;
      window.onYouTubeIframeAPIReady = () => {
        previousReady?.();
        resolve(window.YT as YTNamespace);
      };
      const script = document.createElement("script");
      script.src = "https://www.youtube.com/iframe_api";
      script.async = true;
      document.head.appendChild(script);
    });
  }
  return youtubeApiPromise;
}

function defaultThumbnailUrl(video: RecentVideo): string {
  return video.thumbnailUrl ?? `https://i.ytimg.com/vi/${video.id}/hqdefault.jpg`;
}

function PlayIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-3.5 w-3.5 translate-x-0.5">
      <path d="M8 5.5v13l11-6.5-11-6.5Z" fill="currentColor" />
    </svg>
  );
}

function ChevronIcon({ direction }: { direction: "left" | "right" }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d={direction === "left" ? "M15 6l-6 6 6 6" : "M9 6l6 6-6 6"}
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function CloseIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" className="h-4 w-4">
      <path
        d="M6 6l12 12M18 6L6 18"
        fill="none"
        stroke="currentColor"
        strokeWidth={2}
        strokeLinecap="round"
      />
    </svg>
  );
}

function VideoModal({
  video,
  index,
  total,
  labels,
  onClose,
  onPrevious,
  onNext,
}: {
  video: RecentVideo;
  index: number;
  total: number;
  labels: (typeof translations)[Locale]["recentVideos"];
  onClose: () => void;
  onPrevious: () => void;
  onNext: () => void;
}) {
  const titleId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const playerWrapperRef = useRef<HTMLDivElement>(null);
  const playerRef = useRef<YTPlayerInstance | null>(null);
  const [embedFailed, setEmbedFailed] = useState(false);

  // Load the player only now that the modal is open, and tear it down
  // (stopping playback) whenever the video changes or the modal closes.
  // (The parent remounts this component via a `key` per video, so local
  // state like `embedFailed` naturally resets without an extra effect.)
  useEffect(() => {
    let cancelled = false;

    // Create a plain DOM node that React never touches again after mounting
    // it, since the YouTube API replaces it in place with its own <iframe>.
    const mountNode = document.createElement("div");
    mountNode.className = "h-full w-full";
    playerWrapperRef.current?.appendChild(mountNode);

    loadYouTubeIframeApi().then((YT) => {
      if (cancelled) return;
      playerRef.current = new YT.Player(mountNode, {
        videoId: video.id,
        playerVars: { autoplay: 1, rel: 0 },
        events: {
          onError: () => setEmbedFailed(true),
        },
      });
    });

    return () => {
      cancelled = true;
      playerRef.current?.destroy();
      playerRef.current = null;
      mountNode.remove();
    };
  }, [video.id]);

  // Escape to dismiss, plus a simple focus trap while the modal is open.
  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.key === "Escape") {
        event.preventDefault();
        onClose();
        return;
      }
      if (event.key === "Tab" && dialogRef.current) {
        const focusable = dialogRef.current.querySelectorAll<HTMLElement>(
          'button:not([disabled]), a[href]',
        );
        if (focusable.length === 0) return;
        const first = focusable[0];
        const last = focusable[focusable.length - 1];
        if (event.shiftKey && document.activeElement === first) {
          event.preventDefault();
          last.focus();
        } else if (!event.shiftKey && document.activeElement === last) {
          event.preventDefault();
          first.focus();
        }
      }
    }
    document.addEventListener("keydown", handleKeyDown);
    return () => document.removeEventListener("keydown", handleKeyDown);
  }, [onClose]);

  // Lock background scroll and move focus into the dialog while it's open.
  useEffect(() => {
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    closeButtonRef.current?.focus();
    return () => {
      document.body.style.overflow = previousOverflow;
    };
  }, []);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-foreground/50 p-4"
      onClick={(event) => {
        if (event.target === event.currentTarget) onClose();
      }}
    >
      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="flex max-h-[90vh] w-full max-w-2xl flex-col overflow-y-auto rounded-2xl bg-background p-4 shadow-xl sm:p-6"
      >
        <div className="flex items-start justify-between gap-4">
          <h3 id={titleId} className="min-w-0 text-sm font-medium text-foreground sm:text-base">
            {video.title}
          </h3>
          <button
            ref={closeButtonRef}
            type="button"
            onClick={onClose}
            className="inline-flex shrink-0 items-center gap-1.5 rounded-full border border-foreground/15 px-3 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground/5"
          >
            <CloseIcon />
            {labels.closeLabel}
          </button>
        </div>

        <div className="relative mt-4 aspect-video w-full overflow-hidden rounded-xl bg-black">
          <div ref={playerWrapperRef} className="h-full w-full" />
          {embedFailed && (
            <div className="absolute inset-0 flex flex-col items-center justify-center gap-3 bg-background p-6 text-center">
              <p className="text-sm text-foreground/70">{labels.embedUnavailableMessage}</p>
              <a
                href={`https://www.youtube.com/watch?v=${video.id}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center rounded-full bg-foreground px-5 py-2 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
              >
                {labels.watchOnYoutubeLink}
              </a>
            </div>
          )}
        </div>

        {total > 1 && (
          <div className="mt-4 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={onPrevious}
              disabled={index === 0}
              className="inline-flex items-center gap-1 rounded-full border border-foreground/15 px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              <ChevronIcon direction="left" />
              {labels.previousLabel}
            </button>
            <span className="text-xs text-foreground/50">
              {index + 1} / {total}
            </span>
            <button
              type="button"
              onClick={onNext}
              disabled={index === total - 1}
              className="inline-flex items-center gap-1 rounded-full border border-foreground/15 px-3.5 py-1.5 text-xs font-medium text-foreground transition-colors hover:bg-foreground/5 disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-transparent"
            >
              {labels.nextLabel}
              <ChevronIcon direction="right" />
            </button>
          </div>
        )}
      </div>
    </div>
  );
}

// Reserved height of the 2-line title block below each thumbnail (mt-3 +
// h-10). Kept in sync with the title's own classes below, and used to
// vertically center the carousel arrows on the thumbnails only.
const CARD_TITLE_BLOCK_PX = 52;

function VideoCard({
  video,
  label,
  onClick,
  triggerRef,
}: {
  video: RecentVideo;
  label: string;
  onClick: () => void;
  triggerRef: (element: HTMLButtonElement | null) => void;
}) {
  return (
    <button
      ref={triggerRef}
      type="button"
      onClick={onClick}
      aria-label={label}
      className="group block w-full text-left focus-visible:outline-none"
    >
      <span className="relative block aspect-video w-full overflow-hidden rounded-2xl bg-foreground/5 ring-1 ring-foreground/10 transition-shadow group-focus-visible:ring-2 group-focus-visible:ring-foreground/50">
        {/* A plain <img> keeps custom thumbnail URLs working without having
            to allowlist every possible host in next.config.ts. */}
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={defaultThumbnailUrl(video)}
          alt=""
          loading="lazy"
          className="h-full w-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
        />
        <span className="absolute inset-0 flex items-center justify-center bg-foreground/0 transition-colors group-hover:bg-foreground/10">
          <span className="flex h-8 w-8 items-center justify-center rounded-full bg-background/80 text-foreground shadow-sm transition-transform group-hover:scale-105">
            <PlayIcon />
          </span>
        </span>
      </span>
      {/* Fixed 2-line height so every card reserves the same space, whether
          the title is one line or clamped from several. */}
      <span className="mt-3 line-clamp-2 h-10 text-sm font-medium leading-5 text-foreground">
        {video.title}
      </span>
    </button>
  );
}

function CarouselArrow({
  direction,
  label,
  disabled,
  onClick,
}: {
  direction: "left" | "right";
  label: string;
  disabled: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      aria-label={label}
      style={{ bottom: CARD_TITLE_BLOCK_PX }}
      className="absolute inset-x-0 top-0 z-10 flex items-center justify-center disabled:cursor-not-allowed disabled:opacity-30"
    >
      <span className="flex h-9 w-9 items-center justify-center rounded-full border border-foreground/15 bg-background text-foreground shadow-sm transition-colors sm:h-10 sm:w-10">
        <ChevronIcon direction={direction} />
      </span>
    </button>
  );
}

export default function RecentWorshipVideos({
  locale,
  videos,
  playlistUrl,
}: {
  locale: Locale;
  /** Videos to display, in order. Sourced server-side from the YouTube playlist. */
  videos: RecentVideo[];
  /** Shown as a fallback link when there are no playable videos to display. */
  playlistUrl: string;
}) {
  const t = translations[locale].recentVideos;
  const [activeIndex, setActiveIndex] = useState<number | null>(null);
  const triggerRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const lastTriggerIndexRef = useRef<number | null>(null);
  const headingId = useId();

  const trackRef = useRef<HTMLDivElement>(null);
  const [canScrollPrev, setCanScrollPrev] = useState(false);
  const [canScrollNext, setCanScrollNext] = useState(false);

  function updateScrollState() {
    const track = trackRef.current;
    if (!track) return;
    const maxScrollLeft = track.scrollWidth - track.clientWidth;
    setCanScrollPrev(track.scrollLeft > 4);
    setCanScrollNext(track.scrollLeft < maxScrollLeft - 4);
  }

  // Re-check after layout/content changes (e.g. resizing between the
  // 1 / 2 / 4 visible-card breakpoints) and whenever the user scrolls.
  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;

    updateScrollState();

    const resizeObserver = new ResizeObserver(updateScrollState);
    resizeObserver.observe(track);

    return () => resizeObserver.disconnect();
  }, [videos.length]);

  function scrollByGroup(direction: 1 | -1) {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({ left: direction * track.clientWidth, behavior: "smooth" });
  }

  function openVideo(index: number) {
    lastTriggerIndexRef.current = index;
    setActiveIndex(index);
  }

  function closeVideo() {
    setActiveIndex(null);
    const index = lastTriggerIndexRef.current;
    if (index !== null) {
      triggerRefs.current[index]?.focus();
    }
  }

  return (
    <section
      aria-labelledby={headingId}
      className="mt-12 w-full max-w-5xl sm:mt-16"
    >
      <h2
        id={headingId}
        className="text-center text-xl font-medium tracking-tight text-foreground sm:text-2xl"
      >
        {t.heading}
      </h2>

      {videos.length === 0 ? (
        // The playlist had no playable entries (key missing, API error, or
        // every entry private/deleted) — still give visitors a way to watch.
        <div className="mt-8 flex justify-center sm:mt-10">
          <a
            href={playlistUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center justify-center rounded-full bg-foreground px-6 py-3 text-sm font-medium text-background transition-colors hover:bg-foreground/90"
          >
            {t.openPlaylistLink}
          </a>
        </div>
      ) : (
        <>
          <div className="mt-8 flex items-stretch gap-1 sm:mt-10 sm:gap-2">
            <div className="relative w-9 shrink-0 sm:w-10">
              <CarouselArrow
                direction="left"
                label={t.previousGroupLabel}
                disabled={!canScrollPrev}
                onClick={() => scrollByGroup(-1)}
              />
            </div>

            <div
              ref={trackRef}
              onScroll={updateScrollState}
              className="flex flex-1 items-start gap-4 overflow-x-auto scroll-smooth [-ms-overflow-style:none] [scrollbar-width:none] snap-x snap-mandatory [&::-webkit-scrollbar]:hidden"
            >
              {videos.map((video, index) => (
                <div
                  key={video.id}
                  className="w-full shrink-0 snap-start sm:w-[calc((100%-1rem)/2)] lg:w-[calc((100%-3rem)/4)]"
                >
                  <VideoCard
                    video={video}
                    label={t.playAriaLabelTemplate.replace("{title}", video.title)}
                    onClick={() => openVideo(index)}
                    triggerRef={(element) => {
                      triggerRefs.current[index] = element;
                    }}
                  />
                </div>
              ))}
            </div>

            <div className="relative w-9 shrink-0 sm:w-10">
              <CarouselArrow
                direction="right"
                label={t.nextGroupLabel}
                disabled={!canScrollNext}
                onClick={() => scrollByGroup(1)}
              />
            </div>
          </div>

          {activeIndex !== null && (
            <VideoModal
              key={videos[activeIndex].id}
              video={videos[activeIndex]}
              index={activeIndex}
              total={videos.length}
              labels={t}
              onClose={closeVideo}
              onPrevious={() => setActiveIndex((current) => (current !== null && current > 0 ? current - 1 : current))}
              onNext={() =>
                setActiveIndex((current) =>
                  current !== null && current < videos.length - 1 ? current + 1 : current,
                )
              }
            />
          )}
        </>
      )}
    </section>
  );
}
