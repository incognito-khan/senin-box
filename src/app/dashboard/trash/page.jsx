"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useEffect } from "react";
import {
  Info,
  File,
  User,
  Calendar,
  ChevronDown,
  LayoutGrid,
  List,
  Folder,
  Trash2,
  Loader2,
  Video,
  Check,
} from "lucide-react";
import FileCard from "@/components/ui/file-card";
import FolderCard from "@/components/ui/folder-card";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchTrashedFiles,
  clearTrashedFiles,
  fetchTrashedFolders,
  clearTrashedFolders,
  fetchFiles,
  fetchFolders,
} from "@/store/slices/filesSlice";
import { fileService } from "@/lib/fileService";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { showToast } from "@/store/slices/toastSlice";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ImagePlus as TbPhotoStar } from "lucide-react";

import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";

export default function TrashPage() {
  const dispatch = useAppDispatch();
  const { viewMode } = useView();
  const { trashedFiles, trashedFolders, trashedLoading } = useAppSelector(
    (state) => state.files,
  );
  const [showEmptyTrashDialog, setShowEmptyTrashDialog] = useState(false);
  const [isEmptyingTrash, setIsEmptyingTrash] = useState(false);
  const [showRestoreAllDialog, setShowRestoreAllDialog] = useState(false);
  const [isRestoringAll, setIsRestoringAll] = useState(false);
  const [filters, setFilters] = useState({
    type: "all", // all | folders | documents | videos | images
    modified: "all", // all | today | 7days | 30days | year
  });

  const VIDEO_EXTENSIONS = ["mp4", "mkv", "avi", "mov", "webm", "flv"];
  const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "svg"];

  const isSameDay = (date) => {
    const d = new Date(date);
    const today = new Date();

    return (
      d.getDate() === today.getDate() &&
      d.getMonth() === today.getMonth() &&
      d.getFullYear() === today.getFullYear()
    );
  };

  const isWithinDays = (date, days) => {
    const now = new Date();
    const past = new Date();
    past.setDate(now.getDate() - days);

    return new Date(date) >= past;
  };

  const isThisYear = (date) => {
    return new Date(date).getFullYear() === new Date().getFullYear();
  };

  const applyModifiedFilter = (items) => {
    if (filters.modified === "all") return items;

    return items.filter((item) => {
      const date = item.trashed_at || item.created_at; // Use trashed_at if available

      if (!date) return false;

      switch (filters.modified) {
        case "today":
          return isSameDay(date);

        case "7days":
          return isWithinDays(date, 7);

        case "30days":
          return isWithinDays(date, 30);

        case "year":
          return isThisYear(date);

        default:
          return true;
      }
    });
  };

  const isVideoFile = (fileName) => {
    return VIDEO_EXTENSIONS.some((ext) =>
      fileName.toLowerCase().endsWith(`.${ext}`),
    );
  };

  const isImageFile = (fileName = "") =>
    IMAGE_EXTENSIONS.some((ext) => fileName.toLowerCase().endsWith(`.${ext}`));

  useEffect(() => {
    dispatch(fetchTrashedFiles());
    dispatch(fetchTrashedFolders());
  }, [dispatch]);

  console.log(trashedFolders, "trashedFolders");

  const handleEmptyTrash = async () => {
    setIsEmptyingTrash(true);
    try {
      await fileService.emptyTrash();
      await fileService.emptyFolderTrash();
      dispatch(clearTrashedFolders());
      dispatch(clearTrashedFiles());
      dispatch(
        showToast({
          message: "Trashed cleared successfully",
          type: "success",
        }),
      );
      setShowEmptyTrashDialog(false);
    } catch (error) {
      console.error("Empty trash error:", error);
      alert("Failed to empty trash");
    } finally {
      setIsEmptyingTrash(false);
    }
  };

  const handleRestoreAll = async () => {
    setIsRestoringAll(true);
    try {
      const fileIds = trashedFiles.map((file) => file.id);
      const folderIds = trashedFolders.map((folder) => folder.id);

      if (fileIds.length > 0) {
        await fileService.restoreFromTrash(fileIds);
      }
      if (folderIds.length > 0) {
        await fileService.restoreFoldersFromTrash(folderIds);
      }

      dispatch(clearTrashedFolders());
      dispatch(clearTrashedFiles());
      dispatch(fetchFiles());
      dispatch(fetchFolders());
      dispatch(
        showToast({
          message: "All items restored successfully",
          type: "success",
        }),
      );
      setShowRestoreAllDialog(false);
    } catch (error) {
      console.error("Restore all error:", error);
      alert("Failed to restore all items");
    } finally {
      setIsRestoringAll(false);
    }
  };

  const handleFileDeleted = (fileId) => {
    // File is already removed from Redux state by the FileCard component
  };

  const handleFileRestored = (fileId) => {
    // File is already moved from trashedFiles to files in Redux state by the FileCard component
  };

  // Filter trashed files based on type and modified filters
  const filteredTrashedFiles =
    filters.type === "all" || filters.type === "files"
      ? applyModifiedFilter(
          trashedFiles.filter(
            (file) => !isVideoFile(file.name) && !isImageFile(file.name),
          ),
        )
      : [];

  const filteredTrashedVideos =
    filters.type === "all" || filters.type === "videos"
      ? applyModifiedFilter(
          trashedFiles.filter((file) => isVideoFile(file.name)),
        )
      : [];

  const filteredTrashedImages =
    filters.type === "all" || filters.type === "images"
      ? applyModifiedFilter(
          trashedFiles.filter((file) => isImageFile(file.name)),
        )
      : [];

  // Filter trashed folders
  const filteredTrashedFolders =
    filters.type === "all" || filters.type === "folders"
      ? applyModifiedFilter(trashedFolders)
      : [];

  return (
    <div className="px-3 sm:px-4 py-4 sm:py-6 w-full">
      <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 sm:gap-0 w-full">
        <h3 className="text-xl sm:text-2xl font-medium">Trash</h3>
        <div className="flex items-center gap-3 sm:gap-4">
          {(trashedFiles.length > 0 || trashedFolders.length > 0) && (
            <Button
              variant="outline"
              className="h-8 sm:h-9 px-3 sm:px-4 flex items-center gap-2 rounded-xl cursor-pointer text-blue-500 hover:text-blue-600 hover:bg-blue-50 dark:hover:bg-blue-950 text-xs sm:text-sm"
              onClick={() => setShowRestoreAllDialog(true)}
            >
              <svg
                width="14"
                height="14"
                viewBox="0 0 24 24"
                fill="none"
                xmlns="http://www.w3.org/2000/svg"
                className="sm:w-4 sm:h-4"
              >
                <path
                  d="M3 7v6h6"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
                <path
                  d="M21 17a9 9 0 00-9-9 9 9 0 00-6 2.3L3 13"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                />
              </svg>
              Restore All
            </Button>
          )}
          {(trashedFiles.length > 0 || trashedFolders.length > 0) && (
            <Button
              variant="outline"
              className="h-8 sm:h-9 px-3 sm:px-4 flex items-center gap-2 rounded-xl cursor-pointer text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950 text-xs sm:text-sm"
              onClick={() => setShowEmptyTrashDialog(true)}
            >
              <Trash2 size={14} className="sm:w-4 sm:h-4" />
              Empty Trash
            </Button>
          )}
          <ViewToggle />
          <Info size={18} className="cursor-pointer hidden sm:block" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-3 sm:mt-4">
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="flex items-center bg-secondary gap-2 sm:gap-3 px-3 sm:px-5 py-2 rounded-full cursor-pointer">
              <File size={14} />
              <p className="font-medium text-xs sm:text-sm">Type</p>
              <ChevronDown size={14} />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="border-0 shadow-lg bg-card w-48"
          >
            <DropdownMenuItem
              onClick={() => setFilters((prev) => ({ ...prev, type: "all" }))}
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              <File size={15} /> All
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                setFilters((prev) => ({ ...prev, type: "folders" }))
              }
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              <Folder size={15} /> Folders
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() => setFilters((prev) => ({ ...prev, type: "files" }))}
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              <File size={15} /> Documents
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                setFilters((prev) => ({ ...prev, type: "videos" }))
              }
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              <Video size={15} /> Videos
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                setFilters((prev) => ({ ...prev, type: "images" }))
              }
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              <TbPhotoStar size={15} /> Photos & Images
            </DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>

        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <div className="flex items-center bg-secondary gap-2 sm:gap-3 px-3 sm:px-5 py-2 rounded-full cursor-pointer">
              <Calendar size={14} />
              <p className="font-medium text-xs sm:text-sm">Deleted</p>
              <ChevronDown size={14} />
            </div>
          </DropdownMenuTrigger>
          <DropdownMenuContent
            align="start"
            className="border-0 shadow-lg bg-card w-48"
          >
            <DropdownMenuItem
              onClick={() =>
                setFilters((prev) => ({ ...prev, modified: "today" }))
              }
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              Today
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                setFilters((prev) => ({ ...prev, modified: "7days" }))
              }
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              Last 7 days
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                setFilters((prev) => ({ ...prev, modified: "30days" }))
              }
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              Last 30 days
            </DropdownMenuItem>

            <DropdownMenuItem
              onClick={() =>
                setFilters((prev) => ({ ...prev, modified: "year" }))
              }
              className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
            >
              This year (2025)
            </DropdownMenuItem>
            <DropdownMenuSeparator />

            <p
              className="text-sm px-3 text-gray-400 cursor-pointer"
              onClick={() =>
                setFilters((prev) => ({ ...prev, modified: "all" }))
              }
            >
              Clear All
            </p>
          </DropdownMenuContent>
        </DropdownMenu>
      </div>

      {trashedLoading ? (
        <div className="w-full mt-20 sm:mt-40 flex flex-col items-center justify-center gap-2">
          <Loader2
            size={32}
            className="animate-spin text-gray-400 sm:w-10 sm:h-10"
          />
          <p className="text-gray-400 text-sm sm:text-base">Loading trash...</p>
        </div>
      ) : filteredTrashedFolders.length === 0 &&
        filteredTrashedFiles.length === 0 &&
        filteredTrashedVideos.length === 0 &&
        filteredTrashedImages.length === 0 ? (
        <div className="w-full mt-20 sm:mt-40 flex flex-col items-center justify-center gap-1 px-4">
          <img
            src="https://ssl.gstatic.com/docs/doclist/images/empty_state_trash_v4.svg"
            alt="no files"
            className="w-40 sm:w-56"
          />
          <p className="font-semibold text-xl sm:text-2xl mt-2 text-center">
            Trash is empty
          </p>
          <p className="text-sm sm:text-base text-gray-400 text-center">
            Items moved to the trash will be deleted forever after 30 days
          </p>
        </div>
      ) : (
        <>
          {filteredTrashedFolders.length > 0 && (
            <div className="mt-4 sm:mt-6">
              <p className="text-sm text-gray-500 mb-3 sm:mb-4">
                {filteredTrashedFolders.length} folder
                {filteredTrashedFolders.length !== 1 ? "s" : ""} in trash
              </p>
              <div
                className={
                  viewMode === "list"
                    ? "flex flex-col gap-2"
                    : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
                }
              >
                {filteredTrashedFolders.map((folder) => (
                  <FolderCard
                    key={folder.id}
                    folder={folder}
                    isTrashView={true}
                    onPermanentDelete={handleFileDeleted}
                    onRestore={handleFileRestored}
                    allFolders={filteredTrashedFolders}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredTrashedFiles.length > 0 && (
            <div className="mt-4 sm:mt-6">
              <p className="text-sm text-gray-500 mb-3 sm:mb-4">
                {filteredTrashedFiles.length} document
                {filteredTrashedFiles.length !== 1 ? "s" : ""} in trash
              </p>
              <div
                className={
                  viewMode === "list"
                    ? "flex flex-col gap-2"
                    : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
                }
              >
                {filteredTrashedFiles.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    isTrashView={true}
                    onPermanentDelete={handleFileDeleted}
                    onRestore={handleFileRestored}
                    allFiles={filteredTrashedFiles}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredTrashedVideos.length > 0 && (
            <div className="mt-4 sm:mt-6">
              <p className="text-sm text-gray-500 mb-3 sm:mb-4">
                {filteredTrashedVideos.length} video
                {filteredTrashedVideos.length !== 1 ? "s" : ""} in trash
              </p>
              <div
                className={
                  viewMode === "list"
                    ? "flex flex-col gap-2"
                    : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
                }
              >
                {filteredTrashedVideos.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    isTrashView={true}
                    onPermanentDelete={handleFileDeleted}
                    onRestore={handleFileRestored}
                    allFiles={filteredTrashedVideos}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            </div>
          )}

          {filteredTrashedImages.length > 0 && (
            <div className="mt-4 sm:mt-6">
              <p className="text-sm text-gray-500 mb-3 sm:mb-4">
                {filteredTrashedImages.length} photo
                {filteredTrashedImages.length !== 1 ? "s" : ""} & image
                {filteredTrashedImages.length !== 1 ? "s" : ""} in trash
              </p>
              <div
                className={
                  viewMode === "list"
                    ? "flex flex-col gap-2"
                    : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
                }
              >
                {filteredTrashedImages.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    isTrashView={true}
                    onPermanentDelete={handleFileDeleted}
                    onRestore={handleFileRestored}
                    allFiles={filteredTrashedImages}
                    viewMode={viewMode}
                  />
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Empty Trash Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showEmptyTrashDialog}
        onClose={() => setShowEmptyTrashDialog(false)}
        onConfirm={handleEmptyTrash}
        title="Empty Trash?"
        message={`All ${trashedFiles.length + trashedFolders.length} item${
          trashedFiles.length + trashedFolders.length !== 1 ? "s" : ""
        } in trash will be permanently deleted. This action cannot be undone.`}
        confirmText="Empty Trash"
        cancelText="Cancel"
        confirmVariant="danger"
        isLoading={isEmptyingTrash}
      />

      {/* Restore All Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showRestoreAllDialog}
        onClose={() => setShowRestoreAllDialog(false)}
        onConfirm={handleRestoreAll}
        title="Restore All Items?"
        message={`All ${trashedFiles.length + trashedFolders.length} item${
          trashedFiles.length + trashedFolders.length !== 1 ? "s" : ""
        } in trash will be restored to their original locations.`}
        confirmText="Restore All"
        cancelText="Cancel"
        confirmVariant="default"
        isLoading={isRestoringAll}
      />
    </div>
  );
}

