"use client";
// Shared signed URL batcher - import this instead of calling /api/signed-url directly
// All calls within 50ms are batched into a single POST request

if (typeof window !== "undefined") {
  if (!window.__suCache) window.__suCache = new Map();
  if (!window.__suPending) window.__suPending = new Map();
  if (!window.__suQueue) window.__suQueue = new Set();
  if (!window.__suTimer) window.__suTimer = null;
  if (!window.__suCallbacks) window.__suCallbacks = new Map();
}

export function extractFileKey(src) {
  if (!src) return null;
  if (src.startsWith("data:") || src.startsWith("blob:") || src.startsWith("http") && !src.includes("contabostorage.com")) return null;
  if (src.includes("contabostorage.com")) {
    const parts = src.split("/seninbox/");
    return parts.length > 1 ? parts[1] : src;
  }
  return src;
}

export function getSignedUrlBatched(fileKey) {
  if (typeof window === "undefined") return Promise.reject(new Error("SSR"));

  const cache = window.__suCache;
  const pending = window.__suPending;
  const queue = window.__suQueue;
  const callbacks = window.__suCallbacks;

  if (cache.has(fileKey)) return Promise.resolve(cache.get(fileKey));
  if (pending.has(fileKey)) return pending.get(fileKey);

  const promise = new Promise((resolve, reject) => {
    if (!callbacks.has(fileKey)) callbacks.set(fileKey, []);
    callbacks.get(fileKey).push({ resolve, reject });
  });
  pending.set(fileKey, promise);
  queue.add(fileKey);

  if (!window.__suTimer) {
    window.__suTimer = setTimeout(async () => {
      window.__suTimer = null;
      const keys = Array.from(window.__suQueue);
      window.__suQueue.clear();
      try {
        const res = await fetch("/api/signed-urls-batch", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ fileKeys: keys }),
        });
        const { urls } = await res.json();
        keys.forEach((key) => {
          const url = urls[key];
          if (url) {
            cache.set(key, url);
            pending.delete(key);
            (callbacks.get(key) || []).forEach(({ resolve }) => resolve(url));
          } else {
            (callbacks.get(key) || []).forEach(({ reject }) => reject(new Error("No URL")));
          }
          callbacks.delete(key);
        });
      } catch (err) {
        keys.forEach((key) => {
          (callbacks.get(key) || []).forEach(({ reject }) => reject(err));
          callbacks.delete(key);
          pending.delete(key);
        });
      }
    }, 50);
  }

  return promise;
}
