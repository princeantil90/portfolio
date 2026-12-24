import { mkdirSync, readFileSync, renameSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';

/**
 * A small stand-in for Cloudflare Workers KV, for running the site on a plain Node host.
 *
 * It implements the part of the KV API the app uses (get, put with expirationTtl, delete,
 * list with prefix/limit/cursor). Values live in memory and are written to one JSON file,
 * so the content cache and any leads queued while WordPress is down survive a restart.
 * Writes are batched and replaced atomically; a corrupt file is ignored rather than fatal.
 */
export function createFileKV({ file, now = Date.now, flushDelay = 250 } = {}) {
  const data = new Map();
  let timer = null;

  if (file) {
    try {
      const saved = JSON.parse(readFileSync(file, 'utf8'));
      for (const [key, entry] of Object.entries(saved)) {
        if (entry && typeof entry.value === 'string') data.set(key, entry);
      }
    } catch (error) {
      // Name only: a JSON parse message can quote queued leads (personal data).
      if (error.code !== 'ENOENT') console.error('[kv] ignoring unreadable store', file, error.code || error.name);
    }
  }

  const live = key => {
    const entry = data.get(key);
    if (!entry) return null;
    if (entry.expires && entry.expires <= now()) {
      data.delete(key);
      schedule();
      return null;
    }
    return entry;
  };

  function writeNow() {
    clearTimeout(timer);
    timer = null;
    if (!file) return;
    const out = {};
    const t = now();
    for (const [key, entry] of data) if (!entry.expires || entry.expires > t) out[key] = entry;
    mkdirSync(dirname(file), { recursive: true });
    const tmp = `${file}.${process.pid}.tmp`;
    // Holds queued leads (personal data): owner read/write only.
    writeFileSync(tmp, JSON.stringify(out), { mode: 0o600 });
    renameSync(tmp, file);
  }

  function schedule() {
    if (!file || timer) return;
    timer = setTimeout(() => {
      try {
        writeNow();
      } catch (error) {
        console.error('[kv] write failed', error);
      }
    }, flushDelay);
    timer.unref?.();
  }

  return {
    async get(key, options) {
      const entry = live(key);
      if (!entry) return null;
      const type = typeof options === 'string' ? options : options?.type;
      if (type === 'json') {
        try {
          return JSON.parse(entry.value);
        } catch {
          return null;
        }
      }
      return entry.value;
    },

    async put(key, value, { expirationTtl } = {}) {
      const entry = { value: String(value) };
      if (expirationTtl) entry.expires = now() + Number(expirationTtl) * 1000;
      data.set(key, entry);
      schedule();
    },

    async delete(key) {
      if (data.delete(key)) schedule();
    },

    async list({ prefix = '', limit = 1000, cursor } = {}) {
      const names = [...data.keys()].filter(name => name.startsWith(prefix) && live(name)).sort();
      const start = cursor ? Number(cursor) || 0 : 0;
      const page = names.slice(start, start + limit);
      const done = start + page.length >= names.length;
      return {
        keys: page.map(name => ({ name })),
        list_complete: done,
        cursor: done ? undefined : String(start + page.length),
      };
    },

    /** Write pending changes to disk now (used on shutdown and in tests). */
    async flush() {
      writeNow();
    },
  };
}
