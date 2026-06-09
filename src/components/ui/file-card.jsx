import { fetchOrganizations } from "@/store/slices/organizationSlice";
import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useMemo, memo } from "react";
import {
  FileText,
  MoreVertical,
  DownloadIcon,
  Edit,
  FolderOpen,
  HelpCircle,
  Trash,
  UserPlus,
  Move,
  Copy,
  Eye,
  Plus,
  ExternalLink,
  Link2,
  FileSpreadsheet,
  Star,
  FolderPlus,
  Lock,
  Unlock,
  Info,
  Folder,
  Shield,
  Activity,
  TrendingUp,
  RotateCcw,
  Users,
  Image as ImageIcon,
  Video,
  Music,
  FileCode,
  File,
  Loader2,
  Pencil,
  Send,
  MessageCircle,
  MessageSquare,
  Cpu,
  Archive,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuSub,
  DropdownMenuSubTrigger,
  DropdownMenuSubContent,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { cn, getAuthenticatedDownloadUrl } from "@/lib/utils";
import { ShieldCheck as TbShieldSearch } from "lucide-react";
import { fileService } from "@/lib/fileService";
import { familyService } from "@/lib/familyService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  removeFile,
  moveFileToTrash,
  restoreFileFromTrash,
  removeFileFromTrash,
  moveFileToStarred,
  updateFileName,
  updateComment,
  updateFile,
  fetchAllData,
} from "@/store/slices/filesSlice";
import ShareDialog from "./share-dialog";
import FilePreviewDialog, {
  getFileTypeCategory,
  getFileIcon,
  isPreviewSupported,
} from "./file-preview-dialog";
import FileInfoCard from "./file-info-card";
import { showToast } from "@/store/slices/toastSlice";
import FileTypeIcon from "./file-type-icon";
import OrgFileShareDialog from "./org-file-share-dialog";
import FamilyFileShareDialog from "./family-file-share-dialog";
import FileNameDialog from "./file-rename-dialgog";
import { organizationService } from "@/lib/organizationService";
import { folderService } from "@/lib/folderService";
import { backupService } from "@/lib/backupService";
import { MessageSquare as BiComment } from "lucide-react";
import FileCommentCard from "./file-comment-card";
import RemarksDialog from "./remarks-dialog";
import { SetLockModal, RemoveLockModal, AccessLockModal } from "./lock-modals";
import { getItemPassword } from "@/lib/utils";

// Cache utilities for localStorage
const CACHE_KEY_PREFIX = "profile_pic_cache_";
const THUMBNAIL_CACHE_KEY_PREFIX = "thumbnail_cache_v2_";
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

