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
import { familyService } from "@/lib/familyService";
import { Button } from "@/components/ui/button";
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
import { ArrowLeft as HiOutlineArrowLeft, Trash2 as HiOutlineTrash, FolderPlus as HiOutlineFolderAdd, Upload as HiOutlineUpload, Folder as HiOutlineFolder } from "lucide-react";
import FileCard from "@/components/ui/file-card";
import FileSection from "@/components/ui/file-section";
import { FamilyFolderCard } from "@/components/ui/family-folder-card";
import { nanoid } from "@reduxjs/toolkit";
import {
  setUploadController,
  removeUploadController,
} from "@/lib/uploadControllers";
import FolderNameDialog from "@/components/ui/folder-name-dialog";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { ChevronRight, MoreHorizontal } from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import DropzoneOverlay from "@/components/ui/dropzone-overlay";
import { AccessLockModal } from "@/components/ui/lock-modals";
import { getItemPassword } from "@/lib/utils";
import { Lock } from "lucide-react";
import DuplicateNameDialog from "@/components/ui/duplicate-name-dialog";

export default function FamilyFolderPage() {
  const router = useRouter();
  const params = useParams();
  const { viewMode } = useView();
  const dispatch = useAppDispatch();
  const folderId = params.id;

  const [folder, setFolder] = useState(null);
  const [subfolders, setSubfolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [allFolders, setAllFolders] = useState([]);
  const allFoldersFetchedRef = useRef(false);
  const isFetchingAllFoldersRef = useRef(false);
  const [isLoading, setIsLoading] = useState(true);
  const [role, setRole] = useState(null);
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

  const ensureAllFoldersFetched = useCallback(async () => {
    if (allFoldersFetchedRef.current || isFetchingAllFoldersRef.current) return;
    
    isFetchingAllFoldersRef.current = true;
    try {
      const allFoldersResult = await familyService.getFolders(null, true);
      const foldersList = allFoldersResult.folders || allFoldersResult.all_folders || (Array.isArray(allFoldersResult) ? allFoldersResult : []);
      setAllFolders(foldersList);
      allFoldersFetchedRef.current = true;
      return foldersList;
    } catch (error) {
      console.error("Failed to fetch all family folders:", error);
      return [];
    } finally {
      isFetchingAllFoldersRef.current = false;
    }
  }, []);

  const fetchFolderData = useCallback(async () => {
    setIsLoading(true);
    try {
      // Get family role
      const familyResult = await familyService.getUserFamily();
      if (familyResult.family) {
        setRole(familyResult.role);
      }


      const password = getItemPassword("family_folder", folderId);
      const subfoldersResult = await familyService.getFolders(folderId, false, password);
      setSubfolders(subfoldersResult.folders || subfoldersResult || []);

      const filesResult = await familyService.getFiles(folderId, password);
      setFiles(filesResult);

      // Try to get folder name from all folders
      if (allFolders.length > 0) {
        const currentFolder = allFolders.find(
          f => f.id.toString() === folderId.toString()
        );
        if (currentFolder) setFolder(currentFolder);
        else setFolder({ id: folderId, name: "Folder" });
      } else {
        setFolder({ id: folderId, name: "Folder" });
      }
    } catch (error) {
      console.error("Failed to fetch folder data:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to load folder",
          type: "error",
        }),
      );
      if (error.error === "locked") {
        setLockError(true);
        setIsAccessLockOpen(true);
      } else {
        router.push("/dashboard/family");
      }
    } finally {
      setIsLoading(false);
    }
  }, [folderId, dispatch, router, allFolders]);

  // Effect to ensure all folders are fetched and then trigger data fetch
  useEffect(() => {
    const initialize = async () => {
      await ensureAllFoldersFetched();
    };
    initialize();
  }, [ensureAllFoldersFetched]);

  useEffect(() => {
    fetchFolderData();
  }, [fetchFolderData]);

  // Open dialog if there are items in the duplicate queue
  useEffect(() => {
    if (duplicateQueue.length > 0 && !duplicateFileDialogOpen) {
      const timer = setTimeout(() => setDuplicateFileDialogOpen(true), 300);
      return () => clearTimeout(timer);
    }
  }, [duplicateQueue, duplicateFileDialogOpen]);

  const startBackgroundUpload = async (file) => {
    const uploadId = nanoid();

    try {
      dispatch(
        startUpload({
          id: uploadId,
          fileName: file.name,
          fileSize: file.size,
        }),
      );

      const abortController = new AbortController();
      setUploadController(uploadId, abortController);

      const confirmResult = await familyService.uploadFile(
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
        removeUploadController(uploadId);
        return;
      }

      // Transition to scanning state — backend will run malware scan
      dispatch(startScanning({ id: uploadId }));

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

      await fetchFolderData();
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

      const errData = error?.response?.data || error;
      if (errData?.code === "duplicate_file") {
        dispatch(cancelUpload({ id: uploadId }));
        setDuplicateQueue((prev) => [...prev, { file, name: file.name, folderId }]);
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
    }
  };

  const handleFileUpload = async (fileList) => {
    if (!fileList || fileList.length === 0) return;

    for (let i = 0; i < fileList.length; i++) {
      const file = fileList[i];
      const existingFile = files.find((f) => f.name === file.name);
      if (existingFile) {
        setDuplicateQueue((prev) => [...prev, { file, name: file.name, folderId }]);
        setDuplicateFileDialogOpen(true);
        continue;
      }
      startBackgroundUpload(file);
    }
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
      await familyService.createFolder(finalName.trim(), folderId);
      dispatch(
        showToast({
          message: "Folder created successfully",
          type: "success",
        }),
      );
      setCreateFolderDialogOpen(false);
      setNewFolderName("");
      await fetchFolderData();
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

  const handleInitiateRename = (folderId, currentName) => {
    setRenamingFolderId(folderId);
    setNewFolderName(currentName);
    setIsFolderRenaming(true);
    setCreateFolderDialogOpen(true);
  };

  const handleRenameFolder = async (folderName) => {
    const finalName = folderName || newFolderName;
    if (!finalName.trim() || !renamingFolderId) return;
    try {
      await familyService.renameFolder(renamingFolderId, finalName.trim());
      dispatch(showToast({ message: "Folder renamed", type: "success" }));
      setCreateFolderDialogOpen(false);
      setNewFolderName("");
      setIsFolderRenaming(false);
      setRenamingFolderId(null);
      fetchFolderData();
    } catch (error) {
      dispatch(showToast({ message: error.message, type: "error" }));
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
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
          <h2 className="text-xl font-bold">Family Folder is Locked</h2>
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
          itemType="family_folder"
          itemId={folderId}
          itemName={folder?.name || "Folder"}
          onSuccess={() => {
            setLockError(false);
            fetchFolderData();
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

  const familyImages = files.filter((file) => isImageFile(file.name));
  const familyVideos = files.filter((file) => isVideoFile(file.name));
  const familyDocs = files.filter((file) => !isImageFile(file.name) && !isVideoFile(file.name));

  return (
    <div 
        className="min-h-screen bg-gray-50 p-6"
        onMouseEnterCapture={ensureAllFoldersFetched}
    >
      <DropzoneOverlay 
        context="Family Folder"
        onDrop={(files) => {
          handleFileUpload(files);
        }}
      />
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-2 sm:gap-4 mb-4">
          <div
            className={`cursor-pointer p-1.5 sm:p-2 rounded shrink-0 transition-all duration-200 hover:bg-secondary`}
            onClick={() => router.back()}
          >
            <HiOutlineArrowLeft size={20} />
          </div>

          <div className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-poppins">
            <span
              className="hover:underline cursor-pointer text-gray-400 shrink-0"
              onClick={() => router.push("/dashboard/family")}
            >
              Family Box
            </span>
            {(() => {
              let crumbsArray = [];

              // Priority 1: Use breadcrumbs from the folder details (backend-driven)
              if (folder && folder.breadcrumbs && folder.breadcrumbs.length > 0) {
                crumbsArray = folder.breadcrumbs;
              } else {
                // Priority 2: Fallback to allFolders reconstruction
                let currentId = folderId;
                if (allFolders && allFolders.length > 0) {
                  let tempId = currentId;
                  while (tempId) {
                    const f = allFolders.find(
                      (folderItem) =>
                        folderItem.id.toString() === tempId.toString(),
                    );
                    if (f) {
                      crumbsArray.unshift(f);
                      const parentId =
                        f.parent_folder_id ||
                        (f.parent_folder && typeof f.parent_folder === "object"
                          ? f.parent_folder.id
                          : f.parent_folder) ||
                        f.parent_id;

                      tempId = parentId;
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
                          router.push(`/dashboard/family/folder/${crumb.id}`);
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
                          onClick={() => router.push(`/dashboard/family/folder/${crumb.id}`)}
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
                            router.push(`/dashboard/family/folder/${crumb.id}`);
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
      </div>

      {/* Actions */}
      <div>
        <div className="flex items-center justify-between mb-4">
          <div className="flex items-center gap-2">
            <Button
              className="bg-teal-600 text-white hover:bg-teal-500 cursor-pointer"
              onClick={() => setCreateFolderDialogOpen(true)}
            >
              <HiOutlineFolderAdd className="w-4 h-4 mr-2" />
              New Folder
            </Button>
            <Button
              className="bg-teal-600 text-white hover:bg-teal-500 cursor-pointer"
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
          <ViewToggle />
        </div>

        {/* Subfolders */}
        {subfolders.length > 0 && (
          <div className="mb-6">
            <h3 className="text-sm font-medium text-gray-500 mb-3">Folders</h3>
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
                <FamilyFolderCard
                  key={subfolder.id}
                  folder={subfolder}
                  handleInitiateRename={handleInitiateRename}
                  role={role}
                  viewMode={viewMode}
                  onRefresh={() => fetchFolderData()}
                />
              ))}
            </div>
          </div>
        )}

        {/* Files */}
        {familyImages.length > 0 && (
          <FileSection
            title="Images"
            items={familyImages}
            type="file"
            viewMode={viewMode}
            allFiles={files}
            isFamilyFile={true}
            onDelete={fetchFolderData}
            onRefresh={fetchFolderData}
          />
        )}

        {familyDocs.length > 0 && (
          <FileSection
            title="Files"
            items={familyDocs}
            type="file"
            viewMode={viewMode}
            allFiles={files}
            isFamilyFile={true}
            onDelete={fetchFolderData}
            onRefresh={fetchFolderData}
          />
        )}

        {familyVideos.length > 0 && (
          <FileSection
            title="Videos"
            items={familyVideos}
            type="file"
            viewMode={viewMode}
            allFiles={files}
            isFamilyFile={true}
            onDelete={fetchFolderData}
            onRefresh={fetchFolderData}
          />
        )}

        {subfolders.length === 0 && files.length === 0 && (
          <div className="text-center py-12">
            <HiOutlineFolder className="w-16 h-16 text-gray-400 mx-auto mb-4" />
            <p className="text-gray-600">This folder is empty</p>
            <p className="text-sm text-gray-500 mt-2">
              Upload files or create subfolders to get started
            </p>
          </div>
        )}
      </div>

      {/* Create Folder Dialog */}
      <FolderNameDialog
        isOpen={createFolderDialogOpen}
        onClose={() => {
          setCreateFolderDialogOpen(false);
          setIsFolderRenaming(false);
          setNewFolderName("");
          setRenamingFolderId(null);
        }}
        handleCreateFolder={handleCreateFolder}
        folderName={newFolderName}
        setFolderName={setNewFolderName}
        isCreatingFolder={isCreatingFolder}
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
