"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState } from "react";
import {
  File,
  RefreshCcw,
  Trash2,
  Shield,
  MoreVertical,
  Download,
  Info,
  Calendar,
  Layers,
  Image as ImageIcon,
  Video,
  Music,
  FileText,
  Eye,
  Loader2,
  Star,
} from "lucide-react";
import { useDispatch } from "react-redux";
import { useMemo, useEffect } from "react";
import { showToast } from "@/store/slices/toastSlice";
import { backupService } from "@/lib/backupService";
import { fetchAllData } from "@/store/slices/filesSlice";
import FileTypeIcon from "./file-type-icon";
import VideoPlayer from "./video-player";
import FilePreviewDialog, {
  getFileTypeCategory,
  getFileIcon,
  isPreviewSupported,
} from "./file-preview-dialog";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";
import { getAuthenticatedDownloadUrl } from "@/lib/utils";

const BackupFileCard = ({ file, viewMode = "grid", onRefresh }) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const [thumbnailLoading, setThumbnailLoading] = useState(true);
  const [thumbnailError, setThumbnailError] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState(null);
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const dispatch = useDispatch();

  const fileCategory = useMemo(
    () => getFileTypeCategory(file?.file_type, file?.name),
    [file?.file_type, file?.name],
  );

  const canShowThumbnail = useMemo(
    () => ["image", "video", "pdf"].includes(fileCategory),
    [fileCategory],
  );

  useEffect(() => {
    const generateThumbnailUrl = async () => {
      if (canShowThumbnail && file?.file_key) {
        setThumbnailLoading(true);
        try {
          let fileKey = file.file_key;
          if (fileKey.includes("contabostorage.com")) {
            const parts = fileKey.split("/seninbox/");
            if (parts[1]) fileKey = parts[1];
          }
          const signedUrl = await getSignedUrlBatched(fileKey);
          setThumbnailUrl(signedUrl);
        } catch (err) {
          console.error("Failed to generate thumbnail URL:", err);
          setThumbnailError(true);
        } finally {
          setThumbnailLoading(false);
        }
      } else {
        setThumbnailLoading(false);
      }
    };

    generateThumbnailUrl();
  }, [file, canShowThumbnail]);

  const handleRestore = async () => {
    try {
      setIsRefreshing(true);
      const response = await backupService.restoreItems([file.id], []);
      if (response.success) {
        const wasSkipped = response.skipped_files?.length > 0;
        dispatch(
          showToast({
            message:
              response.message ||
              (wasSkipped
                ? "File already exists in your dashboard"
                : "File restored successfully"),
            type: wasSkipped ? "warning" : "success",
          }),
        );
        if (!wasSkipped) {
          dispatch(fetchAllData());
          if (onRefresh) onRefresh();
        }
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to restore file",
          type: "error",
        }),
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleRemove = async () => {
    try {
      setIsRemoving(true);
      const response = await backupService.removeFromBackup([file.id], []);
      if (response.success) {
        dispatch(
          showToast({
            message: "File removed from backup",
            type: "success",
          }),
        );
        dispatch(fetchAllData());
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to remove file",
          type: "error",
        }),
      );
    } finally {
      setIsRemoving(false);
    }
  };

  const handleDownload = () => {
    const rawUrl = file.download_url || file.file_url;
    if (rawUrl) {
      const downloadUrl = getAuthenticatedDownloadUrl(rawUrl);
      const link = document.createElement("a");
      link.href = downloadUrl;
      link.download = file.name;
      link.style.display = "none";
      document.body.appendChild(link);
      link.click();
      document.body.removeChild(link);
    } else {
      dispatch(
        showToast({
          message: "Download URL not available",
          type: "error",
        }),
      );
    }
  };
  const handlePreview = () => {
    // Open preview dialog for supported types, otherwise open in new tab
    const shouldPreview = isPreviewSupported(fileCategory);

    if (shouldPreview) {
      setPreviewFile(file);
      setIsPreviewDialogOpen(true);
    } else {
      handleDownload();
    }
  };

  const handleCardClick = (e) => {
    // Don't trigger if clicking on dropdown menu, buttons, or other interactive elements
    if (
      e.target.closest("[data-radix-collection-item]") ||
      e.target.closest('[role="menu"]') ||
      e.target.closest("button") ||
      e.target.closest("[data-radix-menu-content]") ||
      e.target.closest("[data-radix-dropdown-menu-content]")
    ) {
      return;
    }
    handlePreview();
  };

  const handlePreviewNavigate = (newFile) => {
    setPreviewFile(newFile);
  };

  if (viewMode === "list") {
    return (
      <div
        onClick={handleCardClick}
        className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-300 group cursor-pointer"
      >
        <div className="flex items-center gap-3">
          <div className="w-8 h-8 shrink-0 flex items-center justify-center">
            {canShowThumbnail && thumbnailUrl && !thumbnailError ? (
              <img
                src={thumbnailUrl}
                alt={file.name}
                className="w-full h-full object-cover rounded-md"
              />
            ) : (
              <FileTypeIcon
                fileType={file.file_type}
                fileName={file.name}
                size={24}
              />
            )}
          </div>
          <div>
            <h3 className="text-sm font-medium text-foreground truncate max-w-[200px]">
              {file.name}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{file.file_size_display}</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Intl.DateTimeFormat("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }).format(new Date(file.backed_up_at))}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRestore}
            disabled={isRefreshing}
            className="p-2 rounded-lg hover:bg-green-500/20 text-slate-400 hover:text-green-400 transition-colors"
            title="Restore File"
          >
            <RefreshCcw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-2 rounded-lg hover:bg-foreground/60 text-foreground hover:text-background transition-colors cursor-pointer">
                <MoreVertical className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-slate-900 border-white/10 text-white"
            >
              <DropdownMenuItem
                onClick={handleRestore}
                className="gap-2 cursor-pointer focus:bg-green-500/20"
              >
                <RefreshCcw className="w-4 h-4 text-green-400" />
                <span>Restore</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleDownload}
                className="gap-2 cursor-pointer focus:bg-blue-500/20"
              >
                <Download className="w-4 h-4 text-blue-400" />
                <span>Download</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleRemove}
                className="gap-2 cursor-pointer focus:bg-red-500/20 text-red-400"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove Backup</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={handleCardClick}
      className="relative group rounded-2xl bg-card border border-border transition-all duration-300 flex flex-col overflow-hidden cursor-pointer"
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {getFileIcon(fileCategory, 20, file?.name)}
          <div className="flex-1 min-w-0">
            <h6 className="text-sm font-medium truncate" title={file.name}>
              {file.name}
            </h6>
          </div>
        </div>

        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button className="p-1.5 rounded-lg text-card-foreground bg-card transition-colors cursor-pointer">
                <MoreVertical className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-card border border-border text-card-foreground"
            >
              <DropdownMenuItem
                onClick={handleRestore}
                className="gap-2 cursor-pointer focus:bg-green-500/20"
              >
                <RefreshCcw className="w-4 h-4 text-green-400" />
                <span>Restore</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleDownload}
                className="gap-2 cursor-pointer focus:bg-blue-500/20"
              >
                <Download className="w-4 h-4 text-blue-400" />
                <span>Download</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleRemove}
                className="gap-2 cursor-pointer focus:bg-red-500/20 text-red-400"
              >
                <Trash2 className="w-4 h-4" />
                <span>Remove Backup</span>
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      <div className="flex flex-col items-center gap-4 text-center px-4 pb-4">
        <div className="w-full h-36 bg-secondary-background rounded-xl overflow-hidden relative group/preview flex items-center justify-center">
          {canShowThumbnail && !thumbnailError ? (
            <>
              {thumbnailLoading && (
                <div className="absolute inset-0 flex items-center justify-center bg-secondary-background z-10">
                  <Loader2 size={24} className="animate-spin text-gray-400" />
                </div>
              )}
              <img
                src={
                  thumbnailUrl ||
                  (fileCategory === "image" ? file.file_url : null)
                }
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
              <div className="absolute inset-0 bg-black/0 group-hover/preview:bg-black/20 transition-colors flex items-center justify-center">
                <div className="opacity-0 group-hover/preview:opacity-100 transition-opacity">
                  <Eye size={32} className="text-white drop-shadow-lg" />
                </div>
              </div>
            </>
          ) : (
            <>
              {getFileIcon(fileCategory, 40, file?.name)}
              <div className="absolute inset-0 bg-black/0 group-hover/preview:bg-black/10 transition-colors flex items-center justify-center">
                <div className="opacity-0 group-hover/preview:opacity-100 transition-opacity">
                  <Eye
                    size={32}
                    className="text-gray-700 dark:text-white drop-shadow-lg"
                  />
                </div>
              </div>
            </>
          )}

          <div className="absolute bottom-2 right-2 p-1.5 rounded-lg bg-slate-900/80 backdrop-blur-sm border border-white/10 text-blue-400 z-20">
            <Shield className="w-3.5 h-3.5" />
          </div>
        </div>

        <div className="w-full space-y-1">
          <h3
            className="text-sm font-medium text-foreground truncate px-2"
            title={file.name}
          >
            {file.name}
          </h3>
          <p className="text-xs text-slate-400">{file.file_size_display}</p>
        </div>

        <div className="flex items-center gap-2 w-full pt-2">
          <button
            onClick={handleRestore}
            disabled={isRefreshing}
            className="flex-1 flex items-center justify-center gap-2 py-2 rounded-xl bg-green-500/10 hover:bg-green-500/20 text-green-400 text-xs font-medium transition-all"
          >
            <RefreshCcw
              className={`w-3.5 h-3.5 ${isRefreshing ? "animate-spin" : ""}`}
            />
            Restore
          </button>
        </div>
      </div>

      <div className="mt-3 px-3 flex items-center justify-between py-3 border-t border-white/5 text-[10px] text-slate-500">
        <span className="flex items-center gap-1 uppercase tracking-wider">
          <Layers className="w-3 h-3" />
          {file.original_type}
        </span>
        <span className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
          }).format(new Date(file.backed_up_at))}
        </span>
      </div>

      {previewFile && (
        <FilePreviewDialog
          isOpen={isPreviewDialogOpen}
          onClose={() => {
            setIsPreviewDialogOpen(false);
            setPreviewFile(null);
          }}
          file={previewFile}
          files={[file]} // Wrap single file for navigation logic compatibility
          onNavigate={handlePreviewNavigate}
        />
      )}
    </div>
  );
};

export default BackupFileCard;

