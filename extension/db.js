'use strict';
// Each client reads a revision. Compare and write within one IDB transaction to
// prevent overlapping tabs or the popup from clobbering changes.
const DB = (() => {
  let db,
    memory,
    files = new Map();
  async function open(demo) {
    try {
      db = await new Promise((ok, no) => {
        const req = indexedDB.open(demo ? 'ResearchFlow-demo-v1' : 'ResearchFlow', 1);
        req.onupgradeneeded = () => {
          req.result.createObjectStore('state');
          req.result.createObjectStore('files');
        };
        req.onsuccess = () => ok(req.result);
        req.onerror = () => no(req.error);
      });
    } catch {
      if (!demo) throw Error('Local database unavailable. Allow storage and reopen ResearchFlow.');
    }
  }
  async function read(key = 'library', store = 'state') {
    if (!db) return store === 'files' ? files.get(key) : structuredClone(memory);
    return new Promise((ok, no) => {
      const req = db.transaction(store).objectStore(store).get(key);
      req.onsuccess = () => ok(req.result);
      req.onerror = () => no(req.error);
    });
  }
  async function save(next, changes = {}) {
    const current = next.rev;
    next.rev++;
    if (!db) {
      memory = structuredClone(next);
      for (const [key, file] of Object.entries(changes)) file ? files.set(key, file) : files.delete(key);
      return;
    }
    await new Promise((ok, no) => {
      const tx = db.transaction(['state', 'files'], 'readwrite'),
        store = tx.objectStore('state'),
        blobs = tx.objectStore('files');
      const req = store.get('library');
      tx.oncomplete = ok;
      tx.onabort = () =>
        no(
          Error(
            tx.error?.name === 'QuotaExceededError'
              ? 'Storage is full. Free up space or choose a smaller file.'
              : 'A different tab changed your library. Reopen this view before saving.',
          ),
        );
      req.onsuccess = () => {
        if ((req.result?.rev || 0) !== current) {
          tx.abort();
          return;
        }
        store.put(next, 'library');
        for (const [key, file] of Object.entries(changes)) file ? blobs.put(file, key) : blobs.delete(key);
      };
    });
  }
  return { open, read, save, persistent: () => !!db };
})();
