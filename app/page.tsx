import HomeClient from "./HomeClient";
import { getPlaylistVideos, youtubePlaylistUrl } from "./youtube-playlist";

export default async function Page() {
  // Fetched server-side so the YouTube API key never reaches the client.
  const recentVideos = await getPlaylistVideos();

  return <HomeClient recentVideos={recentVideos} playlistUrl={youtubePlaylistUrl} />;
}
