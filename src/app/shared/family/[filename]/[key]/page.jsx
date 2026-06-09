"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  FileText,
  Download,
  Lock,
  Globe,
  User,
  Calendar,
  HardDrive,
  Loader2,
  AlertCircle,
  LogIn,
  MessageCircle,
  Heart,
  Music,
  Shield,
  ShieldCheck,
  Home,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import FileTypeIcon from "@/components/ui/file-type-icon";
import {
  getFileTypeCategory,
  getFileIcon,
} from "@/components/ui/file-preview-dialog";
import { e2eCrypto } from "@/lib/e2eCrypto";

// Cache utilities for localStorage
const CACHE_KEY_PREFIX = "profile_pic_cache_";
const THUMBNAIL_CACHE_KEY_PREFIX = "thumbnail_cache_";
const CACHE_EXPIRY_HOURS = 23;

const getCacheKey = (profilePictureUrl) =>
  `${CACHE_KEY_PREFIX}${btoa(profilePictureUrl)}`;
const getThumbnailCacheKey = (fileKey) =>
  `${THUMBNAIL_CACHE_KEY_PREFIX}${btoa(fileKey)}`;

const getCachedThumbnail = (fileKey) => {
  try {
    const cacheKey = getThumbnailCacheKey(fileKey);
    const cached = localStorage.getItem(cacheKey);
    if (!cached) return null;
    const { url, timestamp } = JSON.parse(cached);
    const now = Date.now();
    const expiryTime = timestamp + CACHE_EXPIRY_HOURS * 60 * 60 * 1000;
    if (now > expiryTime) {
      localStorage.removeItem(cacheKey);
      return null;
    }
    return url;
  } catch (error) {
    return null;
  }
};

const setCachedThumbnail = (fileKey, signedUrl) => {
  try {
    const cacheKey = getThumbnailCacheKey(fileKey);
    localStorage.setItem(cacheKey, JSON.stringify({ url: signedUrl, timestamp: Date.now() }));
  } catch (error) {}
};

