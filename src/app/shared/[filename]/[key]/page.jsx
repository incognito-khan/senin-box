"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
/* eslint-disable react-hooks/exhaustive-deps */
import {
  FileText,
  Download,
  Lock,
  Shield,
  Globe,
  User,
  Calendar,
  HardDrive,
  Loader2,
  AlertCircle,
  LogIn,
  MessageCircle,
  Eye,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import Link from "next/link";
import FileTypeIcon from "@/components/ui/file-type-icon";
import {
  isPreviewSupported,
  getFileTypeCategory,
  getFileIcon,
} from "@/components/ui/file-preview-dialog";
import { e2eCrypto } from "@/lib/e2eCrypto";

// Cache utilities for localStorage
const CACHE_KEY_PREFIX = "profile_pic_cache_";
const THUMBNAIL_CACHE_KEY_PREFIX = "thumbnail_cache_";
const CACHE_EXPIRY_HOURS = 23; // Signed URLs are valid for 1 hour, so cache for 23 hours

const getCacheKey = (profilePictureUrl) =>
  `${CACHE_KEY_PREFIX}${btoa(profilePictureUrl)}`;
const getThumbnailCacheKey = (fileKey) =>
  `${THUMBNAIL_CACHE_KEY_PREFIX}${btoa(fileKey)}`;

const getCachedProfilePicture = (profilePictureUrl) => {
  try {
    const cacheKey = getCacheKey(profilePictureUrl);
    const cached = localStorage.getItem(cacheKey);

    if (!cached) return null;

    const { url, timestamp } = JSON.parse(cached);
    const now = Date.now();
    const expiryTime = timestamp + CACHE_EXPIRY_HOURS * 60 * 60 * 1000;

    // Check if cache is expired
    if (now > expiryTime) {
      localStorage.removeItem(cacheKey);
      return null;
    }

    return url;
  } catch (error) {
    console.error("Error reading profile picture cache:", error);
    return null;
  }
};

const setCachedProfilePicture = (profilePictureUrl, signedUrl) => {
  try {
    const cacheKey = getCacheKey(profilePictureUrl);
    const cacheData = {
      url: signedUrl,
      timestamp: Date.now(),
    };
    localStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch (error) {
    console.error("Error saving profile picture cache:", error);
  }
};

const getCachedThumbnail = (fileKey) => {
  try {
    const cacheKey = getThumbnailCacheKey(fileKey);
    const cached = localStorage.getItem(cacheKey);

    if (!cached) return null;

    const { url, timestamp } = JSON.parse(cached);
    const now = Date.now();
    const expiryTime = timestamp + CACHE_EXPIRY_HOURS * 60 * 60 * 1000;

    // Check if cache is expired
    if (now > expiryTime) {
      localStorage.removeItem(cacheKey);
      return null;
    }

    return url;
  } catch (error) {
    console.error("Error reading thumbnail cache:", error);
    return null;
  }
};

const setCachedThumbnail = (fileKey, signedUrl) => {
  try {
    const cacheKey = getThumbnailCacheKey(fileKey);
    const cacheData = {
      url: signedUrl,
      timestamp: Date.now(),
    };
    localStorage.setItem(cacheKey, JSON.stringify(cacheData));
  } catch (error) {
    console.error("Error saving thumbnail cache:", error);
  }
};

const cleanupExpiredCache = () => {
  try {
    const keys = Object.keys(localStorage);
    const now = Date.now();

    keys.forEach((key) => {
      if (
        key.startsWith(CACHE_KEY_PREFIX) ||
        key.startsWith(THUMBNAIL_CACHE_KEY_PREFIX)
      ) {
        try {
          const cached = JSON.parse(localStorage.getItem(key));
          const expiryTime =
            cached.timestamp + CACHE_EXPIRY_HOURS * 60 * 60 * 1000;

          if (now > expiryTime) {
            localStorage.removeItem(key);
          }
        } catch (error) {
          // Remove corrupted cache entries
          localStorage.removeItem(key);
        }
      }
    });
  } catch (error) {
    console.error("Error cleaning up cache:", error);
  }
};

export default function SharedFilePage() {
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

      // Get auth token if exists
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("authToken")
          : null;

      const headers = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Token ${token}`;
      }
      
      const pwd = providedPassword || password;
      if (pwd) {
        headers["X-Share-Password"] = pwd;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/share/${key}/`,
        { headers },
      );

      const data = await response.json();
      console.log(data);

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
      console.error(err);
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
        // Check if we already have a cached signed URL for this profile picture
        if (signedUrlCache.has(file?.shared_by?.profile_picture)) {
          setSignedProfilePictureUrl(
            signedUrlCache.get(file?.shared_by?.profile_picture),
          );
          return;
        }

        setProfilePictureLoading(true);
        try {
          let fileKey = file?.shared_by?.profile_picture;

          // If it's a full URL, extract the file key
          if (file?.shared_by?.profile_picture.includes("contabostorage.com")) {
            const urlParts =
              file?.shared_by?.profile_picture.split("/seninbox/");
            if (urlParts.length > 1) {
              fileKey = urlParts[1];
            }
          }

          const signedUrl = await getSignedUrlBatched(fileKey);

          // Cache the signed URL
          setSignedUrlCache((prev) =>
            new Map(prev).set(file?.shared_by?.profile_picture, signedUrl),
          );
          setSignedProfilePictureUrl(signedUrl);
        } catch (error) {
          console.error("Failed to generate signed URL for header:", error);
          setSignedProfilePictureUrl(null);
        } finally {
          setProfilePictureLoading(false);
        }
      } else {
        setSignedProfilePictureUrl(null);
        setProfilePictureLoading(false);
      }
    };

    generateSignedUrl();
  }, [file?.shared_by?.profile_picture, signedUrlCache]);

  useEffect(() => {
    const generateThumbnailUrl = async () => {
      if (fileCategory === "image" && file?.file_key) {
        // First check localStorage cache
        const cachedUrl = getCachedThumbnail(file.file_key);
        if (cachedUrl) {
          setThumbnailUrl(cachedUrl);
          setThumbnailLoading(false);
          return;
        }

        // Also check in-memory cache for current session
        if (signedUrlCache.has(file.file_key)) {
          setThumbnailUrl(signedUrlCache.get(file.file_key));
          setThumbnailLoading(false);
          return;
        }

        setThumbnailLoading(true);
        setThumbnailError(false);
        try {
          let fileKey = file.file_key;

          // If it's a full URL, extract the file key (same logic as profile picture)
          if (file.file_key.includes("contabostorage.com")) {
            const urlParts = file.file_key.split("/seninbox/");
            if (urlParts.length > 1) {
              fileKey = urlParts[1];
            }
          }

          const signedUrl = await getSignedUrlBatched(fileKey);

          // Cache in both localStorage and memory
          setCachedThumbnail(file.file_key, signedUrl);
          setSignedUrlCache((prev) =>
            new Map(prev).set(file.file_key, signedUrl),
          );
          setThumbnailUrl(signedUrl);
        } catch (error) {
          console.error("Failed to generate thumbnail URL:", error);
          setThumbnailError(true);
          setThumbnailLoading(false);
        }
      } else {
        setThumbnailUrl(null);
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
        setError("Failed to decrypt file. The key might be incorrect.");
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

  const getFileIcon = (fileType) => {
    // Return different icons based on file type
    return <FileText size={64} className="text-blue-500" />;
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock size={32} className="text-yellow-600 dark:text-yellow-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Private File</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            This file is private. Please log in to access it.
          </p>
          <Link href="/auth/login">
            <Button className="w-full">
              <LogIn size={18} className="mr-2" />
              Log in to continue
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (error && !requiresPassword) {
    return (
      <div className="min-h-screen bg-secondary/10 flex items-center justify-center p-4">
        <div className="bg-border/50 rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} className="text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-foreground">
            Access Denied
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">{error}</p>
          <Link href="/">
            <Button className="w-full bg-button hover:bg-button/70">
              Go to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="min-h-screen bg-secondary/10 flex items-center justify-center p-4 text-foreground">
        <div className="bg-card rounded-2xl shadow-xl p-8 max-w-md w-full text-center border border-border">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Shield size={32} className="text-blue-600 dark:text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Password Protected</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
             This shared file is protected with a password.
          </p>

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              loadSharedFile(password);
            }} 
            className="space-y-4"
          >
            <div className="text-left">
              <label className="text-sm font-medium mb-1.5 block">Password</label>
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-secondary-background border-border"
                autoFocus
                required
              />
              {passwordHint && (
                <p className="mt-2 text-xs text-gray-500 italic">
                  Hint: {passwordHint}
                </p>
              )}
              {error && (
                <p className="mt-2 text-xs text-red-500">
                  {error}
                </p>
              )}
            </div>
            
            <Button 
              type="submit" 
              className="w-full bg-button" 
              disabled={verifyLoading}
            >
              {verifyLoading ? (
                <Loader2 size={18} className="mr-2 animate-spin" />
              ) : (
                <Lock size={18} className="mr-2" />
              )}
              Unlock File
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/10 text-foreground py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-white dark:bg-gray-800 px-4 py-2 rounded-full shadow-sm mb-4">
            {shareType === "public" ? (
              <>
                <Globe size={16} className="text-green-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Public link
                </span>
              </>
            ) : (
              <>
                <Lock size={16} className="text-yellow-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Private link
                </span>
              </>
            )}
          </div>
        </div>

        {/* File Card */}
        <div className="bg-card rounded-2xl shadow-xl overflow-hidden">
          {/* File Preview Area */}
          {/* <div className="bg-border p-12 flex items-center justify-center">
            {getFileIcon(file?.file_type)}
          </div> */}

          <div className="px-4 flex justify-center items-center h-56 bg-secondary-background rounded-md mb-1 overflow-hidden relative">
            {/* Show thumbnail for images */}
            {fileCategory === "image" && !thumbnailError ? (
              <>
                {thumbnailLoading && (
                  <div className="absolute inset-0 flex items-center justify-center bg-secondary-background">
                    <Loader2 size={24} className="animate-spin text-gray-400" />
                  </div>
                )}
                <img
                  src={thumbnailUrl || file.file_url}
                  alt={file.name}
                  className={`w-full h-full object-cover transition-opacity duration-200 ${
                    thumbnailLoading ? "opacity-0" : "opacity-100"
                  }`}
                  onLoad={() => setThumbnailLoading(false)}
                  onError={() => {
                    setThumbnailLoading(false);
                    setThumbnailError(true);
                  }}
                  draggable={false}
                />
              </>
            ) : fileCategory === "pdf" ? (
              <>
                <FileTypeIcon filename={file.name} size={26} />
              </>
            ) : fileCategory === "audio" ? (
              <>
                {/* Audio file styling */}
                <div className="flex items-center justify-center">
                  <div className="w-16 h-16 rounded-full bg-gradient-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-lg">
                    <Music size={28} className="text-white" />
                  </div>
                </div>
                {/* No hover overlay for audio since preview is disabled */}
              </>
            ) : fileCategory === "document" ? (
              <>
                {/* Default file icon based on type */}
                <FileTypeIcon filename={file.name} size={26} />
              </>
            ) : (
              <>
                {/* Default file icon based on type */}
                {getFileIcon(fileCategory, 28, file?.name)}
              </>
            )}
          </div>

          {/* File Info */}
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4 break-all">{file?.name}</h1>

            <div className="space-y-3">
              {file?.shared_by && (
                <div className="flex items-center gap-3">
                  <div className="w-[20px] h-[20px] rounded-full overflow-hidden">
                    {profilePictureLoading ? (
                      <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
                    ) : signedProfilePictureUrl ? (
                      <img
                        src={signedProfilePictureUrl}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.error(
                            "Header profile image failed to load:",
                            e.target.src,
                          );
                          e.target.style.display = "none";
                        }}
                      />
                    ) : (
                      <img
                        src="https://www.svgrepo.com/show/384670/account-avatar-profile-user.svg"
                        alt="Default Profile"
                        className="w-full h-full object-cover"
                      />
                    )}
                  </div>
                  <span>
                    Shared by {file.shared_by.first_name}{" "}
                    {file.shared_by.last_name}
                  </span>
                </div>
              )}
              {file?.comment && (
                <div className="flex items-start gap-3">
                  <MessageCircle size={18} className="shrink-0 mt-1" />
                  <span>Comment: {file.comment}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Calendar size={18} />
                <span>Uploaded on {formatDate(file?.created_at)}</span>
              </div>
              <div className="flex items-center gap-3">
                <HardDrive size={18} />
                <span>{file?.file_size_display}</span>
              </div>
            </div>

            {/* Download Button */}
            <Button
              onClick={handleDownload}
              disabled={isDecrypting}
              className="w-full mt-6 py-6 text-lg bg-button hover:bg-button/70 flex items-center justify-center"
              size="lg"
            >
              {isDecrypting ? (
                <>
                  <Loader2 size={20} className="mr-2 animate-spin" />
                  Decrypting...
                </>
              ) : (
                <>
                  <Download size={20} className="mr-2" />
                  Download
                </>
              )}
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-gray-500 dark:text-gray-400 text-sm">
          <p>Powered by Senin Box</p>
        </div>
      </div>
    </div>
  );
}
