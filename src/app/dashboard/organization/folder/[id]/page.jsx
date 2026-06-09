"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import {
  startUpload,
  updateProgress,
  startScanning,
  setMalwareDetected,
  finishUpload,
  cancelUpload,
  setUploadError,
} from "@/store/slices/uploadProgressSlice";
import { organizationService } from "@/lib/organizationService";
import { setActiveOrganization } from "@/store/slices/organizationSlice";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { ArrowLeft as HiOutlineArrowLeft, Trash2 as HiOutlineTrash, MoreVertical as HiOutlineDotsVertical, FolderPlus as HiOutlineFolderAdd, Upload as HiOutlineUpload, Folder as HiOutlineFolder } from "lucide-react";
import FileCard from "@/components/ui/file-card";
import FileSection from "@/components/ui/file-section";
import { nanoid } from "@reduxjs/toolkit";
import {
  setUploadController,
  removeUploadController,
} from "@/lib/uploadControllers";
import { OrgFolderCard } from "@/components/ui/org-folder-card";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import FolderNameDialog from "@/components/ui/folder-name-dialog";
import DropzoneOverlay from "@/components/ui/dropzone-overlay";
import { AccessLockModal } from "@/components/ui/lock-modals";
import { getItemPassword } from "@/lib/utils";
import { Lock } from "lucide-react";
import Pagination from "@/components/ui/pagination";
import DuplicateNameDialog from "@/components/ui/duplicate-name-dialog";