export default function SharedFamilyFilePage() {
  const params = useParams();
  const router = useRouter();
  const { filename, key } = params;

  const [file, setFile] = useState(null);
  const [shareType, setShareType] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [profilePictureLoading, setProfilePictureLoading] = useState(false);
  const [signedUrlCache, setSignedUrlCache] = useState(new Map());

  const [thumbnailLoading, setThumbnailLoading] = useState(true);
  const [thumbnailError, setThumbnailError] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState(null);
  
  const [password, setPassword] = useState("");
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [passwordHint, setPasswordHint] = useState("");
  const [verifyLoading, setVerifyLoading] = useState(false);
  const [decryptionKey, setDecryptionKey] = useState(null);
  const [isDecrypting, setIsDecrypting] = useState(false);

  useEffect(() => {
    if (key) {
      loadSharedFile();
    }
  }, [key]);

  const loadSharedFile = async (providedPassword = null) => {
    try {
      if (providedPassword) setVerifyLoading(true);
      else setIsLoading(true);

      setError(null);

      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Token ${token}`;

      const pwd = providedPassword || password;
      if (pwd) {
        headers["X-Share-Password"] = pwd;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/share/${key}/`,
        { headers },
      );

      const data = await response.json();
      if (data.success) {
        setFile(data.file);
        setShareType(data.share_type);
        setRequiresPassword(false);

        // Handle E2E encryption key
        if (data.file.is_encrypted) {
          let keyToUse = null;

          // 1. Check URL fragment (public link)
          const hash = window.location.hash.substring(1);
          if (hash) {
            try {
              keyToUse = await e2eCrypto.importRawKey(hash);
              console.log("Using key from URL fragment");
            } catch (e) {
              console.error("Invalid key in URL fragment");
            }
          }

          // 2. Check for recipient key (private share)
          if (!keyToUse && data.received_key) {
            try {
              keyToUse = await e2eCrypto.decryptSessionKey(data.received_key);
              console.log("Using decrypted session key from backend");
            } catch (e) {
              console.error("Failed to decrypt session key:", e.message);
            }
          }

          setDecryptionKey(keyToUse);
        }
      } else {
        if (data.requires_auth) {
          setRequiresAuth(true);
        } else if (data.requires_password) {
          setRequiresPassword(true);
          setPasswordHint(data.password_hint);
          if (providedPassword) {
            setError("Incorrect password. Please try again.");
          }
        } else {
          setError(data.message);
        }
      }
    } catch (err) {
      setError("Failed to load shared file");
    } finally {
      setIsLoading(false);
      setVerifyLoading(false);
    }
  };

  const fileCategory = useMemo(
    () => getFileTypeCategory(file?.file_type, file?.name),
    [file?.file_type, file?.name],
  );

  useEffect(() => {
    const generateSignedUrl = async () => {
      if (file?.shared_by?.profile_picture) {
        if (signedUrlCache.has(file?.shared_by?.profile_picture)) {
          setSignedProfilePictureUrl(signedUrlCache.get(file?.shared_by?.profile_picture));
          return;
        }

        setProfilePictureLoading(true);
        try {
          let fileKey = file?.shared_by?.profile_picture;
          if (file?.shared_by?.profile_picture.includes("contabostorage.com")) {
            const urlParts = file?.shared_by?.profile_picture.split("/seninbox/");
            if (urlParts.length > 1) fileKey = urlParts[1];
          }
          const signedUrl = await getSignedUrlBatched(fileKey);
          setSignedUrlCache((prev) => new Map(prev).set(file?.shared_by?.profile_picture, signedUrl));
          setSignedProfilePictureUrl(signedUrl);
        } catch (error) {
          setSignedProfilePictureUrl(null);
        } finally {
          setProfilePictureLoading(false);
        }
      }
    };
    generateSignedUrl();
  }, [file?.shared_by?.profile_picture, signedUrlCache]);

  useEffect(() => {
    const generateThumbnailUrl = async () => {
      if (fileCategory === "image" && file?.file_key) {
        const cachedUrl = getCachedThumbnail(file.file_key);
        if (cachedUrl) {
          setThumbnailUrl(cachedUrl);
          setThumbnailLoading(false);
          return;
        }
        if (signedUrlCache.has(file.file_key)) {
          setThumbnailUrl(signedUrlCache.get(file.file_key));
          setThumbnailLoading(false);
          return;
        }

        setThumbnailLoading(true);
        try {
          let fileKey = file.file_key;
          if (file.file_key.includes("contabostorage.com")) {
            const urlParts = file.file_key.split("/seninbox/");
            if (urlParts.length > 1) fileKey = urlParts[1];
          }
          const signedUrl = await getSignedUrlBatched(fileKey);
          setCachedThumbnail(file.file_key, signedUrl);
          setSignedUrlCache((prev) => new Map(prev).set(file.file_key, signedUrl));
          setThumbnailUrl(signedUrl);
        } catch (error) {
          setThumbnailError(true);
        } finally {
          setThumbnailLoading(false);
        }
      } else {
        setThumbnailLoading(false);
      }
    };
    generateThumbnailUrl();
  }, [file?.file_key, fileCategory, signedUrlCache]);

  const handleDownload = async () => {
    if (!file?.download_url) return;

    if (file.is_encrypted) {
      if (!decryptionKey) {
        setError("This file is encrypted and no decryption key was found.");
        return;
      }

      setIsDecrypting(true);
      try {
        const response = await fetch(file.download_url);
        const encryptedBuffer = await response.arrayBuffer();
        const decryptedBuffer = await e2eCrypto.decryptFileWithKey(
          decryptionKey,
          encryptedBuffer
        );

        const blob = new Blob([decryptedBuffer], { type: file.file_type });
        const url = URL.createObjectURL(blob);
        
        const link = document.createElement("a");
        link.href = url;
        link.download = file.name;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } catch (err) {
        console.error("Decryption failed:", err);
        setError("Failed to decrypt memory. The key might be incorrect.");
      } finally {
        setIsDecrypting(false);
      }
    } else {
      const link = document.createElement("a");
      link.href = file.download_url;
      link.download = file.name;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <div className="relative">
          <div className="w-20 h-20 border-2 border-amber-500/20 border-t-amber-500 rounded-full animate-spin"></div>
          <Loader2 className="w-10 h-10 animate-spin text-amber-500 absolute inset-0 m-auto" />
        </div>
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 bg-amber-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-amber-500/20">
            <Lock size={40} className="text-amber-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Family Only</h1>
          <p className="text-slate-400 mb-8 text-lg">
            This file is shared privately within the family. Please sign in to view it.
          </p>
          <Link href="/auth/login">
            <Button className="w-full bg-amber-500 hover:bg-amber-600 text-white py-6 text-lg rounded-2xl transition-all hover:scale-[1.02]">
              <LogIn size={20} className="mr-2" />
              Sign In to View
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (error && !requiresPassword) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/20">
            <AlertCircle size={40} className="text-red-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Link Not Found</h1>
          <p className="text-slate-400 mb-8 text-lg">{error}</p>
          <Link href="/">
            <Button className="w-full bg-slate-800 hover:bg-slate-700 text-white py-6 text-lg rounded-2xl">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 text-white">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-10 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 bg-amber-500/10 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-amber-500/20">
            <Shield size={40} className="text-amber-500" />
          </div>
          <h1 className="text-3xl font-bold mb-3">Password Required</h1>
          <p className="text-slate-400 mb-8 text-lg">
             This family memory is protected with a password.
          </p>

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              loadSharedFile(password);
            }} 
            className="space-y-6"
          >
            <div className="text-left">
              <label className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-2 block">Password</label>
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border-white/10 py-6 text-lg rounded-2xl focus:ring-amber-500"
                autoFocus
                required
              />
              {passwordHint && (
                <p className="mt-3 text-sm text-slate-500 italic">
                  Hint: {passwordHint}
                </p>
              )}
              {error && (
                <p className="mt-3 text-sm text-red-500 font-medium">
                  {error}
                </p>
              )}
            </div>
            
            <Button 
              type="submit" 
              className="w-full bg-amber-500 hover:bg-amber-600 py-8 text-xl font-bold rounded-2xl transition-all hover:scale-[1.02]" 
              disabled={verifyLoading}
            >
              {verifyLoading ? (
                <Loader2 size={24} className="mr-2 animate-spin" />
              ) : (
                <Lock size={24} className="mr-2" />
              )}
              Access Memory
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white selection:bg-amber-500/30 py-16 px-4 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-amber-500/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-orange-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-3xl mx-auto relative z-10">
        {/* Family Header */}
        <div className="flex flex-col items-center mb-12">
          <div className="inline-flex items-center gap-2 bg-white/5 backdrop-blur-md border border-white/10 px-6 py-2 rounded-full mb-6">
            <Home size={18} className="text-amber-500" />
            <span className="text-sm font-medium text-slate-300 uppercase tracking-widest">
              Family Memory Share
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-center bg-clip-text text-transparent bg-gradient-to-r from-white to-amber-200 break-all mb-2">
            {file?.name}
          </h1>
          <div className="h-1 w-20 bg-gradient-to-r from-amber-500 to-orange-600 rounded-full" />
        </div>

        {/* Content Card */}
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden group">
          {/* Visual Preview */}
          <div className="aspect-video w-full bg-slate-900/50 flex items-center justify-center relative overflow-hidden">
            {fileCategory === "image" && !thumbnailError ? (
              <>
                {thumbnailLoading && (
                  <div className="absolute inset-0 flex items-center justify-center">
                    <Loader2 size={32} className="animate-spin text-amber-500" />
                  </div>
                )}
                <img
                  src={thumbnailUrl || file.file_url}
                  alt={file.name}
                  className={`w-full h-full object-cover transition-all duration-700 group-hover:scale-105 ${
                    thumbnailLoading ? "opacity-0" : "opacity-100"
                  }`}
                  onLoad={() => setThumbnailLoading(false)}
                />
              </>
            ) : (
              <div className="flex flex-col items-center gap-4">
                <div className="w-32 h-32 bg-amber-500/10 rounded-[2rem] flex items-center justify-center border border-amber-500/20 group-hover:scale-110 transition-transform duration-500">
                  {fileCategory === "pdf" ? (
                    <FileTypeIcon filename={file.name} size={64} />
                  ) : fileCategory === "audio" ? (
                    <Music size={48} className="text-amber-500" />
                  ) : (
                    getFileIcon(fileCategory, 64, file?.name)
                  )}
                </div>
                <span className="text-slate-400 text-sm font-medium uppercase tracking-tighter">
                  {file?.file_type || "File Content"}
                </span>
              </div>
            )}
            
            {/* Absolute Badges */}
            <div className="absolute top-6 right-6">
               <div className="bg-black/40 backdrop-blur-md border border-white/10 px-4 py-2 rounded-xl flex items-center gap-2">
                 {shareType === "public" ? <Globe size={14} className="text-green-400" /> : <Lock size={14} className="text-amber-400" />}
                 <span className="text-xs font-bold uppercase tracking-widest">{shareType} link</span>
               </div>
            </div>
          </div>

          {/* Details */}
          <div className="p-8 md:p-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
              <div className="space-y-6">
                {file?.shared_by && (
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl border border-white/10 overflow-hidden bg-slate-800">
                      {signedProfilePictureUrl ? (
                        <img src={signedProfilePictureUrl} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-amber-500/20">
                          <User size={20} className="text-amber-500" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Shared By</p>
                      <p className="text-lg font-semibold text-white">{file.shared_by.first_name} {file.shared_by.last_name}</p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl border border-white/10 flex items-center justify-center bg-slate-800">
                    <HardDrive size={20} className="text-orange-400" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">File Size</p>
                    <p className="text-lg font-semibold text-white">{file?.file_size_display}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl border border-white/10 flex items-center justify-center bg-slate-800">
                    <Calendar size={20} className="text-amber-400" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Shared At</p>
                    <p className="text-lg font-semibold text-white">{formatDate(file?.created_at)}</p>
                  </div>
                </div>

                {file?.comment && (
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl border border-white/10 flex items-center justify-center bg-slate-800">
                      <MessageCircle size={20} className="text-rose-400" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Note</p>
                      <p className="text-slate-300 line-clamp-2">{file.comment}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Actions */}
            <Button
              onClick={handleDownload}
              disabled={isDecrypting}
              className="w-full bg-gradient-to-r from-amber-500 to-orange-600 hover:opacity-90 text-white py-8 text-xl font-bold rounded-2xl shadow-lg shadow-amber-500/20 transition-all hover:scale-[1.01] active:scale-[0.99] group flex items-center justify-center"
            >
              {isDecrypting ? (
                <>
                  <Loader2 size={24} className="mr-3 animate-spin" />
                  Decrypting Memory...
                </>
              ) : (
                <>
                  <Download size={24} className="mr-3 group-hover:animate-bounce" />
                  Download Memory
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 space-y-4">
          <div className="flex items-center justify-center gap-4">
            <div className="flex items-center gap-2 text-rose-500/60 font-medium bg-rose-500/5 px-4 py-1.5 rounded-full border border-rose-500/10">
              <Heart size={14} fill="currentColor" />
              <span className="text-xs uppercase tracking-wider">Safe & Private</span>
            </div>
            <div className="flex items-center gap-2 text-amber-500/60 font-medium bg-amber-500/5 px-4 py-1.5 rounded-full border border-amber-500/10">
              <ShieldCheck size={14} />
              <span className="text-xs uppercase tracking-wider">Verified Scan</span>
            </div>
          </div>
          <p className="text-slate-500 font-medium">
            Shared with love via Senin Box Family.
          </p>
        </div>
      </div>
    </div>
  );
}
