"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import {
  X,
  Download,
  ZoomIn,
  ZoomOut,
  RotateCw,
  ChevronLeft,
  ChevronRight,
  FileText,
  FileSpreadsheet,
  FileCode,
  Music,
  Video,
  Image as ImageIcon,
  File,
  Loader2,
  Database,
  Type,
  Cpu,
  Archive,
  Presentation,
} from "lucide-react";
import VideoPlayer from "./video-player";
import { e2eCrypto } from "@/lib/e2eCrypto";
import { fileService } from "@/lib/fileService";
import { authService } from "@/lib/authService";
import { getAuthenticatedDownloadUrl } from "@/lib/utils";
import { useDispatch } from "react-redux";
import { showToast } from "@/store/slices/toastSlice";

// Helper function to determine file type category
const getFileTypeCategory = (fileType, fileName) => {
  if (!fileType && !fileName) return "unknown";

  const mimeType = fileType?.toLowerCase() || "";
  const extension = fileName?.split(".").pop()?.toLowerCase() || "";

  // Images
  if (
    mimeType.startsWith("image/") ||
    ["jpg", "jpeg", "png", "gif", "webp", "svg", "bmp", "ico", "tiff"].includes(
      extension,
    )
  ) {
    return "image";
  }

  // Videos
  if (
    mimeType.startsWith("video/") ||
    ["mp4", "webm", "ogg", "mov", "avi", "mkv", "wmv", "flv"].includes(
      extension,
    )
  ) {
    return "video";
  }

  // Audio
  if (
    mimeType.startsWith("audio/") ||
    ["mp3", "wav", "ogg", "flac", "aac", "m4a", "wma"].includes(extension)
  ) {
    return "audio";
  }

  // PDFs
  if (mimeType === "application/pdf" || extension === "pdf") {
    return "pdf";
  }

  // Text files
  if (
    mimeType.startsWith("text/") ||
    ["txt", "md", "log", "csv", "json", "xml", "html", "css"].includes(
      extension,
    )
  ) {
    return "text";
  }

  // Code files
  if (
    [
      "js",
      "jsx",
      "ts",
      "tsx",
      "py",
      "java",
      "cpp",
      "c",
      "h",
      "rb",
      "php",
      "go",
      "rs",
      "swift",
      "kt",
    ].includes(extension)
  ) {
    return "code";
  }

  // Archive (Compressed files)
  if (
    ["zip", "rar", "7z", "tar", "gz", "bz2"].includes(extension) ||
    mimeType.includes("zip") ||
    mimeType.includes("x-rar") ||
    mimeType.includes("x-tar")
  ) {
    return "archive";
  }

  // Executables
  if (
    ["exe", "msi", "bat", "sh", "bin"].includes(extension) ||
    mimeType.includes("x-msdownload") ||
    mimeType.includes("application/x-sh")
  ) {
    return "executable";
  }

  // Spreadsheets (Office)
  if (
    ["xls", "xlsx", "csv", "ods"].includes(extension) ||
    mimeType.includes("ms-excel") ||
    mimeType.includes("officedocument.spreadsheetml")
  ) {
    return "spreadsheet";
  }

  // Presentations (Office)
  if (
    ["ppt", "pptx", "odp"].includes(extension) ||
    mimeType.includes("ms-powerpoint") ||
    mimeType.includes("officedocument.presentationml")
  ) {
    return "presentation";
  }

  // Database
  if (["sql", "db", "sqlite"].includes(extension) || mimeType.includes("sql")) {
    return "database";
  }

  // Font
  if (
    ["ttf", "otf", "woff", "woff2"].includes(extension) ||
    mimeType.includes("font")
  ) {
    return "font";
  }

  // Documents (Office)
  if (
    ["doc", "docx", "odt"].includes(extension) ||
    mimeType.includes("officedocument.wordprocessingml") ||
    mimeType.includes("msword")
  ) {
    return "document";
  }

  return "unknown";
};

