"use client";
import React, { useState, useEffect } from "react";
import { cn } from "@/lib/utils";

// Global cache + batcher - persists for the browser session
if (typeof window !== "undefined") {
  if (!window.__suCache) window.__suCache = new Map();
  if (!window.__suPending) window.__suPending = new Map();
  if (!window.__suQueue) window.__suQueue = new Set();
  if (!window.__suTimer) window.__suTimer = null;
  if (!window.__suCallbacks) window.__suCallbacks = new Map();
}

function extractFileKey(src) {
  if (!src) return null;
  if (src.startsWith("data:") || src.startsWith("blob:")) return null;
  if (src.includes("contabostorage.com")) {
    const parts = src.split("/seninbox/");
    return parts.length > 1 ? parts[1] : src;
  }
  return src;
}

function getSignedUrl(fileKey) {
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

  // Flush after 50ms - batches all keys requested in the same tick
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

function ContaboImage({ src, alt, className, onClick, isFullSize = false, placeholder }) {
  const fileKey = typeof window !== "undefined" ? extractFileKey(src) : null;
  const cachedUrl = fileKey && typeof window !== "undefined" ? window.__suCache?.get(fileKey) : null;

  const [signedUrl, setSignedUrl] = useState(
    src?.startsWith("data:") || src?.startsWith("blob:") ? src : cachedUrl || null
  );
  const [loading, setLoading] = useState(!signedUrl);

  useEffect(() => {
    let isMounted = true;
    if (!src) { setSignedUrl(null); setLoading(false); return; }
    if (src.startsWith("data:") || src.startsWith("blob:")) {
      setSignedUrl(src); setLoading(false); return;
    }
    if (signedUrl) { setLoading(false); return; }

    const key = extractFileKey(src);
    if (!key) { setLoading(false); return; }

    getSignedUrl(key)
      .then((url) => { if (isMounted) { setSignedUrl(url); setLoading(false); } })
      .catch(() => { if (isMounted) setLoading(false); });

    return () => { isMounted = false; };
  }, [src]);

  return (
    <div className="relative w-full h-full overflow-hidden rounded">
      {loading && (
        <div className={cn("bg-secondary/50 animate-pulse flex items-center justify-center w-full h-full", !className?.includes("w-") && "min-h-[150px]")}>
          <div className="flex flex-col items-center gap-2">
            <div className="w-8 h-8 border-2 border-button/30 border-t-button rounded-full animate-spin" />
            <span className="text-[10px] text-muted-foreground font-medium">Loading image...</span>
          </div>
        </div>
      )}
      {signedUrl && (
        <img
          src={signedUrl}
          alt={alt}
          className={cn(className, "transition-opacity duration-300", loading ? "opacity-0" : "opacity-100")}
          onClick={() => { if (onClick) onClick(signedUrl); else if (isFullSize) window.open(signedUrl, "_blank"); }}
        />
      )}
      {!signedUrl && !loading && (placeholder || null)}
    </div>
  );
}

export default ContaboImage;
