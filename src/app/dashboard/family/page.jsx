/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { setUser } from "@/store/slices/authSlice";
import {
  startUpload,
  updateProgress,
  startScanning,
  setMalwareDetected,
  finishUpload,
  cancelUpload,
  setUploadError,
} from "@/store/slices/uploadProgressSlice";
import { familyService } from "@/lib/familyService";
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
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import { UserPlus as HiOutlineUserAdd, Trash2 as HiOutlineTrash, Mail as HiOutlineMail, MoreVertical as HiOutlineDotsVertical, RefreshCw as HiOutlineRefresh, X as HiOutlineX, FolderPlus as HiOutlineFolderAdd, Upload as HiOutlineUpload, Folder as HiOutlineFolder, Users as HiOutlineUsers } from "lucide-react"; // TODO: migrate remaining
import FileCard from "@/components/ui/file-card";
import { FamilyFolderCard } from "@/components/ui/family-folder-card";
import { nanoid } from "@reduxjs/toolkit";
import {
  setUploadController,
  removeUploadController,
} from "@/lib/uploadControllers";
import FolderNameDialog from "@/components/ui/folder-name-dialog";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { Trash } from "lucide-react";
import Link from "next/link";
import BackupSection from "@/components/ui/backup-section";
import DuplicateNameDialog from "@/components/ui/duplicate-name-dialog";
import { formatBytes } from "@/lib/utils";
import DropzoneOverlay from "@/components/ui/dropzone-overlay";

const MAX_FAMILY_MEMBERS = 5;