// Get appropriate icon for file type
const getFileIcon = (category, size = 48, fileName = "") => {
  const iconProps = { size, className: "text-gray-400" };
  const extension = fileName?.split(".").pop()?.toLowerCase() || "";

  switch (category) {
    case "archive":
      return <Archive {...iconProps} className="text-amber-500" />;
    case "executable":
      return <Cpu {...iconProps} className="text-slate-600" />;
    case "spreadsheet":
      return <FileSpreadsheet {...iconProps} className="text-emerald-500" />;
    case "presentation":
      return <Presentation {...iconProps} className="text-orange-500" />;
    case "database":
      return <Database {...iconProps} className="text-indigo-500" />;
    case "font":
      return <Type {...iconProps} className="text-pink-500" />;
    case "image":
      return <ImageIcon {...iconProps} className="text-blue-500" />;
    case "video":
      return <Video {...iconProps} className="text-purple-500" />;
    case "audio":
      return <Music {...iconProps} className="text-pink-500" />;
    case "pdf":
      return <FileText {...iconProps} className="text-red-500" />;
    case "text":
      return <FileText {...iconProps} className="text-slate-500" />;
    case "code":
      return <FileCode {...iconProps} className="text-green-500" />;
    case "document":
      return <FileText {...iconProps} className="text-blue-500" />;
    default:
      return <File {...iconProps} />;
  }
};

// Check if file type supports preview
const isPreviewSupported = (category) => {
  return [
    "image",
    "pdf",
    "document",
    "text",
    "code",
    "video",
    "audio",
    "archive",
    "executable",
    "spreadsheet",
    "presentation",
    "database",
    "unknown",
  ].includes(category);
};

