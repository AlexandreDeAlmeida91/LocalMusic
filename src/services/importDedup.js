import * as FileSystem from 'expo-file-system/legacy';
import { parseMusicLink } from './linkParsing';

const urls = new WeakMap();
function canonical(song) {
  if (!song.sourceUrl) return null;
  const cached = urls.get(song);
  if (cached?.raw === song.sourceUrl) return cached.url;
  let url = null;
  try { url = parseMusicLink(song.sourceUrl).url; } catch { /* Local or old source. */ }
  urls.set(song, {raw:song.sourceUrl, url});
  return url;
}
function matcher(candidate) {
  const item = typeof candidate === 'string' ? { url: candidate } : candidate;
  let parsed;
  try { parsed = parseMusicLink(item.url); } catch { /* ID matching still works */ }
  const key = item.sourceKey || parsed?.sourceKey;
  const videoID = item.videoID || (parsed?.provider === 'youtube' ? parsed.id : null);
  return song => Boolean((key && song.sourceKey === key) || (videoID && song.youtubeID === videoID) ||
    (parsed?.url && canonical(song) === parsed.url));
}
export function matchesImport(song, candidate) {
  return matcher(candidate)(song);
}
export async function findExistingImport(songs, candidate) {
  const matches = matcher(candidate);
  for (const song of songs) {
    if (!song.uri || !matches(song)) continue;
    const info = await FileSystem.getInfoAsync(song.uri);
    if (info.exists && !info.isDirectory && info.size > 0) return song;
  }
  return null;
}
