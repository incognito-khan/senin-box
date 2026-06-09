"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { organizationService } from "@/lib/organizationService";
import { Button } from "@/components/ui/button";
import { Trash2 as HiOutlineTrash, RefreshCw as HiOutlineRefresh, ArrowLeft as HiOutlineArrowLeft } from "lucide-react"; // TODO: migrate remaining
import { Trash2, RotateCcw, Loader2 } from "lucide-react";
import FileCard from "@/components/ui/file-card";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";

export default function OrganizationTrashPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const [trashedFiles, setTrashedFiles] = useState([]);
  const { viewMode } = useView();
  const [isLoading, setIsLoading] = useState(true);
  const [role, setRole] = useState(null);
  const [showEmptyTrashDialog, setShowEmptyTrashDialog] = useState(false);
  const [isEmptyingTrash, setIsEmptyingTrash] = useState(false);

  const fetchTrashedFiles = useCallback(async () => {
    setIsLoading(true);
    try {
      // Get organization role first
      const orgResult = await organizationService.getOrganization();
      if (orgResult.success) {
        setRole(orgResult.role);
      }

      // Get trashed files
      const result = await organizationService.getTrashedFiles();
      if (result.success) {
        setTrashedFiles(result.files);
      }
    } catch (error) {
      console.error("Failed to fetch trashed files:", error);
      if (error.message?.includes("not part of any organization")) {
        router.push("/dashboard");
      }
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  useEffect(() => {
    fetchTrashedFiles();
  }, [fetchTrashedFiles]);

  const handleRestore = async (fileId) => {
    try {
      const result = await organizationService.restoreFileFromTrash(fileId);
      if (result.success) {
        dispatch(showToast({ message: "File restored", type: "success" }));
        setTrashedFiles(trashedFiles.filter((f) => f.id !== fileId));
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to restore file",
          type: "error",
        }),
      );
      throw error;
    }
  };

  const handlePermanentDelete = async (fileId) => {
    try {
      const result = await organizationService.permanentDeleteFile(fileId);
      if (result.success) {
        dispatch(
          showToast({ message: "File permanently deleted", type: "success" }),
        );
        setTrashedFiles(trashedFiles.filter((f) => f.id !== fileId));
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to delete file",
          type: "error",
        }),
      );
      throw error;
    }
  };

  const handleEmptyTrash = async () => {
    setIsEmptyingTrash(true);
    try {
      const result = await organizationService.emptyTrash();
      if (result.success) {
        dispatch(showToast({ message: result.message, type: "success" }));
        setTrashedFiles([]);
        setShowEmptyTrashDialog(false);
      }
    } catch (error) {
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
      <div className="flex items-center justify-center h-64">
        <Loader2 className="w-8 h-8 animate-spin text-teal-600" />
      </div>
    );
  }

  return (
    <div className="p-6">
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center gap-4 mb-2">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.push("/dashboard/organization")}
            className="text-gray-500 hover:text-gray-700"
          >
            <HiOutlineArrowLeft size={20} />
          </Button>
          <div className="flex-1">
            <h1 className="text-2xl font-bold text-foreground flex items-center gap-2">
              <Trash2 className="w-6 h-6" />
              Organization Trash
            </h1>
            <p className="text-gray-500 text-sm mt-1">
              {role === "admin"
                ? "All trashed files in your organization"
                : "Your trashed files in this organization"}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={fetchTrashedFiles}
            className="text-gray-500 hover:text-gray-700"
          >
            <HiOutlineRefresh size={20} />
          </Button>
        </div>
      </div>

      {/* Actions */}
      {trashedFiles.length > 0 && (
        <div className="flex gap-3 mb-6">
          <Button
            onClick={() => setShowEmptyTrashDialog(true)}
            variant="destructive"
            className="bg-red-600 hover:bg-red-700"
          >
            <HiOutlineTrash className="mr-2" size={18} />
            Empty Trash
          </Button>
          <div className="ml-auto">
            <ViewToggle />
          </div>
        </div>
      )}

      {/* Files */}
      {trashedFiles.length > 0 ? (
        <div>
          <h3 className="text-sm font-medium text-gray-500 mb-3">
            Trashed Files ({trashedFiles.length})
          </h3>
          <div
            className={
              viewMode === "list"
                ? "flex flex-col space-y-2 mt-4"
                : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
            }
          >
            {trashedFiles.map((file) => (
              <FileCard
                key={file.id}
                file={{
                  ...file,
                  file_size_display: file.file_size_display,
                  user: {
                    first_name: file.uploaded_by_name?.split(" ")[0] || "",
                    last_name:
                      file.uploaded_by_name?.split(" ").slice(1).join(" ") ||
                      "",
                    email: file.uploaded_by_email,
                    id: file.uploaded_by_id,
                  },
                }}
                isTrashView={true}
                isOrganizationFile={true}
                organizationRole={role}
                currentUserId={user?.id}
                onRestore={() => handleRestore(file.id)}
                onPermanentDelete={() => handlePermanentDelete(file.id)}
                allFiles={trashedFiles}
                viewMode={viewMode}
              />
            ))}
          </div>
        </div>
      ) : (
        <div className="text-center py-12">
          <Trash2 className="w-16 h-16 text-gray-300 mx-auto mb-4" />
          <p className="text-gray-500 mb-2">Trash is empty</p>
          <p className="text-sm text-gray-400">
            Files you delete will appear here
          </p>
        </div>
      )}

      {/* Empty Trash Confirmation Dialog */}
      <ConfirmationDialog
        isOpen={showEmptyTrashDialog}
        onClose={() => setShowEmptyTrashDialog(false)}
        title="Empty Trash"
        message={`Are you sure you want to permanently delete ${trashedFiles.length} file(s)? This action cannot be undone.`}
        confirmText={isEmptyingTrash ? "Deleting..." : "Empty Trash"}
        cancelText="Cancel"
        onConfirm={handleEmptyTrash}
        confirmVariant="danger"
        isLoading={isEmptyingTrash}
      />
    </div>
  );
}