export default function FilePreviewDialog({
  isOpen,
  onClose,
  file,
  files = [],
  onNavigate,
}) {
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [zoom, setZoom] = useState(1);
  const [rotation, setRotation] = useState(0);
  const [currentFileId, setCurrentFileId] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [decryptedUrl, setDecryptedUrl] = useState(null);
  const [previewContent, setPreviewContent] = useState("");
  const [isDecrypting, setIsDecrypting] = useState(false);
  const [isDownloading, setIsDownloading] = useState(false);
  const dispatch = useDispatch();

  const fileCategory = getFileTypeCategory(file?.file_type, file?.name);
  const canPreview = isPreviewSupported(fileCategory);

  const getAuthenticatedBackendUrl = (url) => {
    if (!url || typeof window === "undefined") return url;
    if (!url.includes("/api/files/")) return url;
    return getAuthenticatedDownloadUrl(url);
  };

  // Find current file index for navigation
  const currentIndex = files.findIndex((f) => f?.id === file?.id);
  const hasPrevious = currentIndex > 0;
  const hasNext = currentIndex < files.length - 1;

  // Reset state when file changes - use a ref to track file changes
  if (file?.id && file.id !== currentFileId) {
    setCurrentFileId(file.id);
    setIsLoading(true);
    setError(null);
    setZoom(1);
    setRotation(0);
    setPreviewContent("");
    if (decryptedUrl) {
      window.URL.revokeObjectURL(decryptedUrl);
      setDecryptedUrl(null);
    }
  }

  // Generate signed URL and handle decryption for preview
  useEffect(() => {
    const generatePreviewUrl = async () => {
      try {
        setIsDecrypting(false);
        let finalUrl = null;

        const categoriesRequiringContent = [
          "image",
          "video",
          "audio",
          "pdf",
          "text",
          "code",
        ];

        if (
          file?.is_encrypted &&
          categoriesRequiringContent.includes(fileCategory)
        ) {
          setIsDecrypting(true);
          setIsLoading(true);

          try {
            let aesKey = null;
            const currentUser = authService.getStoredUser();

            // Determine storage type for this file
            const storageType = file.organization
              ? "organization"
              : file.family
                ? "family"
                : "personal";

            // Case A: Owner — try to find the key by matching the encryption_key_id
            if (
              !file.shared_by ||
              file.shared_by.email === currentUser?.email
            ) {
              if (file.encryption_key_id) {
                console.log(
                  "Preview: Using discoverKey for key_id:",
                  file.encryption_key_id,
                );
                aesKey = await e2eCrypto.discoverKey(file, currentUser);
                if (aesKey) {
                  console.log("Preview: discoverKey succeeded.");
                } else {
                  console.warn(
                    "Preview: discoverKey found no match. Will try manual scope reconstruction.",
                  );
                }
              }

              // Fallback: reconstruct scope exactly as the upload services do.
              // organizationService/familyService use: `file:${storageType}:${folderId || "root"}:${userId}`
              // where userId = userObj?.id || userObj?.email || "anon"
              if (!aesKey) {
                // Parse user exactly like organizationService.js does at upload time
                const userStr = localStorage.getItem("user");
                let uploadUserId = "anon";
                if (userStr) {
                  try {
                    const userObj = JSON.parse(userStr);
                    uploadUserId = userObj?.id || userObj?.email || "anon";
                  } catch (e) {
                    uploadUserId = userStr;
                  }
                }
                const folderId = file.folder_id ?? file.folder ?? "root";
                const reconstructedScope = `file:${storageType}:${folderId || "root"}:${uploadUserId}`;
                console.log("Preview: Trying reconstructed upload scope:", reconstructedScope);

                // Verify the reconstructed scope matches the stored key_id
                if (file.encryption_key_id) {
                  const scopeHash = await e2eCrypto.sha256Hex(`scope:${reconstructedScope}`);
                  if (scopeHash === file.encryption_key_id) {
                    console.log("Preview: Reconstructed scope matches key_id! Deriving key.");
                    aesKey = await e2eCrypto.deriveAesKey(reconstructedScope);
                  } else {
                    console.warn(
                      "Preview: Reconstructed scope hash",
                      scopeHash,
                      "does not match stored key_id",
                      file.encryption_key_id,
                    );
                  }
                } else {
                  // No key_id stored — just try the reconstructed scope as best effort
                  aesKey = await e2eCrypto.deriveAesKey(reconstructedScope);
                }
              }
            }
            // Case B: Recipient — use the RSA-wrapped session key
            else if (file.received_keys && file.received_keys.length > 0) {
              const myKeyEntry = file.received_keys.find(
                (rk) =>
                  rk.user === currentUser?.id ||
                  rk.user_email === currentUser?.email,
              );
              if (myKeyEntry) {
                aesKey = await e2eCrypto.decryptSessionKey(
                  myKeyEntry.encrypted_key,
                );
              }
            }

            if (!aesKey) {
              throw new Error(
                "Could not derive a decryption key for this file. The file may have been encrypted on a different device or session.",
              );
            }

            const token = localStorage.getItem("authToken");
            const fileTypeParam = file.organization
              ? "org"
              : file.family
                ? "family"
                : "personal";
            const backendDownloadUrl = `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/files/download/${fileTypeParam}/${file.id}/`;

            console.log(
              "Preview: Fetching encrypted blob from:",
              backendDownloadUrl,
            );

            const response = await fetch(backendDownloadUrl, {
              redirect: "manual",
              headers: {
                Authorization: `Token ${token}`,
              },
            });

            let encryptedData;
            let status = response.status;
            const redirectUrl = response.headers.get("location");

            if (response.type === "opaqueredirect") {
              status = 302;
            }

            // ✅ Guard: reject non-2xx responses — do NOT try to decrypt error JSON
            if (status !== 200 && status !== 206 && status !== 302 && status !== 301) {
              let errMsg = `Download failed: HTTP ${status}`;
              try {
                const errBody = await response.clone().json();
                errMsg = errBody.error || errBody.message || errMsg;
              } catch (_) { /* not JSON */ }
              throw new Error(errMsg);
            }

            if (status === 302 || status === 301) {
              console.log(
                "Preview: Following redirect to storage:",
                redirectUrl,
              );
              const s3Response = await fetch(redirectUrl);
              if (!s3Response.ok) {
                throw new Error(`Storage redirect fetch failed: HTTP ${s3Response.status}`);
              }
              encryptedData = await s3Response.arrayBuffer();
            } else {
              encryptedData = await response.arrayBuffer();
            }

            if (!encryptedData || encryptedData.byteLength < 13) {
              throw new Error("Downloaded file is too small to be a valid encrypted blob (min 13 bytes: 12 nonce + 1 payload).");
            }

            let decryptedBuffer;
            try {
              decryptedBuffer = await e2eCrypto.decryptFileWithKey(
                aesKey,
                encryptedData,
              );
              console.log("Preview: Decryption successful.");
            } catch (decErr) {
              console.error("Preview: Decryption failed:", decErr);
              throw new Error(
                "Decryption failed. The file was encrypted on a different device or the key does not match.",
              );
            }

            const blob = new Blob([decryptedBuffer], {
              type: file.file_type || "application/octet-stream",
            });
            const url = window.URL.createObjectURL(blob);
            setDecryptedUrl(url);
            finalUrl = url;
          } catch (err) {
            console.error("Decryption failed in preview:", err);
            setError(
              err.message ||
                "Decryption failed. You might need the original device or shared key.",
            );
            setIsLoading(false);
            return;
          } finally {
            setIsDecrypting(false);
          }
        }

        // Normal (unencrypted) file
        if (!finalUrl) {
          if (file?.file_url?.startsWith("http")) {
            finalUrl = file.file_url;
          } else if (file?.file_key) {
            let fileKey = file.file_key;
            if (file.file_key.includes("contabostorage.com")) {
              const urlParts = file.file_key.split("/seninbox/");
              if (urlParts.length > 1) fileKey = urlParts[1];
            }
            const signedUrl = await getSignedUrlBatched(fileKey);
            finalUrl = signedUrl;
          } else {
            finalUrl = file?.file_url || null;
          }
        }

        finalUrl = getAuthenticatedBackendUrl(finalUrl);
        setPreviewUrl(finalUrl);

        if (finalUrl && (fileCategory === "text" || fileCategory === "code")) {
          try {
            const response = await fetch(finalUrl, {
              responseType: "text",
            }).then(r => r.json());
            setPreviewContent(response.data);
          } catch (err) {
            console.error("Failed to load text content:", err);
          }
        }
      } catch (error) {
        console.error("Failed to generate preview:", error);
        setError("Failed to load preview");
      } finally {
        setIsLoading(false);
      }
    };

    if (file && isOpen) {
      generatePreviewUrl();
    }

    return () => {
      if (decryptedUrl) {
        window.URL.revokeObjectURL(decryptedUrl);
      }
    };
  }, [file, isOpen, fileCategory]);

  // Keyboard navigation
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e) => {
      switch (e.key) {
        case "Escape":
          onClose();
          break;
        case "ArrowLeft":
          if (hasPrevious && onNavigate) {
            onNavigate(files[currentIndex - 1]);
          }
          break;
        case "ArrowRight":
          if (hasNext && onNavigate) {
            onNavigate(files[currentIndex + 1]);
          }
          break;
        case "+":
        case "=":
          setZoom((z) => Math.min(z + 0.25, 3));
          break;
        case "-":
          setZoom((z) => Math.max(z - 0.25, 0.5));
          break;
        case "r":
          setRotation((r) => (r + 90) % 360);
          break;
        default:
          break;
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, hasPrevious, hasNext, currentIndex, files, onNavigate, onClose]);

  // Guard against null file - must be after all hooks
  if (!file) return null;

  const handleDownload = async () => {
    if (isDownloading) return;
    try {
      setIsDownloading(true);
      if (file.is_encrypted) {
        await fileService.downloadEncryptedFile(file);
      } else {
        await fileService.downloadFile(file.id, file.name);
      }
    } catch (err) {
      console.error("Download failed:", err);
      dispatch(
        showToast({
          message: err.message || "Failed to download file",
          type: "error",
        }),
      );
    } finally {
      setIsDownloading(false);
    }
  };

  const handleLoad = () => {
    setIsLoading(false);
    setError(null);
  };

  const handleError = () => {
    setIsLoading(false);
    setError("Failed to load preview");
  };

  const renderPreview = () => {
    if (!file || !previewUrl) return null;

    switch (fileCategory) {
      case "image":
        return (
          <div className="relative flex items-center justify-center w-full h-full overflow-hidden">
            {isLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/50">
                <Loader2 className="w-8 h-8 animate-spin text-white" />
              </div>
            )}
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={previewUrl}
              alt={file.name}
              className="max-w-full max-h-full object-contain transition-transform duration-200"
              style={{
                transform: `scale(${zoom}) rotate(${rotation}deg)`,
              }}
              onLoad={handleLoad}
              onError={handleError}
              draggable={false}
            />
          </div>
        );

      case "pdf":
        if (!file.is_encrypted && previewUrl) {
          return (
            <div className="relative w-full h-full">
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
                  <Loader2 className="w-8 h-8 animate-spin text-white" />
                </div>
              )}
              <iframe
                src={`${previewUrl}`}
                className="w-full h-full border-0"
                title={file.name}
                onLoad={handleLoad}
                onError={handleError}
              />
            </div>
          );
        }
        return (
          <div className="flex flex-col items-center justify-center w-full h-full gap-6 p-8">
            <div className="flex flex-col items-center gap-4">
              {getFileIcon(fileCategory, 120, file?.name)}
              <div className="text-center">
                <h3 className="text-xl font-medium text-white mb-2">
                  {file.name}
                </h3>
                <p className="text-gray-400 text-sm">
                  Encrypted documents cannot be previewed in browser. Please
                  download to view.
                </p>
              </div>
            </div>
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Download size={20} />
              )}
              {isDownloading ? "Preparing..." : "Download and Decrypt"}
            </button>
          </div>
        );

      case "video":
        return (
          <div className="w-full h-full flex items-center justify-center">
            <VideoPlayer src={previewUrl} title={file.name} onClose={onClose} />
          </div>
        );

      case "document":
        // Unencrypted — public S3 URL, Office Online can access it
        if (!file.is_encrypted && previewUrl) {
          return (
            <div className="relative w-full h-full">
              {isLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-black/50 z-10">
                  <Loader2 className="w-8 h-8 animate-spin text-white" />
                </div>
              )}
              <iframe
                src={`https://view.officeapps.live.com/op/embed.aspx?src=${encodeURIComponent(previewUrl)}`}
                className="w-full h-[96%] border-0"
                title={file.name}
                onLoad={handleLoad}
                onError={handleError}
              />
            </div>
          );
        }

        // Encrypted — show download button
        return (
          <div className="flex flex-col items-center justify-center w-full h-full gap-6 p-8">
            <div className="flex flex-col items-center gap-4">
              {getFileIcon(fileCategory, 120, file?.name)}
              <div className="text-center">
                <h3 className="text-xl font-medium text-white mb-2">
                  {file.name}
                </h3>
                <p className="text-gray-400 text-sm">
                  Encrypted documents cannot be previewed in browser. Please
                  download to view.
                </p>
              </div>
            </div>
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Download size={20} />
              )}
              {isDownloading ? "Preparing..." : "Download and Decrypt"}
            </button>
          </div>
        );

      case "audio":
        return (
          <div className="flex flex-col items-center justify-center w-full h-full gap-8 p-12">
            <div className="w-32 h-32 rounded-full bg-gradient-to-br from-purple-500/20 to-pink-500/20 flex items-center justify-center border border-white/10">
              <Music size={64} className="text-pink-400" />
            </div>
            <div className="w-full max-w-md">
              <audio
                controls
                src={previewUrl}
                className="w-full"
                onCanPlay={handleLoad}
                onError={handleError}
              />
            </div>
          </div>
        );

      case "text":
      case "code":
        return (
          <div className="w-full h-full bg-slate-900/50 rounded-lg border border-white/10 overflow-auto p-6 font-mono text-sm text-slate-300">
            {isLoading ? (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-8 h-8 animate-spin" />
              </div>
            ) : (
              <pre className="whitespace-pre-wrap">
                {previewContent || "No content"}
              </pre>
            )}
          </div>
        );

      default:
        return (
          <div className="flex flex-col items-center justify-center w-full h-full gap-6 p-8">
            <div className="flex flex-col items-center gap-4">
              {getFileIcon(fileCategory, 120, file?.name)}
              <div className="text-center">
                <h3 className="text-xl font-medium text-white mb-2">
                  {file.name}
                </h3>
                <p className="text-gray-400 text-sm">
                  This file type cannot be previewed
                </p>
              </div>
            </div>
            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="flex items-center gap-2 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white rounded-lg transition-colors disabled:opacity-50"
            >
              {isDownloading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Download size={20} />
              )}
              {isDownloading ? "Downloading..." : "Download File"}
            </button>
          </div>
        );
    }
  };

  if (!file) return null;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="max-w-[95vw] max-h-[95vh] w-full h-full p-0 bg-black/95 border-none overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader className="sr-only">
          <DialogTitle>{file?.name || "File Preview"}</DialogTitle>
        </DialogHeader>

        {/* Header */}
        <div className="absolute top-0 left-0 right-0 z-20 flex items-center justify-between px-4 py-3 bg-gradient-to-b from-black/80 to-transparent">
          <div className="flex items-center gap-3 flex-1 min-w-0">
            {getFileIcon(fileCategory, 24, file?.name)}
            <span className="text-white font-medium truncate max-w-md">
              {file.name}
            </span>
            {file.file_size_display && (
              <span className="text-gray-400 text-sm hidden sm:inline">
                {file.file_size_display}
              </span>
            )}
          </div>

          {/* Actions */}
          <div className="flex items-center gap-2">
            {/* Zoom controls for images */}
            {fileCategory === "image" && (
              <>
                <button
                  onClick={() => setZoom((z) => Math.max(z - 0.25, 0.5))}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                  title="Zoom out (-)"
                >
                  <ZoomOut size={20} />
                </button>
                <span className="text-white/80 text-sm w-12 text-center">
                  {Math.round(zoom * 100)}%
                </span>
                <button
                  onClick={() => setZoom((z) => Math.min(z + 0.25, 3))}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                  title="Zoom in (+)"
                >
                  <ZoomIn size={20} />
                </button>
                <button
                  onClick={() => setRotation((r) => (r + 90) % 360)}
                  className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors"
                  title="Rotate (R)"
                >
                  <RotateCw size={20} />
                </button>
                <div className="w-px h-6 bg-white/20 mx-1" />
              </>
            )}

            <button
              onClick={handleDownload}
              disabled={isDownloading}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors disabled:opacity-50"
              title="Download"
            >
              {isDownloading ? (
                <Loader2 size={20} className="animate-spin" />
              ) : (
                <Download size={20} />
              )}
            </button>

            <button
              onClick={onClose}
              className="p-2 text-white/80 hover:text-white hover:bg-white/10 rounded-lg transition-colors ml-2"
              title="Close (Esc)"
            >
              <X size={20} />
            </button>
          </div>
        </div>

        {/* Navigation arrows */}
        {files.length > 1 && (
          <>
            {hasPrevious && (
              <button
                onClick={() =>
                  onNavigate && onNavigate(files[currentIndex - 1])
                }
                className="absolute left-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
                title="Previous (←)"
              >
                <ChevronLeft size={24} />
              </button>
            )}
            {hasNext && (
              <button
                onClick={() =>
                  onNavigate && onNavigate(files[currentIndex + 1])
                }
                className="absolute right-4 top-1/2 -translate-y-1/2 z-20 p-3 bg-black/50 hover:bg-black/70 text-white rounded-full transition-colors"
                title="Next (→)"
              >
                <ChevronRight size={24} />
              </button>
            )}
          </>
        )}

        {/* Preview content */}
        <div className="w-full h-full flex items-center justify-center pt-16 pb-4 px-4">
          {(isLoading || isDecrypting) && !error && (
            <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-black/80 gap-4">
              <div className="relative flex items-center justify-center">
                {/* Outer spinning ring */}
                <div className="w-16 h-16 rounded-full border-4 border-white/10 border-t-blue-500 animate-spin" />
                {/* Inner file icon */}
                <div className="absolute">
                  {getFileIcon(fileCategory, 20, file?.name)}
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <p className="text-white text-sm font-medium">
                  {isDecrypting ? "Decrypting file..." : "Loading preview..."}
                </p>
                <p className="text-white/40 text-xs truncate max-w-xs text-center">
                  {file?.name}
                </p>
              </div>
            </div>
          )}

          {error ? (
            <div className="flex flex-col items-center justify-center gap-4 text-white">
              {getFileIcon(fileCategory, 64, file?.name)}
              <p className="text-red-400">{error}</p>
            </div>
          ) : (
            renderPreview()
          )}
        </div>

        {/* Footer with file info */}
        {files.length > 1 && (
          <div className="absolute bottom-0 left-0 right-0 z-20 flex items-center justify-center py-3 bg-gradient-to-t from-black/80 to-transparent">
            <span className="text-white/60 text-sm">
              {currentIndex + 1} of {files.length}
            </span>
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}

// Export helper functions for use in file-card
export { getFileTypeCategory, getFileIcon, isPreviewSupported };

