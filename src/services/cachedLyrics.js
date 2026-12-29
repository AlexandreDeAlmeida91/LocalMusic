import {findOnlineLyrics as find, searchLyricsChoices as search, lyricIdentity, key} from './onlineLyrics';
import {CACHE_DIR, beginCacheWork, cacheRevision} from './cacheStorage';
import {ensureDirectories, readJsonWithBackup, writeJsonAtomic} from './storage';
import {serialQueue} from './workQueue';
const serial = serialQueue();
const path = `${CACHE_DIR}lyrics.json`;
let entries, revision;
const inFlight = new Map();

function check(signal) {
  if (signal?.aborted) throw new Error('Recherche annulée');
}

// Only the index is exclusive. A slow site must not hold the file lock or
// prevent another song from using the cache. Always merge into the latest index.
async function cached(id, signal, force, work) {
  check(signal);
  const finish = beginCacheWork();
  try {
    const hit = await serial(async () => {
      if (!entries || revision !== cacheRevision) {
        const stored = await readJsonWithBackup(path, []);
        entries = Array.isArray(stored) ? stored : [];
        revision = cacheRevision;
      }
      return entries.find(e => e?.id === id && e.expires > Date.now());
    });
    check(signal);
    if (hit && !force) return hit.value;
    // Reuse a concurrent lookup, but retry if its own caller cancelled it.
    const other = inFlight.get(id);
    if (other && !force) {
      const value = await other.catch(() => null);
      check(signal);
      if (value) return value;
    }
    const lookup = (async () => {
      const value = await work();
      check(signal);
      const successful = Array.isArray(value) ? value.length > 0 : !!value.text;
      if (!value.retryable && (Array.isArray(value) || successful || /introuvable|Instrumental/.test(value.status || ''))) {
        await serial(async () => {
          check(signal);
          const expires = Date.now() + (successful ? 30 : 1) * 86400000;
          entries = [{id,value,expires},...entries.filter(e=>e && e.id!==id && e.expires>Date.now())].slice(0,60);
          try {
            await ensureDirectories([CACHE_DIR]);
            await writeJsonAtomic(path, entries);
          } catch { /* An optional cache write must not discard a valid result. */ }
        });
      }
      return value;
    })();
    inFlight.set(id, lookup);
    try { return await lookup; }
    finally { if (inFlight.get(id) === lookup) inFlight.delete(id); }
  } finally { finish(); }
}
export function findOnlineLyrics(metadata, signal, force=false) {
  const q=lyricIdentity(metadata);
  return cached(`auto:${key(q.artist)}|${key(q.title)}`,signal,force,()=>find(metadata,signal));
}
export function searchLyricsChoices(title,artist,signal,force=false) {
  return cached(`choices:${key(artist)}|${key(title)}`,signal,force,()=>search(title,artist,signal));
}
