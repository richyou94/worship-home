import "server-only";

import { cacheLife } from "next/cache";
import type { RecentVideo } from "./videos";

const PLAYLIST_ID = "PLo9qrxO9nHsdCja8qacJPehC5jMJTtO5t";
const PLAYLIST_ITEMS_ENDPOINT = "https://www.googleapis.com/youtube/v3/playlistItems";

// Visitors can always open the playlist directly, regardless of whether the
// Data API call below succeeds.
export const youtubePlaylistUrl = `https://www.youtube.com/playlist?list=${PLAYLIST_ID}`;

type Thumbnails = Partial<
  Record<"default" | "medium" | "high" | "standard" | "maxres", { url?: string }>
>;

type PlaylistItemsResponse = {
  items?: Array<{
    snippet?: {
      title?: string;
      resourceId?: { videoId?: string };
      thumbnails?: Thumbnails;
    };
    status?: { privacyStatus?: string };
  }>;
  nextPageToken?: string;
};

// YouTube substitutes these exact titles (and strips thumbnails) for
// playlist entries whose underlying video has been deleted or made private.
const UNAVAILABLE_TITLES = new Set(["Private video", "Deleted video"]);

function pickThumbnailUrl(thumbnails: Thumbnails | undefined): string | undefined {
  return (
    thumbnails?.maxres?.url ??
    thumbnails?.standard?.url ??
    thumbnails?.high?.url ??
    thumbnails?.medium?.url ??
    thumbnails?.default?.url
  );
}

// The actual fetch + parsing logic. Only a *successful* call completes this
// function, so only successful results ever get cached — a thrown error
// (missing key, request failure, etc.) is never cached and is retried on the
// next request instead of being stuck for a full hour.
async function fetchPlaylistVideos(): Promise<RecentVideo[]> {
  "use cache";
  cacheLife("hours"); // 5 min stale / 1 hour revalidate / 1 day expire

  const apiKey = process.env.YOUTUBE_API_KEY;
  if (!apiKey) {
    throw new Error("YOUTUBE_API_KEY is not configured");
  }

  const videos: RecentVideo[] = [];
  let pageToken: string | undefined;

  do {
    const url = new URL(PLAYLIST_ITEMS_ENDPOINT);
    url.searchParams.set("part", "snippet,status");
    url.searchParams.set("maxResults", "50");
    url.searchParams.set("playlistId", PLAYLIST_ID);
    url.searchParams.set("key", apiKey);
    if (pageToken) {
      url.searchParams.set("pageToken", pageToken);
    }

    const response = await fetch(url);
    if (!response.ok) {
      throw new Error(`YouTube playlistItems request failed with status ${response.status}`);
    }

    const data = (await response.json()) as PlaylistItemsResponse;

    for (const item of data.items ?? []) {
      const videoId = item.snippet?.resourceId?.videoId;
      const title = item.snippet?.title;
      const privacyStatus = item.status?.privacyStatus;

      if (!videoId || !title) continue;
      if (UNAVAILABLE_TITLES.has(title)) continue;
      if (privacyStatus === "private") continue;

      videos.push({
        id: videoId,
        title,
        thumbnailUrl: pickThumbnailUrl(item.snippet?.thumbnails),
      });
    }

    pageToken = data.nextPageToken;
  } while (pageToken);

  return videos;
}

// Public entry point used by the homepage. Never throws: any failure (missing
// key, network/API error) resolves to an empty list so the page can fall
// back to a link that opens the playlist directly on YouTube.
export async function getPlaylistVideos(): Promise<RecentVideo[]> {
  try {
    return await fetchPlaylistVideos();
  } catch (error) {
    console.error("Failed to load the Worship Home YouTube playlist:", error);
    return [];
  }
}
