// Rejections never poison the queue. Each task reads current state inside the lock.
export function serialQueue() {
  let tail = Promise.resolve();
  return task => {
    const result = tail.then(task);
    tail = result.catch(() => {});
    return result;
  };
}

// Start the next lookup as soon as either slot frees up. Callers keep the
// returned promises to join at the end of the batch, not after each download.
export function limitedQueue(limit) {
  const waiting = [];
  let running = 0;
  const run = () => {
    if (running >= limit || !waiting.length) return;
    const {work, resolve, reject} = waiting.shift();
    running++;
    Promise.resolve().then(work).then(resolve, reject).finally(() => {
      running--;
      run();
    });
  };
  return work => new Promise((resolve, reject) => {
    waiting.push({work, resolve, reject});
    run();
  });
}

export async function runWorkers(items, count, work, signal) {
  let cursor = 0;
  const results = await Promise.allSettled(Array.from({length: Math.min(count, items.length)}, async () => {
    while (!signal?.aborted && cursor < items.length) {
      const index = cursor++;
      await work(items[index], index);
    }
  }));
  const failed = results.find(r => r.status === 'rejected');
  if (failed) throw failed.reason;
}

export function pendingImportRows(rows) {
  return rows.filter(row => row.lyricsSongId || !['Ajouté ✓', 'Déjà présent — ignoré', 'Déjà dans la bibliothèque', 'Ignoré'].includes(row.status));
}