export default function OrganizationFolderPage() {
  const router = useRouter();
  const params = useParams();
  const { viewMode } = useView();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const folderId = params.id;

  const [folder, setFolder] = useState(null);
  const [subfolders, setSubfolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [allFolders, setAllFolders] = useState([]);
  const allFoldersFetchedRef = useRef(false);
  const isFetchingAllFoldersRef = useRef(false);
  const [isLoading, setIsLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isAccessLockOpen, setIsAccessLockOpen] = useState(false);
  const [lockError, setLockError] = useState(false);

  const [createFolderDialogOpen, setCreateFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [isFolderRenaming, setIsFolderRenaming] = useState(false);
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [largeFileDialogOpen, setLargeFileDialogOpen] = useState(false);
  const [largeFileInfo, setLargeFileInfo] = useState(null);
  const [pendingLargeFileUpload, setPendingLargeFileUpload] = useState(null);
  const [duplicateQueue, setDuplicateQueue] = useState([]);
  const [duplicateFileDialogOpen, setDuplicateFileDialogOpen] = useState(false);

  const fileInputRef = useRef(null);

  const requestLargeFileConfirmation = useCallback(
    ({ fileName, fileSizeGB, message }) =>
      new Promise((resolve) => {
        setLargeFileInfo({ fileName, fileSizeGB, message });
        setPendingLargeFileUpload(() => resolve);
        setLargeFileDialogOpen(true);
      }),
    [],
  );

  const closeLargeFileDialog = () => {
    setLargeFileDialogOpen(false);
    setLargeFileInfo(null);
    setPendingLargeFileUpload(null);
  };

  const handleLargeFileContinue = () => {
    if (pendingLargeFileUpload) {
      pendingLargeFileUpload(true);
    }
    closeLargeFileDialog();
  };

  const handleLargeFileCancel = () => {
    if (pendingLargeFileUpload) {
      pendingLargeFileUpload(false);
    }
    closeLargeFileDialog();
  };

  const [currentPage, setCurrentPage] = useState(1);
  const [hasMore, setHasMore] = useState(true);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const [paginationData, setPaginationData] = useState(null);

  const fetchFolderData = useCallback(async (page = 1, isLoadMore = false) => {
    if (!isLoadMore) setIsLoading(true);
    else setIsFetchingMore(true);

    try {
      // Get organization role
      if (page === 1) {
        const orgResult = await organizationService.getOrganization();
        if (orgResult.success) {
          const activeRole = orgResult.role || orgResult.member?.role || 'member';
          setRole(activeRole);
          // Centralize in Redux for other components (like Sidebar)
          dispatch(setActiveOrganization({
            organization: orgResult.organization,
            role: activeRole
          }));
        }
      }

      const password = getItemPassword("organization_folder", folderId);
      const result = await organizationService.getFolderDetails(folderId, page, 10, password);
      if (result.success) {
        if (page === 1) {
          setFolder(result.folder);
          setSubfolders(result.subfolders || []);
          setFiles(result.files || []);
        } else {
          setFiles((prev) => [...prev, ...result.files]);
        }
        
        if (result.pagination) {
          setPaginationData(result.pagination);
          setHasMore(result.pagination.has_next);
          setCurrentPage(result.pagination.current_page);
        } else {
          setHasMore(false);
        }
      }
    } catch (error) {
      console.error("Failed to fetch folder data:", error);
      if (page === 1) {
        dispatch(
          showToast({
            message: error.message || "Failed to load folder",
            type: "error",
          }),
        );
        router.push("/dashboard/organization");
      }
      if (error.error === "locked") {
        setLockError(true);
        setIsAccessLockOpen(true);
      }
    } finally {
      setIsLoading(false);
      setIsFetchingMore(false);
    }
  }, [folderId, dispatch, router]);

  const ensureAllFoldersFetched = useCallback(async () => {
    if (allFoldersFetchedRef.current || isFetchingAllFoldersRef.current) return;
    
    isFetchingAllFoldersRef.current = true;
    try {
      const allFoldersResult = await organizationService.getFolders(null, true);
      if (allFoldersResult.success) {
        setAllFolders(allFoldersResult.all_folders || allFoldersResult.folders || []);
        allFoldersFetchedRef.current = true;
      }
    } catch (error) {
      console.error("Failed to fetch all folders for move functionality:", error);
    } finally {
      isFetchingAllFoldersRef.current = false;
    }
  }, []);

  const loadMore = useCallback(() => {
    if (hasMore && !isFetchingMore && !isLoading) {
      fetchFolderData(currentPage + 1, true);
    }
  }, [hasMore, isFetchingMore, isLoading, currentPage, fetchFolderData]);

  useEffect(() => {
    fetchFolderData(1);
  }, [fetchFolderData]);

  // Open dialog if there are items in the duplicate queue
  useEffect(() => {
    if (duplicateQueue.length > 0 && !duplicateFileDialogOpen) {
      const timer = setTimeout(() => setDuplicateFileDialogOpen(true), 300);
      return () => clearTimeout(timer);
    }
  }, [duplicateQueue, duplicateFileDialogOpen]);

  // Listen for real-time updates from Sidebar or other sources
  useEffect(() => {
    const handleFileUploaded = (e) => {
      const { storageType, file } = e.detail;
      const fileFolderId = file?.folder_id || file?.folder;
      if (storageType === "organization" && file && String(fileFolderId) === String(folderId)) {
        setFiles((prev) => [file, ...prev]);
        dispatch(showToast({ message: "File uploaded successfully", type: "success" }));
      }
    };

    const handleFolderCreated = (e) => {
      const { context, folder } = e.detail;
      const folderParentId = folder?.parent_folder_id || folder?.parent_folder || folder?.parent_id;
      if (context === "organization" && folder && String(folderParentId) === String(folderId)) {
        setSubfolders((prev) => [folder, ...prev].slice(0, 10));
        setPaginationData(prev => prev ? { ...prev, total_folders: (prev.total_folders || 0) + 1 } : prev);
        dispatch(showToast({ message: "Folder created", type: "success" }));
      }
    };

    window.addEventListener("fileUploaded", handleFileUploaded);
    window.addEventListener("folderCreated", handleFolderCreated);
    return () => {
      window.removeEventListener("fileUploaded", handleFileUploaded);
      window.removeEventListener("folderCreated", handleFolderCreated);
    };
  }, [folderId, dispatch]);

  const handleCreateFolder = async (name) => {
    const folderName = name || newFolderName;
    if (!folderName.trim()) return;

    setIsCreatingFolder(true);
    try {
      const result = await organizationService.createFolder(
        folderName.trim(),
        folderId,
      );
      if (result.success) {
        dispatch(showToast({ message: "Folder created", type: "success" }));
        setSubfolders(prev => [result.folder, ...prev].slice(0, 10));
        setPaginationData(prev => prev ? { ...prev, total_folders: (prev.total_folders || 0) + 1 } : prev);
        setNewFolderName("");
        setCreateFolderDialogOpen(false);
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to create folder",
          type: "error",
        }),
      );
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleInitiateRename = (folderId, currentName) => {
    setRenamingFolderId(folderId);
    setNewFolderName(currentName);
    setIsFolderRenaming(true);
    setCreateFolderDialogOpen(true);
  };

  const handleRenameFolder = async (name) => {
    const updatedName = name || newFolderName;
    if (!updatedName.trim() || !renamingFolderId) return;
    try {
      const result = await organizationService.renameFolder(
        renamingFolderId,
        updatedName.trim(),
      );
      if (result.success) {
        dispatch(showToast({ message: "Folder renamed", type: "success" }));
        setCreateFolderDialogOpen(false);
        setNewFolderName("");
        setIsFolderRenaming(false);
        setRenamingFolderId(null);
        fetchFolderData(1); // Refresh data
      }
    } catch (error) {
      dispatch(showToast({ message: error.message, type: "error" }));
    }
  };

  // Background upload function - Uses same pattern as main org page
  const startBackgroundUpload = async (file) => {
    const uploadId = nanoid();
    const abortController = new AbortController();

    setUploadController(uploadId, abortController);

    dispatch(
      startUpload({
        id: uploadId,
        fileName: file.name,
        fileSize: file.size,
      }),
    );

    try {
      const confirmResult = await organizationService.uploadFile(
        file,
        folderId,
        (progress) => {
          dispatch(
            updateProgress({
              id: uploadId,
              progress,
              status: "uploading",
            }),
          );
        },
        abortController.signal,
        async (payload) => requestLargeFileConfirmation(payload),
      );

      if (confirmResult?.cancelled) {
        dispatch(
          setUploadError({
            id: uploadId,
            message: "Upload cancelled",
          }),
        );
        return;
      }

      // Transition to scanning state for visual continuity in uploader state
      dispatch(startScanning({ id: uploadId }));

      if (
        confirmResult.malware_detected ||
        confirmResult.code === "malware_detected"
      ) {
        dispatch(
          setMalwareDetected({
            id: uploadId,
            threat: confirmResult.threat || null,
          }),
        );
        return;
      }

      if (confirmResult.success) {
        dispatch(finishUpload({ id: uploadId }));
        setFiles((prev) => [confirmResult.file, ...prev]);
        dispatch(
          showToast({ message: "File uploaded successfully", type: "success" }),
        );
      }
    } catch (err) {
      if (err.malware_detected || err.code === "malware_detected") {
        dispatch(
          setMalwareDetected({ id: uploadId, threat: err.threat || null }),
        );
        return;
      }
      const errData = err?.response?.data || err;
      if (errData?.code === "duplicate_file") {
        dispatch(cancelUpload({ id: uploadId }));
        setDuplicateQueue((prev) => [...prev, { file, name: file.name, folderId }]);
        return;
      }
      dispatch(
        setUploadError({
          id: uploadId,
          message: err.message || "Upload failed",
        }),
      );
      dispatch(
        showToast({ message: err.message || "Upload failed", type: "error" }),
      );
    } finally {
      removeUploadController(uploadId);
    }
  };

  const handleFileUpload = async (e) => {
    const filesArray = Array.from(e.target.files);
    if (filesArray.length === 0) return;

    for (const file of filesArray) {
      const existingFile = files.find((f) => f.name === file.name);
      if (existingFile) {
        setDuplicateQueue((prev) => [...prev, { file, name: file.name, folderId }]);
        setDuplicateFileDialogOpen(true);
        continue;
      }
      startBackgroundUpload(file);
    }

    if (fileInputRef.current) {
      fileInputRef.current.value = "";
    }
  };

  const handleMoveToTrash = async (fileId) => {
    try {
      const result = await organizationService.moveFileToTrash(fileId);
      if (result.success) {
        dispatch(
          showToast({ message: "File moved to trash", type: "success" }),
        );
        setFiles(files.filter((f) => f.id !== fileId));
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to move to trash",
          type: "error",
        }),
      );
      throw error;
    }
  };

  const handleMoveToFolder = async (fileId, targetFolderId) => {
    try {
      const result = await organizationService.moveFileToFolder(
        fileId,
        targetFolderId,
      );
      if (result.success) {
        // Remove file from current view if moved to different folder
        if (targetFolderId !== parseInt(folderId)) {
          setFiles(files.filter((f) => f.id !== fileId));
        }
        dispatch(
          showToast({ message: "File moved successfully", type: "success" }),
        );
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to move file",
          type: "error",
        }),
      );
      throw error;
    }
  };

  const handleDeleteFolder = async (subFolderId) => {
    try {
      const result = await organizationService.deleteFolder(subFolderId);
      if (result.success) {
        dispatch(showToast({ message: "Folder deleted", type: "success" }));
        setSubfolders(subfolders.filter((f) => f.id !== subFolderId));
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to delete",
          type: "error",
        }),
      );
    }
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
    setIsDragOver(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragOver(false);
  };

  const handleDrop = async (e, folderId, folderName) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragOver(false);
    const fileId = e.dataTransfer.getData("text/plain");
    if (fileId) {
      try {
        // Call API to move file to folder
        await organizationService.moveFileToFolder(parseInt(fileId), {
          folderId: folderId,
        });

        // Refresh folder data to update counts
        fetchFolderData();
        // Show success toast
        dispatch(showToast({ message: `File moved to ${folderName}` }));
      } catch (error) {
        console.error("Error moving file:", error);
        dispatch(
          showToast({
            message: "Failed to move file",
            duration: 3000,
            type: "error",
          }),
        );
      }
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (lockError) {
    return (
      <div className="px-4 py-6 w-full flex flex-col items-center justify-center min-h-[60vh]">
        <div className="bg-card p-8 rounded-2xl shadow-xl border flex flex-col items-center gap-4 max-w-md w-full">
          <div className="w-16 h-16 bg-teal-600/10 rounded-full flex items-center justify-center text-teal-600">
            <Lock size={32} />
          </div>
          <h2 className="text-xl font-bold">Organization Folder is Locked</h2>
          <p className="text-gray-500 text-center">
            This folder is password protected. You need to provide the correct password to view its contents.
          </p>
          <Button onClick={() => setIsAccessLockOpen(true)} className="w-full mt-4 bg-teal-600 hover:bg-teal-700">
            Unlock Folder
          </Button>
          <Button variant="ghost" onClick={() => router.back()} className="w-full">
            Go Back
          </Button>
        </div>
        <AccessLockModal
          isOpen={isAccessLockOpen}
          onClose={() => setIsAccessLockOpen(false)}
          itemType="organization_folder"
          itemId={folderId}
          itemName={folder?.name || "Folder"}
          onSuccess={() => {
            setLockError(false);
            fetchFolderData(1);
          }}
        />
      </div>
    );
  }

  const VIDEO_EXTENSIONS = ["mp4", "mkv", "avi", "mov", "webm", "flv"];
  const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "svg"];

  const isVideoFile = (fileName) => {
    if (!fileName) return false;
    return VIDEO_EXTENSIONS.some((ext) =>
      fileName.toLowerCase().endsWith(`.${ext}`),
    );
  };

  const isImageFile = (fileName = "") => {
    if (!fileName) return false;
    return IMAGE_EXTENSIONS.some((ext) => fileName.toLowerCase().endsWith(`.${ext}`));
  };

  const formattedFiles = files.map((file) => ({
    ...file,
    file_size_display: file.file_size_display,
    user: {
      first_name: file.uploaded_by_name?.split(" ")[0] || "",
      last_name: file.uploaded_by_name?.split(" ").slice(1).join(" ") || "",
      email: file.uploaded_by_email,
      id: file.uploaded_by_id,
    },
  }));

  const orgImages = formattedFiles.filter((file) => isImageFile(file.name));
  const orgVideos = formattedFiles.filter((file) => isVideoFile(file.name));
  const orgDocs = formattedFiles.filter((file) => !isImageFile(file.name) && !isVideoFile(file.name));

  return (
<div className="p-4 sm:p-8 max-w-[1600px] mx-auto space-y-8" onMouseEnterCapture={ensureAllFoldersFetched}>
      <DropzoneOverlay 
        context="Organization Folder"
        onDrop={(files) => {
          Array.from(files).forEach((f) => startBackgroundUpload(f));
        }}
      />
      {/* Header */}
      <div className="flex items-center justify-between mb-6">
        <div className="flex items-center gap-2 sm:gap-4">
          <div
            className={`cursor-pointer p-1.5 sm:p-2 rounded shrink-0 transition-all duration-200 hover:bg-secondary`}
            onClick={() => router.back()}
          >
            <HiOutlineArrowLeft size={20} />
          </div>

          <div className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-poppins">
            <span
              className="hover:underline cursor-pointer text-gray-500 shrink-0"
              onClick={() => router.push("/dashboard/organization")}
            >
              Organization Box
            </span>
            {(() => {
              let crumbsArray = [];

              // Priority 1: Use breadcrumbs provided by the folder details
              if (folder && folder.breadcrumbs && folder.breadcrumbs.length > 0) {
                crumbsArray = folder.breadcrumbs;
              } else {
                // Priority 2: Fallback to reconstructing from allFolders
                let currentId = folderId;
                if (allFolders && allFolders.length > 0) {
                  while (currentId) {
                    const f = allFolders.find(
                      (folderItem) =>
                        folderItem.id.toString() === currentId.toString(),
                    );
                    if (f) {
                      crumbsArray.unshift(f);
                      const parentId =
                        f.parent_folder_id ||
                        (f.parent_folder && typeof f.parent_folder === "object"
                          ? f.parent_folder.id
                          : f.parent_folder) ||
                        f.parent_id;

                      currentId = parentId;
                    } else {
                      break;
                    }
                  }
                }
              }

              if (crumbsArray.length === 0) return null;

              if (crumbsArray.length <= 3) {
                return crumbsArray.map((crumb, index) => (
                  <React.Fragment key={crumb.id}>
                    <ChevronRight size={16} className="text-gray-400 shrink-0" />
                    <span
                      className={`${index === crumbsArray.length - 1 ? "font-bold text-foreground" : "hover:underline cursor-pointer text-gray-500"}`}
                      onClick={() => {
                        if (index !== crumbsArray.length - 1) {
                          router.push(`/dashboard/organization/folder/${crumb.id}`);
                        }
                      }}
                      title={crumb.name}
                    >
                      {crumb.name}
                    </span>
                  </React.Fragment>
                ));
              }

              const hiddenCrumbs = crumbsArray.slice(0, crumbsArray.length - 2);
              const visibleCrumbs = crumbsArray.slice(crumbsArray.length - 2);

              return (
                <>
                  <ChevronRight size={16} className="text-gray-400 shrink-0" />
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center text-muted-foreground hover:text-foreground bg-secondary/40 hover:bg-secondary rounded px-1.5 py-0.5 cursor-pointer outline-none transition-colors">
                      <MoreHorizontal size={16} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent align="start" className="w-48 bg-card border shadow-md">
                      {hiddenCrumbs.map(crumb => (
                        <DropdownMenuItem 
                          key={crumb.id} 
                          onClick={() => router.push(`/dashboard/organization/folder/${crumb.id}`)}
                          className="cursor-pointer truncate"
                          title={crumb.name}
                        >
                          {crumb.name}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuContent>
                  </DropdownMenu>

                  {visibleCrumbs.map((crumb, idx) => (
                    <React.Fragment key={crumb.id}>
                      <ChevronRight size={16} className="text-gray-400 shrink-0" />
                      <span
                        className={`${idx === visibleCrumbs.length - 1 ? "font-bold text-foreground" : "hover:underline cursor-pointer text-gray-500"}`}
                        onClick={() => {
                          if (idx !== visibleCrumbs.length - 1) {
                            router.push(`/dashboard/organization/folder/${crumb.id}`);
                          }
                        }}
                        title={crumb.name}
                      >
                        {crumb.name}
                      </span>
                    </React.Fragment>
                  ))}
                </>
              );
            })()}
          </div>
        </div>
        <ViewToggle />
      </div>

      {/* Actions */}

      <div className="flex gap-3 mb-6">
        {role === "admin" && (
          <Button
            onClick={() => setCreateFolderDialogOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 cursor-pointer text-white"
          >
            <HiOutlineFolderAdd className="mr-2" size={18} />
            New Folder
          </Button>
        )}
        <Button
          onClick={() => fileInputRef.current?.click()}
          variant="outline"
          className="cursor-pointer"
        >
          <HiOutlineUpload className="mr-2" size={18} />
          Upload File
        </Button>
        <input
          type="file"
          ref={fileInputRef}
          className="hidden"
          multiple
          onChange={handleFileUpload}
        />
      </div>

      {/* Subfolders */}
      {subfolders.length > 0 && (
        <div className="mb-6">
          <div className="flex items-center justify-between mb-3">
            <h3 className="text-sm font-medium text-gray-500 uppercase tracking-wider">Folders</h3>
            {paginationData?.total_folders > subfolders.length && (
              <Button 
                variant="ghost" 
                size="sm" 
                onClick={() => router.push(`/dashboard/organization/folder/${folderId}/folders`)}
                className="text-teal-600 hover:text-teal-700 hover:bg-teal-50 text-xs font-semibold px-2 py-1 h-auto"
              >
                View All ({paginationData.total_folders})
              </Button>
            )}
          </div>
          {viewMode === "list" && (
            <div className="flex items-center justify-between p-3 border-b border-border text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-8 shrink-0"></div>
                <div className="flex-1 min-w-0">Folder Name</div>
                <div className="w-20 sm:w-24 hidden sm:block">Size</div>
                <div className="w-20 sm:w-24 hidden md:block">Type</div>
                <div className="w-40 hidden lg:block">Info</div>
                <div className="w-24 sm:w-32 hidden sm:block">Modified</div>
              </div>
              <div className="w-28 sm:w-36 ml-4"></div>
            </div>
          )}
          <div
            className={
              viewMode === "list"
                ? "flex flex-col space-y-2"
                : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
            }
          >
            {subfolders.map((subfolder) => (
            <OrgFolderCard
                key={subfolder.id}
                folder={subfolder}
                isDragOver={isDragOver}
                handleDragOver={handleDragOver}
                handleDragLeave={handleDragLeave}
                handleDrop={(e) => handleDrop(e, subfolder.id, subfolder.name)}
                handleDeleteFolder={handleDeleteFolder}
                handleInitiateRename={handleInitiateRename}
                role={role}
                viewMode={viewMode}
                onRefresh={() => fetchFolderData(1)}
              />
            ))}
          </div>
        </div>
      )}

      {/* Files */}
      {orgImages.length > 0 && (
        <FileSection
          title="Images"
          items={orgImages}
          type="file"
          viewMode={viewMode}
          allFiles={files}
          isOrganizationFile={true}
          organizationRole={role}
          currentUserId={user?.id}
          orgFolders={allFolders.filter((f) => f.id !== parseInt(folderId))}
          onMoveToFolder={handleMoveToFolder}
          onDelete={(id) => handleMoveToTrash(id)}
          onRefresh={() => fetchFolderData(1)}
          viewAllPath={`/dashboard/organization/folder/${folderId}/files?type=images`}
          hasMoreServer={paginationData?.total_images > orgImages.length}
        />
      )}

      {orgDocs.length > 0 && (
        <FileSection
          title="Files"
          items={orgDocs}
          type="file"
          viewMode={viewMode}
          allFiles={files}
          isOrganizationFile={true}
          organizationRole={role}
          currentUserId={user?.id}
          orgFolders={allFolders.filter((f) => f.id !== parseInt(folderId))}
          onMoveToFolder={handleMoveToFolder}
          onDelete={(id) => handleMoveToTrash(id)}
          onRefresh={() => fetchFolderData(1)}
          viewAllPath={`/dashboard/organization/folder/${folderId}/files?type=files`}
          hasMoreServer={paginationData?.total_files > orgDocs.length}
        />
      )}

      {orgVideos.length > 0 && (
        <FileSection
          title="Videos"
          items={orgVideos}
          type="file"
          viewMode={viewMode}
          allFiles={files}
          isOrganizationFile={true}
          organizationRole={role}
          currentUserId={user?.id}
          orgFolders={allFolders.filter((f) => f.id !== parseInt(folderId))}
          onMoveToFolder={handleMoveToFolder}
          onDelete={(id) => handleMoveToTrash(id)}
          onRefresh={() => fetchFolderData(1)}
          viewAllPath={`/dashboard/organization/folder/${folderId}/files?type=videos`}
          hasMoreServer={paginationData?.total_videos > orgVideos.length}
        />
      )}

      {subfolders.length === 0 && files.length === 0 && (
        <div className="text-center py-12">
          <HiOutlineFolder className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-2">This folder is empty</p>
          <p className="text-sm text-gray-400">
            Upload files or create subfolders
          </p>
        </div>
      )}

      {paginationData && paginationData.total_pages > 1 && (
        <div className="mt-12 flex justify-center border-t border-border pt-8 pb-12">
          <Pagination
            currentPage={paginationData.current_page}
            totalPages={paginationData.total_pages}
            hasNext={paginationData.has_next}
            hasPrevious={paginationData.has_previous}
            onPageChange={(page) => fetchFolderData(page)}
          />
        </div>
      )}

      {/* Create / Rename Folder Dialog */}
      <FolderNameDialog
        isOpen={createFolderDialogOpen}
        onClose={() => {
          setCreateFolderDialogOpen(false);
          setIsFolderRenaming(false);
          setNewFolderName("");
          setRenamingFolderId(null);
        }}
        folderName={newFolderName}
        setFolderName={setNewFolderName}
        isCreatingFolder={isCreatingFolder}
        handleCreateFolder={handleCreateFolder}
        isUpdate={isFolderRenaming}
        handleRename={handleRenameFolder}
      />

      <AlertDialog
        open={largeFileDialogOpen}
        onOpenChange={(open) => {
          if (!open && pendingLargeFileUpload) {
            handleLargeFileCancel();
          } else {
            setLargeFileDialogOpen(open);
          }
        }}
      >
        <AlertDialogContent className="rounded-3xl p-8">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-bold">
              Large File Upload
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base mt-2">
              You are about to upload{" "}
              <span className="font-bold text-foreground">
                {largeFileInfo?.fileName}
              </span>{" "}
              ({largeFileInfo?.fileSizeGB} GB). {largeFileInfo?.message} Do you
              wish to continue?
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-6 flex gap-3">
            <AlertDialogCancel
              onClick={handleLargeFileCancel}
              className="rounded-full px-6 py-6 border-2"
            >
              Cancel
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLargeFileContinue}
              className="rounded-full px-6 py-6 bg-teal-600 hover:bg-teal-700"
            >
              Continue Upload
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <DuplicateNameDialog
        isOpen={duplicateFileDialogOpen}
        onClose={() => {
          setDuplicateFileDialogOpen(false);
          if (duplicateQueue.length > 0) {
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        onConfirm={(newName) => {
          setDuplicateFileDialogOpen(false);
          if (duplicateQueue.length > 0) {
            const currentItem = duplicateQueue[0];
            const newFile = new File([currentItem.file], newName, {
              type: currentItem.file.type,
            });
            startBackgroundUpload(newFile);
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        currentName={duplicateQueue.length > 0 ? duplicateQueue[0].name : ""}
      />
    </div>
  );
}