export default function FamilyPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const storage = useAppSelector((state) => state.auth.storage);
  const storageLimit = useAppSelector((state) => state.auth.storageLimit);
  const { viewMode } = useView();
  const searchParams = useSearchParams();
  const filterParam = searchParams.get("filter");
  console.log(user, "user");

  const [family, setFamily] = useState(null);
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("files"); // "files", "members", or "settings"
  const [fileFilter, setFileFilter] = useState("all");
  const [role, setRole] = useState(null);
  const [newName, setNewName] = useState("");
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [isFolderRenaming, setIsFolderRenaming] = useState(false);

  // Dialogs
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [createFolderDialogOpen, setCreateFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [confirmRemoveDialog, setConfirmRemoveDialog] = useState({
    open: false,
    member: null,
  });
  const [deleteFamilyDialogOpen, setDeleteFamilyDialogOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState("");
  const [isDeletingFamily, setIsDeletingFamily] = useState(false);
  const [createFamilyDialogOpen, setCreateFamilyDialogOpen] = useState(false);
  const [newFamilyName, setNewFamilyName] = useState("");
  const [isCreatingFamily, setIsCreatingFamily] = useState(false);

  const [sharedFiles, setSharedFiles] = useState([]);
  const [sharedFolders, setSharedFolders] = useState([]);

  const [isStorageOverviewOpen, setIsStorageOverviewOpen] = useState(false);
  const [duplicateQueue, setDuplicateQueue] = useState([]);
  const [duplicateFileDialogOpen, setDuplicateFileDialogOpen] = useState(false);
  const [largeFileDialogOpen, setLargeFileDialogOpen] = useState(false);
  const [largeFileInfo, setLargeFileInfo] = useState(null);
  const [pendingLargeFileUpload, setPendingLargeFileUpload] = useState(null);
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

  const isFetchingRef = useRef(false);
  const lastFetchTimeRef = useRef(0);

  const fetchFamilyData = useCallback(
    async (silent = false) => {
      const now = Date.now();
      if (isFetchingRef.current || (now - lastFetchTimeRef.current < 2000 && !silent)) return;
      
      isFetchingRef.current = true;
      lastFetchTimeRef.current = now;
      
      if (!silent) setIsLoading(true);
      try {
        // Get family - essential for other calls
        const familyResult = await familyService.getUserFamily();

        if (familyResult.family) {
          setFamily(familyResult.family);
          setRole(familyResult.role);

          // Parallelize the rest of the requests
          const [
            membersResult,
            foldersResult,
            filesResult,
            sharedFilesResult,
            sharedFoldersResult,
            invitationsResult,
          ] = await Promise.all([
            familyService.getFamilyMembers(),
            familyService.getFolders(),
            familyService.getFiles(),
            familyService.getFilesSharedWithMe(),
            familyService.getFoldersSharedWithMe(),
            familyResult.role === "owner"
              ? familyService.getInvitations(familyResult.family.id)
              : Promise.resolve([]),
          ]);

          setMembers([membersResult.owner, ...membersResult.members]);
          setFolders(foldersResult.folders || foldersResult || []);
          setFiles(filesResult.files || filesResult || []);
          setSharedFiles(sharedFilesResult.files || sharedFilesResult || []);
          setSharedFolders(
            sharedFoldersResult.folders || sharedFoldersResult || [],
          );
          setInvitations(invitationsResult);
          
        } else {
          setFamily(null);
        }
      } catch (error) {
        console.error("Failed to fetch family data:", error);
        if (!silent) {
          dispatch(
            showToast({
              message: error.message || "Failed to load family data",
              type: "error",
            }),
          );
        }
      } finally {
        setIsLoading(false);
        isFetchingRef.current = false;
      }
    },
    [dispatch],
  );

  const formatBytesWithPrefix = formatBytes;

  // Open dialog if there are items in the duplicate queue
  useEffect(() => {
    if (duplicateQueue.length > 0 && !duplicateFileDialogOpen) {
      // Small timeout allows the dialog closing animation to finish
      // and guarantees a clean re-open for the next file in the queue
      const timer = setTimeout(() => setDuplicateFileDialogOpen(true), 300);
      return () => clearTimeout(timer);
    }
  }, [duplicateQueue, duplicateFileDialogOpen]);

  useEffect(() => {
    fetchFamilyData();
  }, [fetchFamilyData]);

  useEffect(() => {
    const handleUpload = (e) => {
      if (e.detail?.storageType === "family") {
        fetchFamilyData(true);
      }
    };
    const handleFolderCreated = (e) => {
      if (e.detail?.context === "family") {
        fetchFamilyData(true);
      }
    };
    const handleSidebarUpload = (e) => {
      if (e.detail?.context === "family" && e.detail?.files?.length) {
        e.detail.files.forEach((file) => startBackgroundUpload(file));
      }
    };
    window.addEventListener("fileUploaded", handleUpload);
    window.addEventListener("folderCreated", handleFolderCreated);
    window.addEventListener("sidebarUpload", handleSidebarUpload);
    return () => {
      window.removeEventListener("fileUploaded", handleUpload);
      window.removeEventListener("folderCreated", handleFolderCreated);
      window.removeEventListener("sidebarUpload", handleSidebarUpload);
    };
  }, [fetchFamilyData]);

  useEffect(() => {
    if (filterParam) {
      setFileFilter(filterParam);
    }
  }, [filterParam]);

  // Sync activeTab with URL query param
  useEffect(() => {
    const tab = searchParams?.get("tab");
    const validTabs = ["files", "members", "settings", "backup"];
    if (tab && validTabs.includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);

  const filteredSharedFolders = sharedFolders.filter(
    (shared) => !folders.some((folder) => folder.uuid === shared.uuid),
  );

  const filteredSharedFiles = sharedFiles.filter(
    (shared) => !files.some((file) => file.uuid === shared.uuid),
  );

  const filterFilesBySpecificType = (fileList, typeFilter) => {
    if (typeFilter === "all") return fileList;
    return fileList.filter((file) => {
      const type = file.file_type?.toLowerCase() || "";
      const name = file.name?.toLowerCase() || "";
      if (typeFilter === "images") return type.startsWith("image/");
      if (typeFilter === "videos") return type.startsWith("video/");
      if (typeFilter === "documents") {
        return (
          type.startsWith("text/") ||
          type === "application/pdf" ||
          type.includes("msword") ||
          type.includes("wordprocessingml") ||
          type.includes("excel") ||
          type.includes("spreadsheetml") ||
          type.includes("powerpoint") ||
          type.includes("presentationml") ||
          name.endsWith(".pdf") ||
          name.endsWith(".doc") ||
          name.endsWith(".docx") ||
          name.endsWith(".txt") ||
          name.endsWith(".xls") ||
          name.endsWith(".xlsx") ||
          name.endsWith(".ppt") ||
          name.endsWith(".pptx")
        );
      }
      if (typeFilter === "others") {
        const isImage = type.startsWith("image/");
        const isVideo = type.startsWith("video/");
        const isDoc =
          type.startsWith("text/") ||
          type === "application/pdf" ||
          type.includes("msword") ||
          type.includes("wordprocessingml") ||
          type.includes("excel") ||
          type.includes("spreadsheetml") ||
          type.includes("powerpoint") ||
          type.includes("presentationml") ||
          name.endsWith(".pdf") ||
          name.endsWith(".doc") ||
          name.endsWith(".docx") ||
          name.endsWith(".txt") ||
          name.endsWith(".xls") ||
          name.endsWith(".xlsx") ||
          name.endsWith(".ppt") ||
          name.endsWith(".pptx");
        return !isImage && !isVideo && !isDoc;
      }
      return true;
    });
  };

  const filterFiles = (fileList) => {
    return filterFilesBySpecificType(fileList, fileFilter);
  };

  const currentFiles = filterFiles(files);
  const currentSharedFiles = filterFiles(filteredSharedFiles);

  const startBackgroundUpload = async (file) => {
    const uploadId = nanoid();
    const abortController = new AbortController();
    setUploadController(uploadId, abortController);

    try {
      dispatch(
        startUpload({
          id: uploadId,
          fileName: file.name,
          fileSize: file.size,
        }),
      );

      const confirmResult = await familyService.uploadFile(
        file,
        null,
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
        removeUploadController(uploadId);
        return;
      }

      dispatch(startScanning({ id: uploadId }));

      // confirmUpload returns response.data directly on success (not wrapped)
      if (
        confirmResult?.malware_detected ||
        confirmResult?.code === "malware_detected"
      ) {
        dispatch(
          setMalwareDetected({
            id: uploadId,
            threat: confirmResult.threat || null,
          }),
        );
        removeUploadController(uploadId);
        return;
      }

      dispatch(finishUpload({ id: uploadId }));
      removeUploadController(uploadId);

      dispatch(
        showToast({
          message: `${file.name} uploaded successfully`,
          type: "success",
        }),
      );

      // Refresh files
      fetchFamilyData(true);
    } catch (error) {
      const malwareData = error?.malware_detected ? error : error?.data;
      if (
        malwareData?.malware_detected ||
        malwareData?.code === "malware_detected"
      ) {
        dispatch(
          setMalwareDetected({
            id: uploadId,
            threat: malwareData.threat || null,
          }),
        );
        removeUploadController(uploadId);
        return;
      }
      // If backend says duplicate, silently cancel the upload indicator and
      // push into the rename queue so the user can pick a new name.
      const errData = error?.response?.data || error;
      if (errData?.code === "duplicate_file") {
        dispatch(cancelUpload({ id: uploadId }));
        setDuplicateQueue((prev) => [...prev, { file, name: file.name, folderId: null }]);
        removeUploadController(uploadId);
        return;
      }
      console.error("Upload failed:", error);
      dispatch(
        setUploadError({
          id: uploadId,
          message: error.message || "Upload failed",
        }),
      );
      dispatch(
        showToast({
          message: `Failed to upload ${file.name}`,
          type: "error",
        }),
      );
    } finally {
      removeUploadController(uploadId);
    }
  };

  // Handle file upload
  const handleFileUpload = async (fileList) => {
    if (!fileList || fileList.length === 0) return;
    Array.from(fileList).forEach((file) => {
      const existingFile = files.find((f) => f.name === file.name);
      if (existingFile) {
        setDuplicateQueue((prev) => [...prev, { file, name: file.name, folderId: null }]);
        setDuplicateFileDialogOpen(true);
        return;
      }
      startBackgroundUpload(file);
    });
  };

  const handleCreateFolder = async (folderName) => {
    const finalName = folderName || newFolderName;
    if (!finalName.trim()) {
      dispatch(
        showToast({
          message: "Please enter a folder name",
          type: "error",
        }),
      );
      return;
    }

    setIsCreatingFolder(true);
    try {
      await familyService.createFolder(finalName.trim());
      dispatch(
        showToast({
          message: "Folder created successfully",
          type: "success",
        }),
      );
      setCreateFolderDialogOpen(false);
      setNewFolderName("");
      await fetchFamilyData(true);
    } catch (error) {
      console.error("Failed to create folder:", error);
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

  const handleDeleteFolder = async (folderId) => {
    try {
      await familyService.deleteFolder(folderId);
      dispatch(
        showToast({
          message: "Folder deleted successfully",
          type: "success",
        }),
      );
      await fetchFamilyData(true);
    } catch (error) {
      console.error("Failed to delete folder:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to delete folder",
          type: "error",
        }),
      );
    }
  };

  const handleInitiateRename = (folderId) => {
    const folder = folders.find((f) => f.id === folderId);
    if (folder) {
      setNewFolderName(folder.name);
      setRenamingFolderId(folderId);
      setIsFolderRenaming(true);
      setCreateFolderDialogOpen(true);
    }
  };

  const handleRenameFolder = async (folderName) => {
    const finalName = folderName || newFolderName;
    if (!finalName.trim() || !renamingFolderId) return;
    try {
      await familyService.renameFolder(renamingFolderId, finalName.trim());
      dispatch(
        showToast({
          message: "Folder renamed successfully",
          type: "success",
        }),
      );
      setCreateFolderDialogOpen(false);
      setRenamingFolderId(null);
      setIsFolderRenaming(false);
      setNewFolderName("");
      await fetchFamilyData(true);
    } catch (error) {
      console.error("Failed to rename folder:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to rename folder",
          type: "error",
        }),
      );
    }
  };

  const handleInviteMember = async () => {
    if (!inviteEmail.trim()) {
      dispatch(
        showToast({
          message: "Please enter an email address",
          type: "error",
        }),
      );
      return;
    }

    setIsInviting(true);
    try {
      await familyService.sendInvitation(family.id, inviteEmail);
      dispatch(
        showToast({
          message: "Invitation sent successfully",
          type: "success",
        }),
      );
      setInviteDialogOpen(false);
      setInviteEmail("");
      await fetchFamilyData(true);
    } catch (error) {
      console.error("Failed to send invitation:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to send invitation",
          type: "error",
        }),
      );
    } finally {
      setIsInviting(false);
    }
  };

  const handleRemoveMember = async (memberId) => {
    try {
      await familyService.removeMember(family.id, memberId);
      dispatch(
        showToast({
          message: "Member removed successfully",
          type: "success",
        }),
      );
      setConfirmRemoveDialog({ open: false, member: null });
      await fetchFamilyData(true);
    } catch (error) {
      console.error("Failed to remove member:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to remove member",
          type: "error",
        }),
      );
    }
  };

  const handleDeleteFamily = async () => {
    if (deleteConfirmText !== family.name) {
      dispatch(
        showToast({
          message: "Family name doesn't match",
          type: "error",
        }),
      );
      return;
    }

    setIsDeletingFamily(true);
    try {
      await familyService.deleteFamily(family.id);
      dispatch(
        showToast({
          message: "Family deleted successfully",
          type: "success",
        }),
      );
      setDeleteFamilyDialogOpen(false);
      router.push("/dashboard");
    } catch (error) {
      console.error("Failed to delete family:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to delete family",
          type: "error",
        }),
      );
    } finally {
      setIsDeletingFamily(false);
    }
  };

  const handleCreateFamily = async () => {
    if (!newFamilyName.trim()) {
      dispatch(
        showToast({
          message: "Please enter a family name",
          type: "error",
        }),
      );
      return;
    }

    setIsCreatingFamily(true);
    try {
      const result = await familyService.createFamily(newFamilyName);
      dispatch(
        showToast({
          message: "Family created successfully",
          type: "success",
        }),
      );
      setCreateFamilyDialogOpen(false);
      setNewFamilyName("");
      await fetchFamilyData();
    } catch (error) {
      console.error("Failed to create family:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to create family",
          type: "error",
        }),
      );
    } finally {
      setIsCreatingFamily(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  // No family created yet
  if (!family) {
    return (
      <div className="flex flex-col items-center justify-center min-h-screen p-6">
        <HiOutlineUsers className="w-24 h-24 text-gray-400 mb-6" />
        <h2 className="text-2xl font-bold mb-2">Create Your Family</h2>
        <p className="text-gray-600 mb-6 text-center max-w-md">
          Create a family space to share files and collaborate with your family
          members.
        </p>
        <Button
          className="bg-teal-600 text-white hover:bg-teal-500 cursor-pointer"
          onClick={() => setCreateFamilyDialogOpen(true)}
        >
          Create Family
        </Button>

        {/* Create Family Dialog */}
        <Dialog
          open={createFamilyDialogOpen}
          onOpenChange={setCreateFamilyDialogOpen}
        >
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Create Family</DialogTitle>
            </DialogHeader>
            <div className="space-y-4">
              <div>
                <label className="block text-sm font-medium mb-2">
                  Family Name
                </label>
                <input
                  type="text"
                  value={newFamilyName}
                  onChange={(e) => setNewFamilyName(e.target.value)}
                  placeholder="Enter family name"
                  className="w-full px-3 py-2 border rounded-md"
                  onKeyPress={(e) => {
                    if (e.key === "Enter") handleCreateFamily();
                  }}
                />
              </div>
            </div>
            <DialogFooter>
              <Button
                variant="outline"
                className="cursor-pointer"
                onClick={() => {
                  setCreateFamilyDialogOpen(false);
                  setNewFamilyName("");
                }}
              >
                Cancel
              </Button>
              <Button
                className="bg-teal-600 text-white hover:bg-teal-500 cursor-pointer"
                onClick={handleCreateFamily}
                disabled={isCreatingFamily}
              >
                {isCreatingFamily ? "Creating..." : "Create"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      <DropzoneOverlay 
        context="Family"
        onDrop={(files) => {
          handleFileUpload(files);
        }}
      />
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <div>
            <h1 className="text-3xl font-bold">{family.name}</h1>
            <p className="text-gray-600">
              {role === "owner" ? "Family Owner" : "Family Member"} •{" "}
              {family.member_count} / {MAX_FAMILY_MEMBERS} members
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => fetchFamilyData()}
            >
              <HiOutlineRefresh className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            {role === "owner" && (
              <div className="relative group">
                <Button
                  variant="outline"
                  size="sm"
                  onClick={() => setInviteDialogOpen(true)}
                  disabled={family.member_count >= MAX_FAMILY_MEMBERS}
                >
                  <HiOutlineUserAdd className="w-4 h-4 mr-2" />
                  Invite Member
                </Button>
                {family.member_count >= MAX_FAMILY_MEMBERS && (
                  <div className="absolute bottom-full mb-2 left-1/2 transform -translate-x-1/2 bg-gray-800 text-white text-xs rounded py-1 px-2 whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none">
                    Member limit reached ({MAX_FAMILY_MEMBERS} max)
                  </div>
                )}
              </div>
            )}
          </div>
        </div>

        {/* Storage Info */}
        <div className="bg-card rounded-lg p-4 shadow-sm">
          <div className="flex items-center justify-between">
            <div>
              <p className="text-sm text-gray-600">Storage Used</p>
              <p className="text-2xl font-bold">
                {formatBytes(family.storage_used)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Storage Limit</p>
              <p className="text-2xl font-bold">
                {formatBytes(family.storage_limit)}
              </p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Files</p>
              <p className="text-2xl font-bold">{family.file_count}</p>
            </div>
            <div>
              <p className="text-sm text-gray-600">Folders</p>
              <p className="text-2xl font-bold">{family.folder_count}</p>
            </div>
          </div>
          <div className="mt-3">
            <div className="w-full bg-gray-200 rounded-full h-2 overflow-hidden">
              <div
                className="bg-teal-600 h-2"
                style={{
                  width: `${Math.min((family.storage_used / family.storage_limit) * 100, 100)}%`,
                }}
              ></div>
            </div>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="mb-6">
        <div className="border-b border-gray-200">
          <nav className="-mb-px flex space-x-8">
            <button
              onClick={() => router.push("/dashboard/family?tab=files")}
              className={`${
                activeTab === "files"
                  ? "border-teal-600 text-teal-600"
                  : "border-transparent text-gray-500 hover:text-teal-600 hover:border-teal-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm cursor-pointer`}
            >
              Files &amp; Folders
            </button>
            <button
              onClick={() => router.push("/dashboard/family?tab=members")}
              className={`${
                activeTab === "members"
                  ? "border-teal-600 text-teal-600"
                  : "border-transparent text-gray-500 hover:text-teal-600 hover:border-teal-600"
              } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm cursor-pointer`}
            >
              Members
            </button>
            {role === "owner" && (
              <button
                onClick={() => router.push("/dashboard/family?tab=settings")}
                className={`${
                  activeTab === "settings"
                    ? "border-teal-600 text-teal-600"
                    : "border-transparent text-gray-500 hover:text-teal-600 hover:border-teal-600"
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm cursor-pointer`}
              >
                Settings
              </button>
            )}
            {role === "owner" && (
              <button
                onClick={() => router.push("/dashboard/family?tab=backup")}
                className={`${
                  activeTab === "backup"
                    ? "border-teal-600 text-teal-600"
                    : "border-transparent text-gray-500 hover:text-teal-600 hover:border-teal-600"
                } whitespace-nowrap py-4 px-1 border-b-2 font-medium text-sm cursor-pointer`}
              >
                Backup
              </button>
            )}
          </nav>
        </div>
      </div>

      {/* Tab Content */}
      {activeTab === "files" && (
        <div className="transition-colors">
          {/* Actions */}
          <div className="flex items-center justify-between mb-4">
            <div className="flex items-center gap-2">
              <Button
                className="bg-primary text-white hover:bg-primary/90 cursor-pointer"
                onClick={() => setCreateFolderDialogOpen(true)}
              >
                <HiOutlineFolderAdd className="w-4 h-4 mr-2" />
                New Folder
              </Button>
              <Button
                className="bg-primary text-white hover:bg-primary/90 cursor-pointer"
                onClick={() => fileInputRef.current?.click()}
              >
                <HiOutlineUpload className="w-4 h-4 mr-2" />
                Upload Files
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                multiple
                onChange={(e) => handleFileUpload(e.target.files)}
                className="hidden"
              />
            </div>
            <div className="flex items-center gap-2">
              <ViewToggle />
              <Link href="/dashboard/family/trash">
                <Trash size={18} />
              </Link>
            </div>
          </div>

          <div className="flex items-center gap-2 mb-6 overflow-x-auto pb-2 scrollbar-hide">
            {[
              { id: "all", label: "All Files" },
              { id: "folders", label: "Folders" },
              { id: "images", label: "Images" },
              { id: "videos", label: "Videos" },
              { id: "documents", label: "Documents" },
              { id: "others", label: "Others" },
            ].map((filter) => (
              <button
                key={filter.id}
                onClick={() => setFileFilter(filter.id)}
                className={`px-4 py-2 rounded-full text-sm font-medium transition-all whitespace-nowrap cursor-pointer ${
                  fileFilter === filter.id
                    ? "bg-teal-600 text-white shadow-md"
                    : "bg-secondary text-secondary-foreground hover:bg-secondary/80"
                }`}
              >
                {filter.label}
              </button>
            ))}
          </div>

          {/* Folders */}
          {(fileFilter === "folders" ||
            (fileFilter === "all" &&
              (folders.length > 0 || filteredSharedFolders.length > 0))) && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold mb-3">Folders</h3>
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
              {folders.length > 0 || filteredSharedFolders.length > 0 ? (
                <div
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                      : "space-y-2"
                  }
                >
                  {[...folders, ...filteredSharedFolders].map((folder) => (
                    <FamilyFolderCard
                      key={folder.id || folder.uuid}
                      folder={folder}
                      handleInitiateRename={handleInitiateRename}
                      role={role}
                      viewMode={viewMode}
                      onRefresh={() => fetchFamilyData(true)}
                    />
                  ))}
                </div>
              ) : (
                fileFilter === "folders" && (
                  <div className="text-center py-12 bg-card/50 rounded-xl border border-dashed border-border">
                    <HiOutlineFolder className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                    <p className="text-gray-500 font-medium">
                      No folders found
                    </p>
                  </div>
                )
              )}
            </div>
          )}

          {/* Files */}
          {fileFilter !== "folders" && (
            <div className="space-y-8">
              {[
                { id: "images", label: "Images" },
                { id: "videos", label: "Videos" },
                { id: "documents", label: "Documents" },
                { id: "others", label: "Others" },
              ]
                .filter((cat) => fileFilter === "all" || fileFilter === cat.id)
                .map((category) => {
                  const categoryFiles = filterFilesBySpecificType(
                    [...files, ...filteredSharedFiles],
                    category.id,
                  );

                  if (categoryFiles.length === 0) {
                    if (fileFilter === category.id) {
                      return (
                        <div key={category.id}>
                          <h3 className="text-lg font-semibold mb-3">
                            {category.label}
                          </h3>
                          <div className="text-center py-12 bg-card/50 rounded-xl border border-dashed border-border">
                            <HiOutlineUpload className="w-16 h-16 text-gray-300 mx-auto mb-4" />
                            <p className="text-gray-500 font-medium">
                              No {category.id} found
                            </p>
                          </div>
                        </div>
                      );
                    }
                    return null;
                  }

                  return (
                    <div key={category.id}>
                      <h3 className="text-lg font-semibold mb-3">
                        {category.label}
                      </h3>
                      {viewMode === "list" && (
                        <div className="flex items-center justify-between p-3 border-b border-border text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
                          <div className="flex items-center gap-4 flex-1 min-w-0">
                            <div className="w-8 shrink-0"></div>
                            <div className="flex-1 min-w-0">Name</div>
                            <div className="w-20 sm:w-24 hidden sm:block">
                              Size
                            </div>
                            <div className="w-20 sm:w-24 hidden md:block">
                              Type
                            </div>
                            <div className="w-24 sm:w-32 hidden sm:block">
                              Modified
                            </div>
                          </div>
                          <div className="w-28 sm:w-36 ml-4"></div>
                        </div>
                      )}
                      <div
                        className={
                          viewMode === "grid"
                            ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                            : "space-y-2"
                        }
                      >
                        {categoryFiles.map((file) => (
                          <FileCard
                            key={file.id}
                            file={file}
                            onDelete={() => fetchFamilyData(true)}
                            viewMode={viewMode}
                            isFamilyFile={true}
                            onRefresh={() => fetchFamilyData(true)}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })}
            </div>
          )}

          {fileFilter === "all" &&
            folders.length === 0 &&
            filteredSharedFolders.length === 0 &&
            currentFiles.length === 0 &&
            currentSharedFiles.length === 0 && (
              <div className="text-center py-12">
                <HiOutlineFolder className="w-16 h-16 text-gray-400 mx-auto mb-4" />
                <p className="text-gray-600">No files or folders yet</p>
                <p className="text-sm text-gray-500 mt-2">
                  Upload files or create folders to get started
                </p>
              </div>
            )}
        </div>
      )}

      {activeTab === "members" && (
        <div className="bg-card rounded-lg shadow-sm">
          <div className="p-6">
            <h3 className="text-lg font-semibold mb-4">Family Members</h3>
            <div className="space-y-3">
              {members.map((member) => (
                <div
                  key={member.id || member.user}
                  className="flex items-center justify-between p-3 border border-border rounded-lg"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-10 h-10 rounded-full bg-teal-600 text-white flex items-center justify-center font-semibold">
                      {member.user_name?.charAt(0) ||
                        member.user_email?.charAt(0)}
                    </div>
                    <div>
                      <p className="font-medium">
                        {member.user_name || "No name"}
                      </p>
                      <p className="text-sm text-gray-500">
                        {member.user_email}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2">
                    {member.role === "owner" ? (
                      <span className="px-3 py-1 bg-teal-600 text-white text-sm rounded-full">
                        Owner
                      </span>
                    ) : (
                      <>
                        <span className="px-3 py-1 bg-gray-100 text-gray-700 text-sm rounded-full">
                          Member
                        </span>
                        {role === "owner" && (
                          <Button
                            size="sm"
                            className="bg-red-600 hover:bg-red-500 text-white cursor-pointer"
                            onClick={() =>
                              setConfirmRemoveDialog({
                                open: true,
                                member: member,
                              })
                            }
                          >
                            Remove
                          </Button>
                        )}
                      </>
                    )}
                  </div>
                </div>
              ))}
            </div>

            {/* Pending Invitations */}
            {role === "owner" && invitations.length > 0 && (
              <div className="mt-6">
                <h3 className="text-lg font-semibold mb-4">
                  Pending Invitations
                </h3>
                <div className="space-y-3">
                  {invitations.map((invitation) => (
                    <div
                      key={invitation.id}
                      className="flex items-center justify-between p-3 border rounded-lg"
                    >
                      <div className="flex items-center gap-3">
                        <HiOutlineMail className="w-6 h-6 text-gray-400" />
                        <div>
                          <p className="font-medium">{invitation.email}</p>
                          <p className="text-sm text-gray-500">
                            Invited by {invitation.invited_by_name}
                          </p>
                        </div>
                      </div>
                      <Button
                        variant="outline"
                        size="sm"
                        onClick={async () => {
                          try {
                            await familyService.cancelInvitation(
                              family.id,
                              invitation.id,
                            );
                            dispatch(
                              showToast({
                                message: "Invitation cancelled",
                                type: "success",
                              }),
                            );
                            await fetchFamilyData(true);
                          } catch (error) {
                            dispatch(
                              showToast({
                                message: "Failed to cancel invitation",
                                type: "error",
                              }),
                            );
                          }
                        }}
                      >
                        Cancel
                      </Button>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === "settings" && role === "owner" && (
        <div className="bg-card rounded-lg shadow-sm p-6">
          <h3 className="text-lg font-semibold mb-4">Family Settings</h3>

          <div className="space-y-6">
            <div>
              <label className="block text-sm font-medium mb-2">
                Family Name
              </label>
              <input
                type="text"
                value={family.name}
                disabled
                className="w-full px-3 py-2 border border-border rounded-md bg-secondary"
              />
            </div>

            <div className="border-t pt-6">
              <h4 className="text-red-600 font-semibold mb-2">Danger Zone</h4>
              <p className="text-sm text-gray-600 mb-4">
                Deleting your family will permanently remove all files, folders,
                and member access. This action cannot be undone.
              </p>
              <Button
                className="bg-red-600 text-white hover:bg-red-500 cursor-pointer"
                onClick={() => setDeleteFamilyDialogOpen(true)}
              >
                <HiOutlineTrash className="w-4 h-4 mr-2" />
                Delete Family
              </Button>
            </div>
          </div>
        </div>
      )}

      {activeTab === "backup" && role === "owner" && (
        <div className="bg-card rounded-lg shadow-sm p-6">
          <BackupSection type="family" accentColor="teal" />
        </div>
      )}

      {/* Dialogs */}
      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Family Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            {" "}
            <div className="bg-blue-50 border border-blue-200 rounded-lg p-3 text-sm text-blue-700">
              {family.member_count} / {MAX_FAMILY_MEMBERS} members •{" "}
              {MAX_FAMILY_MEMBERS - family.member_count}{" "}
              {MAX_FAMILY_MEMBERS - family.member_count === 1
                ? "slot"
                : "slots"}{" "}
              remaining
            </div>{" "}
            <div>
              <label className="block text-sm font-medium mb-2">
                Email Address
              </label>
              <input
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Enter email address"
                className="w-full px-3 py-2 border rounded-md"
                onKeyPress={(e) => {
                  if (e.key === "Enter") handleInviteMember();
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="cursor-pointer"
              onClick={() => {
                setInviteDialogOpen(false);
                setInviteEmail("");
              }}
            >
              Cancel
            </Button>
            <Button
              className="bg-teal-600 text-white hover:bg-teal-500 cursor-pointer"
              onClick={handleInviteMember}
              disabled={isInviting}
            >
              {isInviting ? "Sending..." : "Send Invitation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FolderNameDialog
        isOpen={createFolderDialogOpen}
        onClose={() => {
          setCreateFolderDialogOpen(false);
          setNewFolderName("");
          setIsFolderRenaming(false);
          setRenamingFolderId(null);
        }}
        folderName={newFolderName}
        setFolderName={setNewFolderName}
        handleCreateFolder={handleCreateFolder}
        isCreatingFolder={isCreatingFolder}
        handleRename={handleRenameFolder}
        isUpdate={isFolderRenaming}
      />

      <Dialog
        open={confirmRemoveDialog.open}
        onOpenChange={(open) => setConfirmRemoveDialog({ open, member: null })}
      >
        <DialogContent className="border border-border">
          <DialogHeader>
            <DialogTitle>Remove Member</DialogTitle>
          </DialogHeader>
          <p>
            Are you sure you want to remove{" "}
            <strong>{confirmRemoveDialog.member?.user_name}</strong> from the
            family?
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              className="cursor-pointer"
              onClick={() =>
                setConfirmRemoveDialog({ open: false, member: null })
              }
            >
              Cancel
            </Button>
            <Button
              className="bg-red-600 hover:bg-red-500 text-white cursor-pointer"
              onClick={() =>
                handleRemoveMember(confirmRemoveDialog.member?.user)
              }
            >
              Remove
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog
        open={deleteFamilyDialogOpen}
        onOpenChange={setDeleteFamilyDialogOpen}
      >
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Family</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <p className="text-sm text-gray-600">
              This will permanently delete your family and all associated files.
              This action cannot be undone.
            </p>
            <div>
              <label className="block text-sm font-medium mb-2">
                Type <strong>{family?.name}</strong> to confirm
              </label>
              <input
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="Enter family name"
                className="w-full px-3 py-2 border rounded-md"
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              className="cursor-pointer"
              onClick={() => {
                setDeleteFamilyDialogOpen(false);
                setDeleteConfirmText("");
              }}
            >
              Cancel
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-500 cursor-pointer"
              onClick={handleDeleteFamily}
              disabled={isDeletingFamily}
            >
              {isDeletingFamily ? "Deleting..." : "Delete Family"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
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
            // Create a new data transfer to simulate a file list
            const newFile = new File([currentItem.file], newName, {
              type: currentItem.file.type,
            });
            startBackgroundUpload(newFile);
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        currentName={duplicateQueue.length > 0 ? duplicateQueue[0].name : ""}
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
            <AlertDialogDescription className="text-base text-muted-foreground">
              {largeFileInfo && (
                <div className="space-y-2">
                  <div>
                    <strong>File:</strong> {largeFileInfo.fileName}
                  </div>
                  <div>
                    <strong>Size:</strong> {largeFileInfo.fileSizeGB} GB
                  </div>
                  <div>{largeFileInfo.message}</div>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-8 flex gap-4">
            <AlertDialogCancel
              className="rounded-full px-8"
              onClick={handleLargeFileCancel}
            >
              Cancel Upload
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLargeFileContinue}
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-full px-10"
            >
              Continue Upload
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}