const FileCardComponent = ({
  file,
  onDelete,
  isTrashView = false,
  handleUnstarred,
  onRestore,
  onPermanentDelete,
  isSharedView = false,
  allFiles = [],
  isOrganizationFile = false,
  organizationRole = null,
  currentUserId = null,
  orgFolders = [],
  onMoveToFolder = null,
  role = "member",
  viewMode = "grid",
  isFamilyFile = false,
  onRefresh = null,
}) => {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const personalFolders = useAppSelector((state) => state.files.folders);
  const foldersList = isOrganizationFile ? orgFolders : personalFolders;
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [profilePictureLoading, setProfilePictureLoading] = useState(false);
  const [signedUrlCache, setSignedUrlCache] = useState(new Map());
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [isDetailDialogOpen, setIsDetailDialogOpen] = useState(false);
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);
  const [isConnectAppsDialogOpen, setIsConnectAppsDialogOpen] = useState(false);
  const [isRenameDialogOpen, setIsRenameDialogOpen] = useState(false);
  const [fileName, setFileName] = useState(null);
  const [fileExtension, setFileExtension] = useState(null);
  const [isMoveToFolderDialogOpen, setIsMoveToFolderDialogOpen] =
    useState(false);
  const [isMovingToFolder, setIsMovingToFolder] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [thumbnailLoading, setThumbnailLoading] = useState(true);
  const [thumbnailError, setThumbnailError] = useState(false);
  const [videoThumbnailUrl, setVideoThumbnailUrl] = useState(null);
  const [videoThumbnailError, setVideoThumbnailError] = useState(false);
  const [thumbnailUrl, setThumbnailUrl] = useState(null);
  const [comment, setComment] = useState("");
  const [isAddCommentOpen, setIsAddCommentOpen] = useState(false);
  const organizationsFromRedux = useAppSelector(
    (state) => state.organization.organizations,
  );
  const [shareInfo, setShareInfo] = useState({});
  const [isLoading, setIsLoading] = useState(false);
  const [isSetLockOpen, setIsSetLockOpen] = useState(false);
  const [isRemoveLockOpen, setIsRemoveLockOpen] = useState(false);
  const [isAccessLockOpen, setIsAccessLockOpen] = useState(false);
  const [isRemarksOpen, setIsRemarksOpen] = useState(false);

  const isOwner =
    (isOrganizationFile && file?.uploaded_by_email === user?.email) ||
    (isFamilyFile && file?.uploaded_by_email === user?.email) ||
    file?.shared_by?.email === user?.email ||
    role === "owner" ||
    role === "admin";

  const itemType = isOrganizationFile ? "organization_file" : isFamilyFile ? "family_file" : "personal_file";

  const fetchShareInfo = async () => {
    try {
      let result;
      if (isOrganizationFile) {
        result = await organizationService.getFileShareInfo(file.id);
      } else if (isFamilyFile) {
        result = await familyService.getFileShareInfo(file.id);
      } else {
        result = await fileService.getFileShareInfo(file.id);
      }

      if (result.success && result.share) {
        setShareInfo(result.share);
      } else {
        setShareInfo(null);
      }
    } catch (error) {
      // Silently handle share info fetch errors
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isDropdownOpen || isShareDialogOpen) {
      fetchShareInfo();
    }
  }, [isDropdownOpen, isShareDialogOpen]);

  useEffect(() => {
    if (isDropdownOpen && (!organizationsFromRedux || organizationsFromRedux.length === 0)) {
      dispatch(fetchOrganizations());
    }
  }, [isDropdownOpen, organizationsFromRedux, dispatch]);

  const sharedOrgIds =
    shareInfo?.shared_with_organizations?.map((org) => org.id) ?? [];

  const filteredOrganizations = organizationsFromRedux?.filter(
    (organization) =>
      !organization.is_active && !sharedOrgIds.includes(organization.id),
  );

  // Check if current user can delete/manage this organization file
  const canManageOrgFile =
    isOrganizationFile &&
    (organizationRole === "admin" ||
      file?.uploaded_by_id === currentUserId ||
      file?.user?.id === currentUserId);

  // Determine file type category for preview
  const fileCategory = useMemo(
    () => getFileTypeCategory(file?.file_type, file?.name),
    [file?.file_type, file?.name],
  );

  const canShowThumbnail = useMemo(
    () => ["image", "video", "pdf"].includes(fileCategory),
    [fileCategory],
  );

  useEffect(() => {
    const generatePreviewUrl = async () => {
      if (file?.file_key) {
        try {
          let fileKey = file.file_key;

          // Robust key extraction from full URLs
          if (fileKey.includes("http")) {
            const urlParts = fileKey.split("/seninbox/");
            if (urlParts.length > 1) {
              fileKey = decodeURIComponent(urlParts[1]);
            } else {
              const url = new URL(fileKey);
              fileKey = decodeURIComponent(
                url.pathname.split("/").slice(2).join("/"),
              );
            }
          }

          const signedUrl = await getSignedUrlBatched(fileKey);
          setPreviewUrl(signedUrl || file.file_url);
        } catch (error) {
          console.error("Failed to generate preview URL:", error);
          setPreviewUrl(file.file_url); // fallback to original URL
        }
      } else {
        setPreviewUrl(file?.file_url || null);
      }
    };

    if (file) {
      generatePreviewUrl();
    }
  }, [file]);

  // Confirmation dialog states
  // Removed - no confirmation needed for permanent delete

  const handleDragStart = (e) => {
    if (isOrganizationFile && !isOwner) return;
    // Create custom drag preview
    const dragPreview = document.createElement("div");
    dragPreview.innerHTML = `
      <div style="
        background: rgba(255, 255, 255, 0.95);
        backdrop-filter: blur(10px);
        border: 2px solid #3b82f6;
        border-radius: 12px;
        padding: 8px 12px;
        font-size: 14px;
        font-weight: 500;
        color: #1f2937;
        box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
        display: flex;
        align-items: center;
        gap: 8px;
        white-space: nowrap;
        max-width: 200px;
        overflow: hidden;
        text-overflow: ellipsis;
      ">
        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
          <path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z"></path>
          <polyline points="14,2 14,8 20,8"></polyline>
        </svg>
        ${file.name}
      </div>
    `;
    dragPreview.style.position = "absolute";
    dragPreview.style.top = "-1000px";
    dragPreview.style.left = "-1000px";
    document.body.appendChild(dragPreview);

    e.dataTransfer.setDragImage(dragPreview.firstElementChild, 10, 10);
    e.dataTransfer.setData("text/plain", file.id.toString());
    e.dataTransfer.effectAllowed = "move";

    // Remove the temporary element after drag starts
    setTimeout(() => {
      document.body.removeChild(dragPreview);
    }, 0);
  };

  // Generate signed URL when user profile picture changes (with localStorage caching)
  useEffect(() => {
    const generateSignedUrl = async () => {
      const sourceProfilePicture = file?.uploaded_by_profile_picture
        ? file.uploaded_by_profile_picture
        : isSharedView
          ? file?.shared_by?.profile_picture
          : user?.profile_picture;

      if (!sourceProfilePicture) {
        setSignedProfilePictureUrl(null);
        return;
      }

      const cacheKey = `profile_image_${sourceProfilePicture}`;

      // In-memory cache (always allowed)
      if (signedUrlCache.has(sourceProfilePicture)) {
        setSignedProfilePictureUrl(signedUrlCache.get(sourceProfilePicture));
        return;
      }

      // localStorage cache (ONLY for non-shared)
      if (!isSharedView) {
        const cachedLocalUrl = getCachedProfilePicture(sourceProfilePicture);
        if (cachedLocalUrl) {
          setSignedProfilePictureUrl(cachedLocalUrl);
          setSignedUrlCache((prev) =>
            new Map(prev).set(sourceProfilePicture, cachedLocalUrl),
          );
          return;
        }
      }

      setProfilePictureLoading(true);

      try {
        let fileKey = sourceProfilePicture;

        // Robust key extraction from full URL
        if (fileKey.includes("http")) {
          const parts = fileKey.split("/seninbox/");
          if (parts.length > 1) {
            fileKey = decodeURIComponent(parts[1]);
          } else {
            try {
              const url = new URL(fileKey);
              fileKey = decodeURIComponent(
                url.pathname.split("/").slice(2).join("/"),
              );
            } catch (e) {
              // Fallback to original
            }
          }
        }

        const signedUrl = await getSignedUrlBatched(fileKey);

        // Cache in memory (always)
        setSignedUrlCache((prev) =>
          new Map(prev).set(sourceProfilePicture, signedUrl),
        );

        // Cache in localStorage (non-shared only)
        if (!isSharedView) {
          setCachedProfilePicture(sourceProfilePicture, signedUrl);
        }

        setSignedProfilePictureUrl(signedUrl);
      } catch (err) {
        console.error("Failed to generate signed URL:", err);
        setSignedProfilePictureUrl(null);
      } finally {
        setProfilePictureLoading(false);
      }
    };

    generateSignedUrl();
    cleanupExpiredCache();
  }, [
    isSharedView,
    user?.profile_picture,
    file?.shared_by?.profile_picture,
  ]);

  // Generate signed URL for thumbnail when file changes
  useEffect(() => {
    const generateThumbnailUrl = async () => {
      if (
        (fileCategory === "image" || fileCategory === "video") &&
        file?.file_key
      ) {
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

          // Robust key extraction from full URLs
          if (fileKey.includes("http")) {
            const urlParts = fileKey.split("/seninbox/");
            if (urlParts.length > 1) {
              fileKey = decodeURIComponent(urlParts[1]);
            } else {
              const url = new URL(fileKey);
              fileKey = decodeURIComponent(
                url.pathname.split("/").slice(2).join("/"),
              );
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
  }, [file.file_key, fileCategory]);

  // Generate video thumbnail from first frame using canvas
  useEffect(() => {
    if (fileCategory !== "video" || !previewUrl) return;

    setVideoThumbnailError(false);
    setVideoThumbnailUrl(null);

    const video = document.createElement("video");
    video.crossOrigin = "anonymous";
    video.preload = "metadata";
    video.muted = true;
    video.src = previewUrl;

    const handleSeeked = () => {
      try {
        const canvas = document.createElement("canvas");
        canvas.width = video.videoWidth || 320;
        canvas.height = video.videoHeight || 180;
        const ctx = canvas.getContext("2d");
        ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
        const dataUrl = canvas.toDataURL("image/jpeg", 0.8);
        setVideoThumbnailUrl(dataUrl);
      } catch (e) {
        setVideoThumbnailError(true);
      } finally {
        video.remove();
      }
    };

    video.addEventListener("loadedmetadata", () => {
      // Seek to 0.5s for a useful first frame
      video.currentTime = 0.5;
    });
    video.addEventListener("seeked", handleSeeked);
    video.addEventListener("error", () => setVideoThumbnailError(true));
    video.load();

    return () => {
      video.removeEventListener("seeked", handleSeeked);
      video.removeEventListener("error", () => setVideoThumbnailError(true));
      video.src = "";
    };
  }, [previewUrl, fileCategory]);

  const [isDownloading, setIsDownloading] = useState(false);

  const handleDownload = async () => {
    setIsDropdownOpen(false); // Close dropdown immediately

    // Check lock first
    if (file.is_locked && !getItemPassword(itemType, file.id)) {
      setIsAccessLockOpen(true);
      return;
    }

    if (file.is_encrypted) {
      try {
        setIsDownloading(true);
        await fileService.downloadEncryptedFile(file);
        return;
      } catch (error) {
        console.error("E2E Download error:", error);
        dispatch(
          showToast({
            message:
              "Decryption failed. Ensure you are using the device where this file was encrypted or shared.",
            type: "error",
          }),
        );
      } finally {
        setIsDownloading(false);
      }
      return;
    }

    // Use the pre-generated download URL with authentication token
    const rawUrl = file.download_url || file.file_url;
    const downloadUrl = getAuthenticatedDownloadUrl(rawUrl);

    const link = document.createElement("a");
    link.href = downloadUrl;
    link.download = file.name;
    link.style.display = "none";
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  // Move to trash (soft delete) - no confirmation needed
  const handleMoveToTrash = async () => {
    setIsDeleting(true);
    setIsDropdownOpen(false); // Close dropdown immediately

    // For organization files, call onDelete which handles the trash operation
    if (isOrganizationFile) {
      // Check permission
      if (!canManageOrgFile) {
        dispatch(
          showToast({
            message: "You can only trash files you uploaded",
            type: "error",
          }),
        );
        setIsDeleting(false);
        return;
      }

      try {
        if (onDelete) {
          await onDelete(file.id);
        }
      } catch (error) {
        console.error("Trash organization file error:", error);
        dispatch(
          showToast({
            message: error.message || "Failed to move file to trash",
            type: "error",
          }),
        );
      } finally {
        setIsDeleting(false);
      }
      return;
    }

    // For family files
    if (isFamilyFile) {
      try {
        const res = await familyService.moveToTrash(file.id);
        dispatch(
          showToast({
            message: res?.message || "File moved to trash",
            type: "success",
          }),
        );
        if (onDelete) {
          onDelete(file.id);
        }
      } catch (error) {
        console.error("Family trash error:", error);
        dispatch(
          showToast({
            message: error.message || "Failed to move file to trash",
            type: "error",
          }),
        );
      } finally {
        setIsDeleting(false);
      }
      return;
    }

    try {
      const res = await fileService.moveToTrash([file.id]);
      if (!res.success) {
        throw new Error(res.message || "Trash failed");
      }
      dispatch(
        showToast({
          message: res?.message || "File(s) trashed successfully",
          type: "success",
        }),
      );
      dispatch(moveFileToTrash(file.id));
      if (onDelete) {
        onDelete(file.id);
      }
    } catch (error) {
      console.error("Move to trash error:", error);
      alert("Failed to move file to trash");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMoveToStarred = async () => {
    setIsDropdownOpen(false); // Close dropdown immediately
    try {
      const result = await fileService.toggleStarred(file.id);
      console.log(result, "result from handleMoveToStarred");
      if (handleUnstarred) {
        handleUnstarred(file.id);
      }
      dispatch(
        showToast({
          message: result.message,
          type: "success",
        }),
      );
      dispatch(moveFileToStarred(file.id));
    } catch (error) {
      console.error("Move to trash error:", error);
      alert("Failed to move file to trash");
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMoveToRoot = async () => {
    try {
      setIsDropdownOpen(false);
      await fileService.updateFile(file.id, { folder: null });
      dispatch(
        updateFile({
          fileId: file.id,
          updatedFile: { folder: null },
        }),
      );
      if (onDelete) {
        onDelete(file.id);
      }
      await dispatch(fetchAllData());
      dispatch(showToast({ message: "File moved to Root", type: "success" }));
    } catch (error) {
      console.error("Error moving file to root:", error);
      dispatch(showToast({ message: "Failed to move file", type: "error" }));
    } finally {
      setIsDeleting(false);
    }
  };

  // Restore from trash
  const handleRestore = async () => {
    setIsRestoring(true);
    setIsDropdownOpen(false); // Close dropdown immediately

    // For organization files, use onRestore callback
    if (isOrganizationFile && onRestore) {
      try {
        await onRestore(file.id);
      } catch (error) {
        console.error("Restore org file error:", error);
        dispatch(
          showToast({
            message: error.message || "Failed to restore file",
            type: "error",
          }),
        );
      } finally {
        setIsRestoring(false);
      }
      return;
    }

    // For family files
    if (isFamilyFile && onRestore) {
      try {
        const res = await familyService.restoreFile(file.id);
        dispatch(
          showToast({
            message: res?.message || "File restored successfully",
            type: "success",
          }),
        );
        onRestore(file.id);
      } catch (error) {
        console.error("Family restore error:", error);
        dispatch(
          showToast({
            message: error.message || "Failed to restore file",
            type: "error",
          }),
        );
      } finally {
        setIsRestoring(false);
      }
      return;
    }

    try {
      const res = await fileService.restoreFromTrash([file.id]);
      if (!res.success) {
        throw new Error(res.message || "Restore failed");
      }
      dispatch(
        showToast({
          message: res?.message || "File(s) restored successfully",
          type: "success",
        }),
      );
      dispatch(restoreFileFromTrash(file.id));
      if (onRestore) {
        onRestore(file.id);
      }
    } catch (error) {
      console.error("Restore error:", error);
      alert("Failed to restore file");
    } finally {
      setIsRestoring(false);
    }
  };

  const handleBackup = async () => {
    setIsDropdownOpen(false);
    try {
      let type = "personal";
      if (isOrganizationFile) type = "organization";
      if (isFamilyFile) type = "family";

      const res = await backupService.backupItems([file.id], [], type);
      if (res.success) {
        dispatch(
          showToast({
            message: "File backed up successfully",
            type: "success",
          }),
        );
        // Refresh data to update is_backed_up status
        dispatch(fetchAllData());
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      console.error("Backup error:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to backup file",
          type: "error",
        }),
      );
    }
  };

  const handleRemoveFromBackup = async () => {
    setIsDropdownOpen(false);
    try {
      let type = "personal";
      if (isOrganizationFile) type = "organization";
      if (isFamilyFile) type = "family";

      const res = await backupService.removeFromBackup([], [], {
        originalFileIds: [file.id],
        type: type,
      });

      if (res.success) {
        dispatch(
          showToast({
            message: "File removed from backup successfully",
            type: "success",
          }),
        );
        // Refresh data to update is_backed_up status
        dispatch(fetchAllData());
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      console.error("Remove from backup error:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to remove file from backup",
          type: "error",
        }),
      );
    }
  };

  // Permanent delete
  const handlePermanentDelete = async () => {
    setIsDeleting(true);
    setIsDropdownOpen(false); // Close dropdown immediately

    // For organization files, use onPermanentDelete callback
    if (isOrganizationFile && onPermanentDelete) {
      try {
        await onPermanentDelete(file.id);
      } catch (error) {
        console.error("Permanent delete org file error:", error);
        dispatch(
          showToast({
            message: error.message || "Failed to delete file",
            type: "error",
          }),
        );
      } finally {
        setIsDeleting(false);
      }
      return;
    }

    // For family files
    if (isFamilyFile && onPermanentDelete) {
      try {
        onPermanentDelete(file.id);
      } catch (error) {
        console.error("Family permanent delete error:", error);
        dispatch(
          showToast({
            message: error.message || "Failed to delete file",
            type: "error",
          }),
        );
      } finally {
        setIsDeleting(false);
      }
      return;
    }

    try {
      const res = await fileService.permanentlyDelete([file.id]);
      if (!res.success) {
        throw new Error(res.message || "Permanent Delete failed");
      }
      dispatch(
        showToast({
          message: res?.message || "File(s) permanently deleted",
          type: "success",
        }),
      );
      dispatch(removeFileFromTrash(file.id));
      if (onPermanentDelete) {
        onPermanentDelete(file.id);
      }
    } catch (error) {
      console.error("Permanent delete error:", error);
      alert("Failed to permanently delete file");
    } finally {
      setIsDeleting(false);
    }
  };

  // Move file to folder
  const handleMoveToFolder = async (folderId) => {
    setIsMovingToFolder(true);
    setIsMoveToFolderDialogOpen(false);
    try {
      if (isOrganizationFile && onMoveToFolder) {
        await onMoveToFolder(file.id, folderId);
      } else if (!isOrganizationFile) {
        await fileService.updateFile(file.id, { folder: folderId });
        dispatch(
          updateFile({
            fileId: file.id,
            updatedFile: { folder: folderId },
          }),
        );
        if (onDelete && folderId !== file.folder) {
          onDelete(file.id);
        }
        await dispatch(fetchAllData());
      }
      dispatch(
        showToast({
          message: "File moved successfully",
          type: "success",
        }),
      );
    } catch (error) {
      console.error("Move to folder error:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to move file",
          type: "error",
        }),
      );
    } finally {
      setIsMovingToFolder(false);
    }
  };

  const handlePreview = () => {
    setIsDropdownOpen(false); // Close dropdown immediately
    setIsShareDialogOpen(false); // Close share dialog if open
    setIsDetailDialogOpen(false); // Close detail dialog if open

    // Check lock first
    if (file.is_locked && !getItemPassword(itemType, file.id)) {
      setIsAccessLockOpen(true);
      return;
    }

    // Open preview dialog for supported types, otherwise open in new tab
    const shouldPreview =
      fileCategory === "document" ||
      fileCategory === "image" ||
      fileCategory === "video" ||
      fileCategory === "audio" ||
      fileCategory === "archive" ||
      fileCategory === "executable" ||
      fileCategory === "unknown" ||
      fileCategory === "text" ||
      fileCategory === "code" ||
      (fileCategory === "pdf" && user?.pdf_open === "preview");

    if (shouldPreview) {
      setPreviewFile(file);
      setIsPreviewDialogOpen(true);
    } else if (fileCategory === "pdf" && user?.pdf_open === "new_page") {
      window.open(previewUrl, "_blank");
    } else {
      handleDownload();
    }
  };

  const handleCardClick = (e) => {
    // Don't trigger if any dialogs are open
    if (
      isShareDialogOpen ||
      isDetailDialogOpen ||
      isPreviewDialogOpen ||
      isAccessLockOpen ||
      isSetLockOpen ||
      isRemoveLockOpen ||
      isRenameDialogOpen ||
      isAddCommentOpen ||
      isMoveToFolderDialogOpen ||
      isConnectAppsDialogOpen
    ) {
      return;
    }

    // Don't trigger if clicking on dropdown menu, buttons, or other interactive elements
    if (
      e.target.closest("[data-radix-collection-item]") || // Radix UI dropdown items
      e.target.closest('[role="menu"]') ||
      e.target.closest("button") ||
      e.target.closest("input") ||
      e.target.closest("[data-radix-menu-content]") || // Radix UI menu content
      e.target.closest("[data-radix-dropdown-menu-content]") // Radix UI dropdown content
    ) {
      return;
    }

    handlePreview();
  };

  const handlePreviewNavigate = (newFile) => {
    setPreviewFile(newFile);
  };

  // Format file size
  const formatFileSize = (bytes) => {
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  // Format date
  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return "Today";
    if (diffDays === 2) return "Yesterday";
    if (diffDays <= 7) return `${diffDays - 1} days ago`;
    return date.toLocaleDateString();
  };

  const handleRename = () => {
    const originalName = file.name;
    const lastDotIndex = originalName.lastIndexOf(".");

    const baseName =
      lastDotIndex !== -1 ? originalName.slice(0, lastDotIndex) : originalName;

    const extension =
      lastDotIndex !== -1 ? originalName.slice(lastDotIndex) : "";

    setIsRenameDialogOpen(true);
    setFileName(baseName);
    setFileExtension(extension);
  };

  const handleRenameOrganizationFile = async () => {
    if (!fileName) return;
    try {
      const finalName = `${fileName}${fileExtension}`;
      const res = await organizationService.renameFile(file.id, finalName);
      if (!res.success) {
        throw new Error(res.message || "Rename failed");
      }
      dispatch(
        showToast({
          message: res?.message || "File renamed successfully",
          type: "success",
        }),
      );
      setIsRenameDialogOpen(false);
      setFileName("");
      file.name = fileName;
    } catch (error) {
      console.error("Rename file error:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to rename file",
          type: "error",
        }),
      );
    }
  };

  const handleRenameFile = async () => {
    if (!fileName) return;
    try {
      const finalName = `${fileName}${fileExtension}`;
      let res;
      if (isFamilyFile) {
        res = await familyService.renameFile(file.id, finalName);
      } else {
        res = await fileService.renameFile(file.id, finalName);
      }

      if (!res.success) {
        throw new Error(res.message || "Rename failed");
      }
      dispatch(
        showToast({
          message: res?.message || "File renamed successfully",
          type: "success",
        }),
      );

      if (!isFamilyFile) {
        dispatch(
          updateFileName({
            fileId: file.id,
            name: fileName,
          }),
        );
      }
      setIsRenameDialogOpen(false);
      setFileName("");
      if (onDelete) onDelete(); // Refresh list for family files
    } catch (error) {
      console.error("Rename file error:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to rename file",
          type: "error",
        }),
      );
    }
  };

  const handleAddComment = async () => {
    if (!comment) return;
    try {
      let res;
      if (isFamilyFile) {
        res = await familyService.updateFile(file.id, { comment });
      } else {
        res = await fileService.addFileComment(file.id, comment);
      }

      if (!res.success) {
        throw new Error(res.message || "Add comment failed");
      }
      dispatch(
        showToast({
          message: res?.message || "Comment added successfully",
          type: "success",
        }),
      );

      if (!isFamilyFile) {
        dispatch(
          updateComment({
            fileId: file.id,
            comment: comment,
          }),
        );
      } else {
        file.comment = comment;
      }
      setIsAddCommentOpen(false);
      setComment("");
    } catch (error) {
      console.error("Add comment error:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to add comment",
          type: "error",
        }),
      );
    }
  };

  const handleAddOrganizationComment = async () => {
    if (!comment) return;
    try {
      const res = await organizationService.addFileComment(file.id, comment);
      if (!res.success) {
        throw new Error(res.message || "Add comment failed");
      }
      dispatch(
        showToast({
          message: res?.message || "Comment added successfully",
          type: "success",
        }),
      );
      file.comment = res.file.comment;
      setIsAddCommentOpen(false);
      setComment("");
    } catch (error) {
      console.error("Add comment error:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to add comment",
          type: "error",
        }),
      );
    }
  };

  const handleSendToOrganization = async (id) => {
    setIsLoading(true);
    try {
      const result = await organizationService.shareFile(
        file.id,
        "private",
        [],
        [],
        [id],
      );
      if (result.success) {
        dispatch(
          showToast({
            message: "File shared successfully",
            type: "success",
          }),
        );
        setIsDropdownOpen(false);
        fetchShareInfo();
      }
    } catch (error) {
      console.error("Error sharing file:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to share file",
          type: "error",
        }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (viewMode === "list") {
    return (
      <>
        <div
          className="flex items-center justify-between p-3 bg-card border-b border-border transition-colors cursor-pointer group"
          onClick={handleCardClick}
          draggable
          onDragStart={handleDragStart}
          onContextMenu={(e) => {
            e.preventDefault();
            setIsDropdownOpen(true);
          }}
        >
          <div className="flex items-center gap-4 flex-1 min-w-0">
            {/* File Icon/Thumbnail */}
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

            {/* Name */}
            <div className="flex-1 min-w-0">
              <p
                className="font-medium text-sm text-foreground truncate"
                title={file.name}
              >
                {file.name}
              </p>
              {file.is_locked && (
                <div className="item-lock-badge ml-2" title="Locked">
                  <Lock size={10} />
                </div>
              )}
            </div>

            {/* Size */}
            <div className="w-20 sm:w-24 text-xs text-gray-500 hidden sm:block truncate">
              {file.file_size_display ||
                formatFileSize(file.size || file.file_size)}
            </div>

            {/* Type */}
            <div className="w-20 sm:w-24 text-xs text-gray-500 hidden md:block truncate">
              {file.file_type || fileCategory || "File"}
            </div>

            {/* Date */}
            <div className="w-24 sm:w-32 text-xs text-gray-500 hidden sm:block truncate">
              {formatDate(
                file.updated_at || file.created_at || file.uploaded_at,
              )}
            </div>
          </div>

          <div className="flex items-center gap-3 ml-4 w-28 sm:w-36 shrink-0 justify-end">
            <div className="flex items-center gap-1 shrink-0">
              {/* Starred Indicator */}
              {file.is_starred && (
                <Star
                  size={14}
                  className="text-yellow-400 fill-yellow-400 shrink-0"
                />
              )}
              {/* Comment Indicator */}
              {file.comment && (
                <MessageCircle
                  size={14}
                  title={file.comment}
                  className="text-teal-500 shrink-0"
                />
              )}
            </div>

            {/* Actions */}
            <div className="flex items-center gap-2">
              {/* Hover Actions */}
              <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                {/* Only show download if not in trash */}
                {!isTrashView && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDownload();
                    }}
                    className="p-1.5 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-full transition-colors"
                    title="Download"
                  >
                    <DownloadIcon size={16} />
                  </button>
                )}
                {!isTrashView && (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsShareDialogOpen(true);
                    }}
                    className="p-1.5 text-gray-400 hover:text-teal-600 hover:bg-teal-50 rounded-full transition-colors"
                    title="Share"
                  >
                    <UserPlus size={16} />
                  </button>
                )}
              </div>

              {/* Dropdown Menu */}
              <DropdownMenu
                open={isDropdownOpen}
                onOpenChange={setIsDropdownOpen}
              >
                <DropdownMenuTrigger
                  asChild
                  onClick={(e) => e.stopPropagation()}
                >
                  <button className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 cursor-pointer transition-colors outline-none focus:ring-2 focus:ring-teal-500/20">
                    <MoreVertical size={18} />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="w-56 shadow-xl border-gray-100 bg-card"
                >
                  {!isTrashView ? (
                    <>
                      <DropdownMenuItem
                        onClick={handlePreview}
                        className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                      >
                        <Eye className="mr-2 h-4 w-4" />
                        <span>Preview</span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={handleDownload}
                        className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                      >
                        <DownloadIcon className="mr-2 h-4 w-4" />
                        <span>Download</span>
                      </DropdownMenuItem>

                      {/* Share Option */}
                      {(isOwner || canManageOrgFile) && (
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsShareDialogOpen(true);
                          }}
                          className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                        >
                          <UserPlus className="mr-2 h-4 w-4" />
                          <span>Share</span>
                        </DropdownMenuItem>
                      )}

                      <DropdownMenuSeparator />

                      {/* Rename Option */}
                      {(isOwner || canManageOrgFile) && (
                        <DropdownMenuItem
                          onClick={(e) => {
                            e.stopPropagation();
                            if (isOrganizationFile && !canManageOrgFile) {
                              dispatch(
                                showToast({
                                  message:
                                    "You don't have permission to rename this file",
                                  type: "error",
                                }),
                              );
                              return;
                            }
                            setFileName(file.name);
                            setFileExtension(file.name.split(".").pop());
                            setIsRenameDialogOpen(true);
                          }}
                          className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                        >
                          <Edit className="mr-2 h-4 w-4" />
                          <span>Rename</span>
                        </DropdownMenuItem>
                      )}

                      {/* Add Comment */}
                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          setComment(file.comment || "");
                          setIsAddCommentOpen(true);
                        }}
                        className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                      >
                        <BiComment className="mr-2 h-4 w-4" />
                        <span>
                          {file.comment ? "Edit Comment" : "Add Comment"}
                        </span>
                      </DropdownMenuItem>

                      {!isTrashView && (
                        <DropdownMenuItem
                          className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsRemarksOpen(true);
                          }}
                        >
                          <MessageSquare className="mr-2 h-4 w-4" />
                          <span>Remarks</span>
                        </DropdownMenuItem>
                      )}

                      {!isTrashView && (
                        <DropdownMenuItem
                          className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                          onClick={(e) => {
                            e.stopPropagation();
                            if (file.is_locked) {
                              setIsRemoveLockOpen(true);
                            } else {
                              setIsSetLockOpen(true);
                            }
                          }}
                        >
                          {file.is_locked ? (
                            <>
                              <Unlock className="mr-2 h-4 w-4" />
                              <span>Remove Lock</span>
                            </>
                          ) : (
                            <>
                              <Lock className="mr-2 h-4 w-4" />
                              <span>Lock File</span>
                            </>
                          )}
                        </DropdownMenuItem>
                      )}

                      {/* Move to Folder */}
                      {isOrganizationFile && (isOwner || canManageOrgFile) && (
                        <DropdownMenuSub>
                          <DropdownMenuSubTrigger className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20">
                            <Folder className="mr-2 h-4 w-4" />
                            <span>Move to</span>
                          </DropdownMenuSubTrigger>
                          <DropdownMenuSubContent className="w-48 max-h-[200px] overflow-y-auto shadow-xl border-gray-100 bg-card">
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation();
                                handleMoveToFolder(null); // Move to root
                              }}
                              className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                            >
                              <Folder className="mr-2 h-4 w-4" />
                              <span>Root Directory</span>
                            </DropdownMenuItem>
                            {orgFolders
                              .filter((f) => f.id !== file.folder)
                              .map((folder) => (
                                <DropdownMenuItem
                                  key={folder.id}
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    handleMoveToFolder(folder.id);
                                  }}
                                  className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                                >
                                  <Folder className="mr-2 h-4 w-4" />
                                  <span>{folder.name}</span>
                                </DropdownMenuItem>
                              ))}
                          </DropdownMenuSubContent>
                        </DropdownMenuSub>
                      )}

                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          file.is_backed_up
                            ? handleRemoveFromBackup()
                            : handleBackup();
                        }}
                        className={`gap-2 cursor-pointer ${file.is_backed_up ? "text-red-400 focus:bg-red-400/20" : "focus:bg-blue-500/20"}`}
                      >
                        <Shield
                          className={`w-4 h-4 ${file.is_backed_up ? "text-red-400" : "text-blue-400"}`}
                        />
                        <span>
                          {file.is_backed_up ? "Remove from Backup" : "Backup"}
                        </span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveToStarred();
                        }}
                        className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                      >
                        <Star
                          className={`mr-2 h-4 w-4 ${file.is_starred ? "fill-yellow-400 text-yellow-400" : ""}`}
                        />
                        <span>
                          {file.is_starred
                            ? "Remove from Starred"
                            : "Add to Starred"}
                        </span>
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsDetailDialogOpen(true);
                        }}
                        className="cursor-pointer focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                      >
                        <Info className="mr-2 h-4 w-4" />
                        <span>Details</span>
                      </DropdownMenuItem>

                      <DropdownMenuSeparator />

                      {/* Delete Option */}
                      {(!isOrganizationFile || canManageOrgFile) && (
                        <DropdownMenuLabel
                          className={`flex items-center gap-2 px-3 py-2 rounded cursor-pointer ${
                            isDeleting
                              ? "opacity-50 cursor-not-allowed"
                              : "text-red-500 hover:bg-sidebar"
                          }`}
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveToTrash();
                          }}
                          disabled={isDeleting}
                        >
                          <Trash size={15} />{" "}
                          {isDeleting ? "Moving..." : "Move to Trash"}
                        </DropdownMenuLabel>
                      )}
                    </>
                  ) : (
                    <>
                      {/* Trash View Options */}
                      <DropdownMenuItem
                        onClick={handleRestore}
                        className="cursor-pointer text-teal-600 focus:bg-teal-50 focus:text-teal-700 dark:focus:bg-teal-900/20"
                      >
                        <RotateCcw className="mr-2 h-4 w-4" />
                        <span>Restore</span>
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        onClick={handlePermanentDelete}
                        className="cursor-pointer text-red-600 focus:bg-red-50 focus:text-red-700 dark:focus:bg-red-900/20"
                      >
                        <Trash className="mr-2 h-4 w-4" />
                        <span>Delete Forever</span>
                      </DropdownMenuItem>
                    </>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>
          </div>

          {/* Dialogs reused from Grid View */}
          <ShareDialog
            isOpen={isShareDialogOpen}
            onClose={() => setIsShareDialogOpen(false)}
            file={file}
            //   organizations={filteredOrganizations}
            //   shareInfo={shareInfo}
            //   isLoading={isLoading}
          />

          {isOrganizationFile && (
            <OrgFileShareDialog
              isOpen={isShareDialogOpen}
              onClose={() => setIsShareDialogOpen(false)}
              file={file}
              fetchShareInfo={fetchShareInfo}
            />
          )}

          {isFamilyFile && (
            <FamilyFileShareDialog
              isOpen={isShareDialogOpen}
              onClose={() => setIsShareDialogOpen(false)}
              file={file}
              fetchShareInfo={fetchShareInfo}
            />
          )}

          {previewFile && (
            <FilePreviewDialog
              isOpen={isPreviewDialogOpen}
              onClose={() => setIsPreviewDialogOpen(false)}
              file={previewFile}
              files={allFiles}
              onNavigate={handlePreviewNavigate}
              //   user={user}
            />
          )}

          <FileInfoCard
            isOpen={isDetailDialogOpen}
            onClose={() => setIsDetailDialogOpen(false)}
            file={file}
            isOrgFile={isOrganizationFile}
            isFamilyFile={isFamilyFile}
            //   signedProfilePictureUrl={signedProfilePictureUrl}
          />

          <FileNameDialog
            isOpen={isRenameDialogOpen}
            onClose={() => setIsRenameDialogOpen(false)}
            fileName={fileName}
            setFileName={setFileName}
            //   fileExtension={fileExtension}
            handleRename={
              isOrganizationFile
                ? handleRenameOrganizationFile
                : handleRenameFile
            }
          />

          <FileCommentCard
            isOpen={isAddCommentOpen}
            onClose={() => setIsAddCommentOpen(false)}
            comment={comment}
            setComment={setComment}
            handleAddComment={
              isOrganizationFile
                ? handleAddOrganizationComment
                : handleAddComment
            }
          />

          <SetLockModal
            isOpen={isSetLockOpen}
            onClose={() => setIsSetLockOpen(false)}
            itemType={itemType}
            itemId={file.id}
            itemName={file.name}
            onSuccess={() => {
              dispatch(showToast({ message: "File locked successfully", type: "success" }));
              dispatch(updateFile({ fileId: file.id, updatedFile: { is_locked: true } }));
              dispatch(fetchAllData());
              if (onRefresh) onRefresh();
            }}
          />

          <RemoveLockModal
            isOpen={isRemoveLockOpen}
            onClose={() => setIsRemoveLockOpen(false)}
            itemType={itemType}
            itemId={file.id}
            itemName={file.name}
            onSuccess={() => {
              dispatch(showToast({ message: "Lock removed successfully", type: "success" }));
              dispatch(updateFile({ fileId: file.id, updatedFile: { is_locked: false } }));
              dispatch(fetchAllData());
              if (onRefresh) onRefresh();
            }}
          />

          <AccessLockModal
            isOpen={isAccessLockOpen}
            onClose={() => setIsAccessLockOpen(false)}
            itemType={itemType}
            itemId={file.id}
            itemName={file.name}
            onSuccess={() => {
              handlePreview();
            }}
          />
        </div>
      </>
    );
  }

  return (
    <div
      className="rounded-lg shadow-sm overflow-hidden flex flex-col bg-secondary cursor-pointer hover:shadow-md transition-shadow group"
      draggable
      onDragStart={handleDragStart}
      onClick={handleCardClick}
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
          <DropdownMenu open={isDropdownOpen} onOpenChange={setIsDropdownOpen}>
            <DropdownMenuTrigger asChild>
              <MoreVertical
                size={18}
                className="text-gray-500 dark:text-gray-400"
              />
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="start"
              className="border-0 shadow-lg bg-card w-full max-w-xs sm:max-w-sm md:max-w-md"
            >
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="cursor-pointer flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar transition-colors">
                  <Move size={15} />
                  Open With
                </DropdownMenuSubTrigger>

                <DropdownMenuSubContent className="bg-card border-none w-full max-w-xs sm:max-w-sm">
                  <DropdownMenuItem
                    className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePreview();
                    }}
                  >
                    <Eye size={15} /> Preview
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePreview();
                    }}
                  >
                    <ExternalLink size={15} /> Open in new tab
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                  <DropdownMenuItem
                    className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsDropdownOpen(false);
                      setIsConnectAppsDialogOpen(true);
                    }}
                  >
                    <Plus size={15} /> Connect more apps
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              <DropdownMenuSeparator />

              <DropdownMenuLabel
                className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar cursor-pointer"
                onClick={(e) => {
                  e.stopPropagation();
                  handleDownload();
                }}
              >
                <DownloadIcon size={15} /> Download
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              {!isSharedView && (!isOrganizationFile || isOwner) && (
                <>
                  <DropdownMenuItem
                    className={`flex items-center gap-2 px-3 py-2 rounded ${file.is_backed_up ? "text-red-400 hover:bg-red-500/10" : "hover:bg-sidebar"}`}
                    onClick={(e) => {
                      e.stopPropagation();
                      file.is_backed_up
                        ? handleRemoveFromBackup()
                        : handleBackup();
                    }}
                  >
                    <Shield
                      size={15}
                      className={file.is_backed_up ? "text-red-400" : ""}
                    />
                    {file.is_backed_up ? "Remove from Backup" : "Backup"}
                  </DropdownMenuItem>
                  <DropdownMenuSeparator />
                </>
              )}

              {!isSharedView && (!isOrganizationFile || isOwner) && (
                <DropdownMenuItem
                  className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDropdownOpen(false);
                    setIsPreviewDialogOpen(false);
                    setPreviewFile(null);
                    setIsShareDialogOpen(true);
                  }}
                >
                  <Users size={15} /> Share
                </DropdownMenuItem>
              )}

              {!isSharedView && (!isOrganizationFile || isOwner) && (
                <DropdownMenuItem
                  className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDropdownOpen(false);
                    setIsPreviewDialogOpen(false);
                    setPreviewFile(null);
                    handleRename();
                  }}
                >
                  <Pencil size={15} /> Rename
                </DropdownMenuItem>
              )}

              {!isSharedView && (!isOrganizationFile || isOwner) && (
                <DropdownMenuItem
                  className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDropdownOpen(false);
                    setIsPreviewDialogOpen(false);
                    setPreviewFile(null);
                    setComment(file.comment);
                    setIsAddCommentOpen(true);
                  }}
                >
                  <BiComment size={15} /> Add Comment
                </DropdownMenuItem>
              )}

              {!isTrashView && (
                <DropdownMenuItem
                  className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsRemarksOpen(true);
                  }}
                >
                  <MessageSquare size={15} /> Remarks
                </DropdownMenuItem>
              )}

              {!isTrashView && (
                <DropdownMenuItem
                  className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDropdownOpen(false);
                    setIsPreviewDialogOpen(false);
                    setPreviewFile(null);
                    if (file.is_locked) {
                      setIsRemoveLockOpen(true);
                    } else {
                      setIsSetLockOpen(true);
                    }
                  }}
                >
                  {file.is_locked ? (
                    <>
                      <Unlock size={15} /> Remove Lock
                    </>
                  ) : (
                    <>
                      <Lock size={15} /> Lock File
                    </>
                  )}
                </DropdownMenuItem>
              )}
              {!isSharedView && isOrganizationFile && isOwner && (
                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar">
                    <Send size={15} /> Send To
                  </DropdownMenuSubTrigger>
                  <DropdownMenuSubContent className="bg-card border-none w-full max-w-xs sm:max-w-sm">
                    {filteredOrganizations?.length > 0 ? (
                      filteredOrganizations?.map((organization) => (
                        <DropdownMenuItem
                          key={organization.id}
                          className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsDropdownOpen(false);
                            setIsPreviewDialogOpen(false);
                            setPreviewFile(null);
                            handleSendToOrganization(organization.id);
                          }}
                        >
                          {organization.name}
                        </DropdownMenuItem>
                      ))
                    ) : (
                      <DropdownMenuItem className="flex items-center gap-2 px-3 py-2 rounded bg-card hover:bg-sidebar">
                        No organizations found
                      </DropdownMenuItem>
                    )}
                  </DropdownMenuSubContent>
                </DropdownMenuSub>
              )}

              {!isTrashView && !isOrganizationFile && (
                <DropdownMenuItem
                  className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsDropdownOpen(false);
                    setIsPreviewDialogOpen(false);
                    setPreviewFile(null);
                    handleMoveToStarred();
                  }}
                >
                  <Star size={15} /> {file.is_starred ? "Unstarred" : "Starred"}
                </DropdownMenuItem>
              )}

              {/* File Info */}
              <DropdownMenuSub>
                <DropdownMenuSubTrigger className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar">
                  <HelpCircle size={15} /> File Information
                </DropdownMenuSubTrigger>
                <DropdownMenuSubContent className="bg-card border-none w-full max-w-xs sm:max-w-sm">
                  <DropdownMenuItem
                    className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsPreviewDialogOpen(false);
                      setPreviewFile(null);
                      setIsShareDialogOpen(false);
                      setIsDetailDialogOpen(true);
                    }}
                  >
                    <Info size={15} /> Details
                  </DropdownMenuItem>
                </DropdownMenuSubContent>
              </DropdownMenuSub>

              {/* Move to folder */}
              {(!isOrganizationFile || isOwner) &&
                !isTrashView &&
                !isFamilyFile &&
                foldersList?.length > 0 && (
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar">
                      <Folder size={15} /> Move to Folder
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="bg-card border-none w-full max-w-xs sm:max-w-sm max-h-60 overflow-y-auto">
                      <DropdownMenuItem
                        className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                        onClick={(e) => {
                          e.stopPropagation();
                          setIsDropdownOpen(false);
                          isOrganizationFile
                            ? handleMoveToFolder(null)
                            : handleMoveToRoot();
                        }}
                      >
                        <Folder size={15} /> Root (No Folder)
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {foldersList.map((folder) => (
                        <DropdownMenuItem
                          key={folder.id}
                          className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar"
                          onClick={(e) => {
                            e.stopPropagation();
                            setIsDropdownOpen(false);
                            handleMoveToFolder(folder.id);
                          }}
                          disabled={
                            (isOrganizationFile
                              ? file.folder_id
                              : file.folder) === folder.id
                          }
                        >
                          <Folder size={15} /> {folder.name}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                )}

              <DropdownMenuSeparator />

              {isTrashView ? (
                <>
                  <DropdownMenuLabel
                    className={`flex items-center gap-2 px-3 py-2 rounded cursor-pointer ${
                      isRestoring
                        ? "opacity-50 cursor-not-allowed"
                        : "text-green-600 hover:bg-sidebar"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleRestore();
                    }}
                    disabled={isRestoring}
                  >
                    <RotateCcw size={15} />{" "}
                    {isRestoring ? "Restoring..." : "Restore"}
                  </DropdownMenuLabel>

                  <DropdownMenuLabel
                    className={`flex items-center gap-2 px-3 py-2 rounded cursor-pointer ${
                      isDeleting
                        ? "opacity-50 cursor-not-allowed"
                        : "text-red-500 hover:bg-sidebar"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handlePermanentDelete();
                    }}
                    disabled={isDeleting}
                  >
                    <Trash size={15} /> Delete Forever
                  </DropdownMenuLabel>
                </>
              ) : (
                // Only show delete for non-org files, or org files where user has permission
                (!isOrganizationFile || canManageOrgFile) && (
                  <DropdownMenuLabel
                    className={`flex items-center gap-2 px-3 py-2 rounded cursor-pointer ${
                      isDeleting
                        ? "opacity-50 cursor-not-allowed"
                        : "text-red-500 hover:bg-sidebar"
                    }`}
                    onClick={(e) => {
                      e.stopPropagation();
                      handleMoveToTrash();
                    }}
                    disabled={isDeleting}
                  >
                    <Trash size={15} />{" "}
                    {isDeleting ? "Moving..." : "Move to Trash"}
                  </DropdownMenuLabel>
                )
              )}
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* File Thumbnail/Preview */}
      <div className="px-4 flex justify-center items-center h-36 bg-secondary-background rounded-md mb-1 overflow-hidden relative">
        <div className="absolute right-2 top-2 z-20 flex flex-col items-end gap-1">
          {file.is_starred && <Star size={18} color="#FACC15" fill="#FACC15" />}
          {file.comment && (
            <div
              title={file.comment}
              className="flex items-center gap-1 bg-teal-500/90 text-white text-[10px] font-semibold px-1.5 py-0.5 rounded-full shadow-md backdrop-blur-sm"
            >
              <MessageCircle size={10} className="shrink-0" />
            </div>
          )}
        </div>
        {/* Show thumbnail for images */}
        {fileCategory === "image" && !thumbnailError ? (
          <>
            {thumbnailLoading && (
              <div className="absolute inset-0 flex items-center justify-center bg-secondary-background">
                <Loader2 size={24} className="animate-spin text-gray-400" />
              </div>
            )}
            <img
              src={thumbnailUrl || previewUrl || file.file_url}
              alt={file.name}
              className={`w-full h-full object-cover transition-opacity duration-200 ${
                thumbnailLoading && !previewUrl ? "opacity-0" : "opacity-100"
              }`}
              onLoad={() => setThumbnailLoading(false)}
              onError={() => {
                setThumbnailError(true);
                setThumbnailLoading(false);
              }}
              draggable={false}
            />
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <Eye size={32} className="text-white drop-shadow-lg" />
              </div>
            </div>
          </>
        ) : fileCategory === "pdf" ? (
          <>
            {/* PDF icon with distinctive styling */}
            {/* <div className="flex flex-col items-center justify-center gap-2">
              <div className="w-16 h-20 bg-white dark:bg-gray-200 rounded shadow-sm flex flex-col items-center justify-center relative">
                <div className="absolute top-0 right-0 w-0 h-0 border-l-[12px] border-l-transparent border-b-[12px] border-b-gray-200 dark:border-b-gray-300"></div>
                <FileText size={28} className="text-red-500" />
                <span className="text-[10px] font-bold text-red-500 mt-1">
                  PDF
                </span>
              </div>
            </div> */}
            <div className="flex flex-col items-center justify-center p-6 bg-red-50/50 dark:bg-red-950/20 rounded-xl">
              <FileTypeIcon filename={file.name} size={52} />
            </div>
            {/* Hover overlay */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <Eye
                  size={32}
                  className="text-gray-700 dark:text-white drop-shadow-lg"
                />
              </div>
            </div>
          </>
        ) : fileCategory === "audio" ? (
          <>
            {/* Audio file styling */}
            <div className="flex items-center justify-center">
              <div className="w-20 h-20 rounded-full bg-linear-to-br from-purple-500 to-pink-500 flex items-center justify-center shadow-xl ring-4 ring-purple-500/20">
                <Music size={40} className="text-white" />
              </div>
            </div>
            {/* No hover overlay for audio since preview is disabled */}
          </>
        ) : fileCategory === "video" ? (
          <>
            {videoThumbnailUrl && !videoThumbnailError ? (
              <img
                src={videoThumbnailUrl}
                alt={file.name}
                className="w-full h-full object-cover"
                draggable={false}
              />
            ) : (
              <div className="flex items-center justify-center">
                <div className="w-20 h-20 rounded-full bg-linear-to-br from-blue-500 to-indigo-600 flex items-center justify-center shadow-xl ring-4 ring-blue-500/20">
                  <Video size={40} className="text-white" />
                </div>
              </div>
            )}
            {/* Play button overlay on hover */}
            <div className="absolute inset-0 bg-black/0 group-hover:bg-black/30 transition-colors flex items-center justify-center">
              <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                <div className="w-12 h-12 rounded-full bg-white/90 flex items-center justify-center shadow-lg">
                  <Video size={20} className="text-blue-600 ml-1" />
                </div>
              </div>
            </div>
          </>
        ) : fileCategory === "archive" ? (
          <div className="flex items-center justify-center">
            <div className="w-20 h-20 rounded-2xl bg-linear-to-br from-amber-400 to-orange-600 flex items-center justify-center shadow-xl ring-4 ring-amber-500/20 rotate-3">
              <Archive size={40} className="text-white -rotate-3" />
            </div>
          </div>
        ) : fileCategory === "executable" ? (
          <div className="flex items-center justify-center">
            <div className="w-20 h-20 rounded-xl bg-linear-to-br from-slate-600 to-slate-800 flex items-center justify-center shadow-xl ring-4 ring-slate-500/20">
              <Cpu size={40} className="text-white" />
            </div>
          </div>
        ) : fileCategory === "document" ? (
          <>
            {/* Default file icon based on type */}
            <div className="flex flex-col items-center justify-center p-6 bg-blue-50/50 dark:bg-blue-950/20 rounded-xl">
              <FileTypeIcon filename={file.name} size={52} />
            </div>
            {/* Hover overlay for supported preview types */}
            {isPreviewSupported(fileCategory) && (
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Eye
                    size={32}
                    className="text-gray-700 dark:text-white drop-shadow-lg"
                  />
                </div>
              </div>
            )}
          </>
        ) : (
          <>
            {/* Default file icon based on type */}
            <div className="flex flex-col items-center justify-center p-6 bg-gray-50/50 dark:bg-gray-950/20 rounded-xl">
              {getFileIcon(fileCategory, 52, file?.name)}
            </div>
            {/* Hover overlay for supported preview types */}
            {isPreviewSupported(fileCategory) && (
              <div className="absolute inset-0 bg-black/0 group-hover:bg-black/10 transition-colors flex items-center justify-center">
                <div className="opacity-0 group-hover:opacity-100 transition-opacity">
                  <Eye
                    size={32}
                    className="text-gray-700 dark:text-white drop-shadow-lg"
                  />
                </div>
              </div>
            )}
          </>
        )}
      </div>

      {/* Footer */}
      <div className="flex items-center gap-2 px-4 py-3 border-t border-gray-200 dark:border-gray-700 text-xs text-gray-500">
        <div className="w-5 h-5 rounded-full overflow-hidden flex items-center justify-center bg-gray-50">
          {profilePictureLoading ? (
            <div className="w-3 h-3 border border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
          ) : signedProfilePictureUrl ? (
            <img
              src={signedProfilePictureUrl}
              alt="Profile"
              className="w-full h-full object-cover"
              onError={(e) => {
                console.error(
                  "File card profile image failed to load, falling back...",
                  e.target.src,
                );
                // Clear state to force fallback
                setSignedProfilePictureUrl(null);
                // Try to clear localStorage cache for this URL if possible
                try {
                  const sourceProfilePicture = file?.uploaded_by_profile_picture
                    ? file.uploaded_by_profile_picture
                    : isSharedView
                      ? file?.shared_by?.profile_picture
                      : user?.profile_picture;
                  if (sourceProfilePicture) {
                    localStorage.removeItem(
                      `profile_pic_cache_${btoa(sourceProfilePicture)}`,
                    );
                  }
                } catch (err) {
                  // Ignore
                }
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
          {isTrashView && file.trashed_at
            ? `Trashed ${formatDate(file.trashed_at)}`
            : isSharedView && file.shared_by
              ? `${file.shared_by.first_name} ${
                  file.shared_by.last_name
                } • ${formatDate(file.updated_at)}`
              : file.uploaded_by_name
                ? `${file.uploaded_by_name} • ${formatDate(file.updated_at)} • ${
                    file.file_size_display
                  }`
                : `You • ${formatDate(file.updated_at)} • ${
                    file.file_size_display
                  }`}
        </span>
      </div>

      {/* Share Dialog */}
      {isOrganizationFile ? (
        <OrgFileShareDialog
          isOpen={isShareDialogOpen}
          onClose={() => setIsShareDialogOpen(false)}
          file={file}
          fetchShareInfo={fetchShareInfo}
        />
      ) : (
        <ShareDialog
          isOpen={isShareDialogOpen}
          onClose={() => setIsShareDialogOpen(false)}
          file={file}
        />
      )}

      <FileNameDialog
        isOpen={isRenameDialogOpen}
        onClose={() => setIsRenameDialogOpen(false)}
        fileName={fileName}
        setFileName={setFileName}
        handleRename={
          isOrganizationFile ? handleRenameOrganizationFile : handleRenameFile
        }
      />

      <FileCommentCard
        isOpen={isAddCommentOpen}
        onClose={() => setIsAddCommentOpen(false)}
        comment={comment}
        setComment={setComment}
        handleAddComment={
          isOrganizationFile ? handleAddOrganizationComment : handleAddComment
        }
      />

      <FileInfoCard
        isOpen={isDetailDialogOpen}
        onClose={() => setIsDetailDialogOpen(false)}
        isOrgFile={isOrganizationFile}
        file={file}
      />

      {/* File Preview Dialog */}
      {previewFile && (
        <FilePreviewDialog
          isOpen={isPreviewDialogOpen}
          onClose={() => {
            setIsPreviewDialogOpen(false);
            setPreviewFile(null);
          }}
          file={previewFile}
          files={allFiles.length > 0 ? allFiles : [file]}
          onNavigate={handlePreviewNavigate}
        />
      )}

      {/* Connect More Apps Dialog */}
      <Dialog
        open={isConnectAppsDialogOpen}
        onOpenChange={setIsConnectAppsDialogOpen}
      >
        <DialogContent className="sm:max-w-[425px]">
          <DialogHeader>
            <DialogTitle>Connect More Apps</DialogTitle>
            <DialogDescription>
              Senin Box will soon be connected to more Apps. Feature coming
              soon.
            </DialogDescription>
          </DialogHeader>
        </DialogContent>
      </Dialog>

        <SetLockModal
          isOpen={isSetLockOpen}
          onClose={() => setIsSetLockOpen(false)}
          itemType={itemType}
          itemId={file.id}
          itemName={file.name}
          onSuccess={() => {
            dispatch(showToast({ message: "File locked successfully", type: "success" }));
            dispatch(updateFile({ fileId: file.id, updatedFile: { is_locked: true } }));
            dispatch(fetchAllData());
            if (onRefresh) onRefresh();
          }}
        />

        <RemoveLockModal
          isOpen={isRemoveLockOpen}
          onClose={() => setIsRemoveLockOpen(false)}
          itemType={itemType}
          itemId={file.id}
          itemName={file.name}
          onSuccess={() => {
            dispatch(showToast({ message: "Lock removed successfully", type: "success" }));
            dispatch(updateFile({ fileId: file.id, updatedFile: { is_locked: false } }));
            dispatch(fetchAllData());
            if (onRefresh) onRefresh();
          }}
        />

        <AccessLockModal
          isOpen={isAccessLockOpen}
          onClose={() => setIsAccessLockOpen(false)}
          itemType={itemType}
          itemId={file.id}
          itemName={file.name}
          onSuccess={() => {
            handlePreview();
          }}
        />

        <RemarksDialog
          isOpen={isRemarksOpen}
          onClose={() => setIsRemarksOpen(false)}
          itemType={itemType}
          itemId={file.id}
          itemName={file.name}
        />
    </div>
  );
};

export default memo(FileCardComponent);


