import {findOnlineLyrics} from './cachedLyrics';
import {limitedQueue} from './workQueue';

// Keep only lookup work in this pool. Library writes share the audio queue,
// so a late result cannot overwrite a newer track or a manual lyric.
export function createImportLyrics({signal, gate, commit, attach, update, onError}) {
  const search = limitedQueue(2);
  const tasks = new Set();
  function track(task) {
    tasks.add(task);
    task.then(() => tasks.delete(task), () => tasks.delete(task));
    return task;
  }

  function start(metadata) {
    const local = new AbortController();
    const cancel = () => local.abort();
    const result = search(async () => {
      if (signal.aborted || local.signal.aborted) return;
      signal.addEventListener('abort', cancel);
      try {
        await gate.wait(local.signal);
        return await findOnlineLyrics(metadata, local.signal);
      } finally {
        signal.removeEventListener('abort', cancel);
      }
    }).catch(() => ({status:'Paroles indisponibles'}));
    return {result:track(result), cancel};
  }

  function finish(i, songId, job) {
    const save = async () => {
      const lyrics = await job.result;
      if (!lyrics || signal.aborted) return;
      await gate.wait(signal);
      const detail = await commit(() => {
        if (!signal.aborted) return attach(songId, lyrics);
      });
      if (signal.aborted && detail === undefined) return;
      await update(i, {lyricsSongId:null, detail:detail || lyrics.status});
    };
    track(save().catch(error => {
      // On pause the persisted song ID is enough to resume without audio.
      if (!signal.aborted) onError(error);
    }));
  }

  return {start, finish, drain:() => Promise.all([...tasks])};
}
