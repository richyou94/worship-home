// Shared type for a "Recent Worship Videos" entry. Videos are now sourced
// automatically from the channel's YouTube playlist (see
// app/youtube-playlist.ts) — add or remove videos from that playlist on
// YouTube itself, no code changes needed here.

export type RecentVideo = {
  /** The YouTube video ID, i.e. the "VIDEO_ID" in youtube.com/watch?v=VIDEO_ID */
  id: string;
  /** Title shown under the thumbnail and used to build accessible labels. */
  title: string;
  /**
   * Optional custom thumbnail URL. The playlist fetcher fills this in from
   * YouTube's own thumbnail for each video.
   */
  thumbnailUrl?: string;
};
