"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { familyService } from "@/lib/familyService";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { ArrowLeft as HiOutlineArrowLeft, Trash2 as HiOutlineTrash, RefreshCw as HiOutlineRefresh } from "lucide-react"; // TODO: migrate remaining
import FileCard from "@/components/ui/file-card";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";

export default function FamilyTrashPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { viewMode } = useView();

  const [trashedFiles, setTrashedFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [emptyTrashDialogOpen, setEmptyTrashDialogOpen] = useState(false);
  const [isEmptyingTrash, setIsEmptyingTrash] = useState(false);

  const fetchTrashedFiles = async () => {
    setIsLoading(true);
    try {
      const result = await familyService.getTrashedFiles();
      setTrashedFiles(result);
    } catch (error) {
      console.error("Failed to fetch trashed files:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to load trashed files",
          type: "error",
        }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchTrashedFiles();
  }, []);

  const handleRestoreFile = async (fileId) => {
    try {
      await familyService.restoreFile(fileId);
      dispatch(
        showToast({
          message: "File restored successfully",
          type: "success",
        }),
      );
      await fetchTrashedFiles();
    } catch (error) {
      console.error("Failed to restore file:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to restore file",
          type: "error",
        }),
      );
    }
  };

  const handlePermanentDelete = async (fileId) => {
    // Pessimistically save the current state for fallback if needed
    const previousFiles = [...trashedFiles];

    // Optimistically update the UI
    setTrashedFiles((prev) => prev.filter((file) => file.id !== fileId));

    try {
      await familyService.permanentDeleteFile(fileId);
      dispatch(
        showToast({
          message: "File permanently deleted",
          type: "success",
        }),
      );
      // No need to fetch all trashed files again, as we've already updated the state
    } catch (error) {
      console.error("Failed to delete file:", error);
      // Rollback on error
      setTrashedFiles(previousFiles);
      dispatch(
        showToast({
          message: error.message || "Failed to delete file",
          type: "error",
        }),
      );
    }
  };

  const handleEmptyTrash = async () => {
    setIsEmptyingTrash(true);
    try {
      await familyService.emptyTrash();
      dispatch(
        showToast({
          message: "Trash emptied successfully",
          type: "success",
        }),
      );
      setEmptyTrashDialogOpen(false);
      await fetchTrashedFiles();
    } catch (error) {
      console.error("Failed to empty trash:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to empty trash",
          type: "error",
        }),
      );
    } finally {
      setIsEmptyingTrash(false);
    }
  };

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary"></div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background p-6">
      {/* Header */}
      <div className="mb-6">
        <div className="flex items-center gap-4 mb-4">
          <Button
            size="sm"
            className="cursor-pointer"
            onClick={() => router.push("/dashboard/family")}
          >
            <HiOutlineArrowLeft className="w-5 h-5 mr-2" />
            Back to Family
          </Button>
        </div>
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold">Trash</h1>
            <p className="text-gray-600 mt-1">
              {trashedFiles.length}{" "}
              {trashedFiles.length === 1 ? "item" : "items"}
            </p>
          </div>
          <div className="flex items-center gap-2">
            <Button variant="outline" size="sm" onClick={fetchTrashedFiles}>
              <HiOutlineRefresh className="w-4 h-4 mr-2" />
              Refresh
            </Button>
            {trashedFiles.length > 0 && (
              <Button
                variant="destructive"
                size="sm"
                onClick={() => setEmptyTrashDialogOpen(true)}
              >
                <HiOutlineTrash className="w-4 h-4 mr-2" />
                Empty Trash
              </Button>
            )}
          </div>
        </div>
      </div>

      {/* View Toggle */}
      <div className="flex justify-end mb-4">
        <ViewToggle />
      </div>

      {/* Trashed Files */}
      {trashedFiles.length > 0 ? (
        <div
          className={
            viewMode === "grid"
              ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
              : "space-y-2"
          }
        >
          {trashedFiles.map((file) => (
            <FileCard
              key={file.id}
              file={file}
              onRestore={() => handleRestoreFile(file.id)}
              onPermanentDelete={() => handlePermanentDelete(file.id)}
              viewMode={viewMode}
              isTrashView={true}
              isFamilyFile={true}
            />
          ))}
        </div>
      ) : (
        <div className="text-center py-12">
          <HiOutlineTrash className="w-16 h-16 text-gray-400 mx-auto mb-4" />
          <p className="text-gray-600">Trash is empty</p>
          <p className="text-sm text-gray-500 mt-2">
            Deleted files will appear here
          </p>
        </div>
      )}

      {/* Empty Trash Confirmation Dialog */}
      <Dialog
        open={emptyTrashDialogOpen}
        onOpenChange={setEmptyTrashDialogOpen}
      >
        <DialogContent className="border border-border">
          <DialogHeader>
            <DialogTitle>Empty Trash</DialogTitle>
          </DialogHeader>
          <p className="text-sm text-gray-600">
            Are you sure you want to permanently delete all files in trash? This
            action cannot be undone.
          </p>
          <DialogFooter>
            <Button
              variant="outline"
              className="cursor-pointer"
              onClick={() => setEmptyTrashDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              className="bg-red-600 text-white hover:bg-red-500 cursor-pointer"
              onClick={handleEmptyTrash}
              disabled={isEmptyingTrash}
            >
              {isEmptyingTrash ? "Emptying..." : "Empty Trash"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

