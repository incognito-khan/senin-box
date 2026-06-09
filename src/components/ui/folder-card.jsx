import React, { useState } from "react";
import { useRouter } from "next/navigation";
import {
  MoreVertical,
  DownloadIcon,
  Edit,
  FolderOpen,
  HelpCircle,
  Trash,
  UserPlus,
  Move,
  Link2,
  Star,
  FolderPlus,
  Lock,
  Unlock,
  Info,
  Folder,
  TrendingUp,
  RotateCcw,
  Shield,
  Eye,
  MessageCircle,
  MessageSquare,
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
import { ShieldCheck as TbShieldSearch } from "lucide-react";
import { fileService } from "@/lib/fileService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  removeFolder,
  updateFolder as updateFolderAction,
  updateFile,
  fetchAllData,
  moveFolderToTrash,
  restoreFolderFromTrash,
  removeFolderFromTrash,
} from "@/store/slices/filesSlice";
import { showToast } from "@/store/slices/toastSlice";
import FolderShareDialog from "./share-folder-dialog";
import FolderNameDialog from "./folder-name-dialog";
import FolderInfoCard from "./folder-info-card";
import { ConfirmationDialog } from "./confirmation-dialog";
import FileCommentCard from "./file-comment-card";
import { MessageSquare as BiComment } from "lucide-react";
import { folderService } from "@/lib/folderService";
import { backupService } from "@/lib/backupService";
import { SetLockModal, RemoveLockModal, AccessLockModal } from "./lock-modals";
import { getItemPassword } from "@/lib/utils";
import RemarksDialog from "./remarks-dialog";

export default function FolderCard({
  folder,
  isSharedView = false,
  isTrashView = false,
  isOrganizationFolder = false,
  organizationRole = null,
  currentUserId = null,
  onRestore = null,
  onPermanentDelete = null,
  allFolders = [],
  viewMode = "grid",
  onRefresh = null,
  onDelete = null,
  onItemMoved = null,
  onUpdate = null,
}) {
  // console.log(folder, "folder");
  const router = useRouter();
  const dispatch = useAppDispatch();
  const personalFolders = useAppSelector((state) => state.files?.folders || []);
  const foldersList = isOrganizationFolder ? allFolders : personalFolders;
  const [isDragOver, setIsDragOver] = useState(false);
  const [isShareDialogOpen, setIsShareDialogOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [isUpdateFolderOpen, setIsUpdateFolderOpen] = useState(false);
  const [isFolderInfoOpen, setIsFolderInfoOpen] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [isRestoring, setIsRestoring] = useState(false);
  const [isCommentDialogOpen, setIsCommentDialogOpen] = useState(false);
  const [isMenuOpen, setIsMenuOpen] = useState(false);
  const [comment, setComment] = useState("");
  const [isSetLockOpen, setIsSetLockOpen] = useState(false);
  const [isRemoveLockOpen, setIsRemoveLockOpen] = useState(false);
  const [isAccessLockOpen, setIsAccessLockOpen] = useState(false);
  const [isRemarksOpen, setIsRemarksOpen] = useState(false);

  const handleOpenFolder = (e) => {
    // Don't trigger if any dialogs are open
    if (
      isShareDialogOpen ||
      isUpdateFolderOpen ||
      isFolderInfoOpen ||
      isConfirmDialogOpen ||
      isCommentDialogOpen ||
      isAccessLockOpen ||
      isSetLockOpen ||
      isRemoveLockOpen
    ) {
      return;
    }

    // Don't trigger if clicking on dropdown menu, buttons, or other interactive elements
    if (
      e?.target?.closest("[data-radix-collection-item]") ||
      e?.target?.closest('[role="menu"]') ||
      e?.target?.closest("button") ||
      e?.target?.closest("input") ||
      e?.target?.closest("[data-radix-menu-content]") ||
      e?.target?.closest("[data-radix-dropdown-menu-content]")
    ) {
      return;
    }

    if (folder.is_locked && !getItemPassword(itemType, folder.id)) {
      setIsAccessLockOpen(true);
      return;
    }
    router.push(`/dashboard/folder/${folder.id}`);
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

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);

    // Handle File Drop
    const fileId = e.dataTransfer.getData("text/plain");
    if (fileId) {
      try {
        // Call API to move file to folder
        await fileService.updateFile(parseInt(fileId), { folder: folder.id });
        // Update the file in context
        dispatch(
          updateFile({
            fileId: parseInt(fileId),
            updatedFile: { folder: folder.id },
          }),
        );
        // Refresh folder data to update counts
        await dispatch(fetchAllData());
        if (onItemMoved) onItemMoved(parseInt(fileId), "file");
        // Show success toast
        dispatch(showToast({ message: `File moved to ${folder.name}` }));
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
      return;
    }

    // Handle Folder Drop
    const folderContext = e.dataTransfer.getData("folder_context");
    if (folderContext) {
      try {
        const { id: draggedFolderId, name: draggedFolderName } =
          JSON.parse(folderContext);

        if (draggedFolderId === folder.id) {
          dispatch(
            showToast({
              message: "Cannot move a folder into itself",
              type: "error",
            }),
          );
          return;
        }

        // Call API to move folder to this folder
        await fileService.updateFolder(draggedFolderId, {
          parent_folder_id: folder.id,
        });

        // Update the folder in context
        dispatch(
          updateFolderAction({
            folderId: draggedFolderId,
            updatedFolder: { parent_folder_id: folder.id },
          }),
        );

        // Refresh all data to update the UI
        await dispatch(fetchAllData());
        if (onItemMoved) onItemMoved(draggedFolderId, "folder");
        dispatch(
          showToast({
            message: `Folder moved to ${folder.name}`,
            type: "success",
          }),
        );
      } catch (error) {
        console.error("Error moving folder:", error);
        dispatch(
          showToast({
            message: "Failed to move folder",
            type: "error",
          }),
        );
      }
    }
  };

  const itemType = isOrganizationFolder
    ? "organization_folder"
    : "personal_folder";

  const handleDelete = async (e) => {
    e.stopPropagation();
    try {
      await fileService.deleteFolder(folder.id);
      dispatch(removeFolder(folder.id));
      if (onDelete) onDelete(folder.id);
    } catch (error) {
      dispatch(
        showToast({
          message: error?.message || "Failed to delete folder",
          type: "error",
        }),
      );
    }
  };

  const handleMoveToTrash = async () => {
    setIsDeleting(true);
    try {
      const res = await fileService.moveFoldersToTrash([folder.id]);
      if (!res.success) {
        dispatch(
          showToast({
            message: error?.message || "Trash failed",
            type: "error",
          }),
        );
      }
      dispatch(
        showToast({
          message: res?.message || "Folder(s) trashed successfully",
          type: "success",
        }),
      );
      dispatch(moveFolderToTrash(folder.id));
      if (onDelete) {
        onDelete(folder.id);
      }

      setIsConfirmDialogOpen(false);
    } catch (error) {
      console.error("Move to trash error:", error);
      dispatch(
        showToast({
          message: error?.message || "Failed to move folder to trash",
          type: "error",
        }),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleBackup = async () => {
    setIsMenuOpen(false);
    try {
      let type = "personal";
      if (isOrganizationFolder) type = "organization";

      const res = await backupService.backupItems([], [folder.id], type);
      if (res.success) {
        dispatch(
          showToast({
            message: "Folder backed up successfully",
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
          message: error.message || "Failed to backup folder",
          type: "error",
        }),
      );
    }
  };

  const handleRemoveFromBackup = async () => {
    setIsMenuOpen(false);
    try {
      let type = "personal";
      if (isOrganizationFolder) type = "organization";

      const res = await backupService.removeFromBackup([], [], {
        originalFolderIds: [folder.id],
        type: type,
      });

      if (res.success) {
        dispatch(
          showToast({
            message: "Folder removed from backup successfully",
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
          message: error.message || "Failed to remove folder from backup",
          type: "error",
        }),
      );
    }
  };

  const handleRestore = async () => {
    setIsRestoring(true);
    try {
      const res = await fileService.restoreFoldersFromTrash([folder.id]);
      if (!res.success) {
        dispatch(
          showToast({
            message: error?.message || "Restore failed",
            type: "error",
          }),
        );
      }
      dispatch(
        showToast({
          message: res?.message || "Folder(s) restored successfully",
          type: "success",
        }),
      );
      dispatch(restoreFolderFromTrash(folder.id));
    } catch (error) {
      console.error("Restore error:", error);
      dispatch(
        showToast({
          message: error?.message || "Failed to restore folder",
          type: "error",
        }),
      );
    } finally {
      setIsRestoring(false);
    }
  };

  // Permanent delete
  const handlePermanentDelete = async () => {
    setIsDeleting(true);
    try {
      const res = await fileService.permanentlyDeleteFolders([folder.id]);
      if (!res.success) {
        dispatch(
          showToast({
            message: "Permanent Delete failed",
            type: "error",
          }),
        );
      }
      dispatch(
        showToast({
          message: res?.message || "Folder(s) deleted permanently",
          type: "success",
        }),
      );
      dispatch(removeFolderFromTrash(folder.id));
    } catch (error) {
      console.error("Permanent delete error:", error);
      dispatch(
        showToast({
          message: error?.message || "Failed to permanently delete folder",
          type: "error",
        }),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleMoveToFolder = async (folderId) => {
    try {
      if (folderId === folder.id) {
        dispatch(
          showToast({
            message: "Cannot move a folder into itself",
            type: "error",
          }),
        );
        return;
      }
      setIsMenuOpen(false);
      await fileService.updateFolder(folder.id, { parent_folder_id: folderId });
      dispatch(
        updateFolderAction({
          folderId: folder.id,
          updatedFolder: { parent_folder_id: folderId },
        }),
      );
      if (onDelete && folder.parent_folder_id !== folderId) {
        onDelete(folder.id);
      }
      await dispatch(fetchAllData());
      dispatch(
        showToast({ message: "Folder moved successfully", type: "success" }),
      );
    } catch (error) {
      console.error("Error moving folder:", error);
      dispatch(showToast({ message: "Failed to move folder", type: "error" }));
    }
  };

  const handleRename = async (e) => {
    if (
      folderName &&
      folderName.trim() !== "" &&
      folderName.trim() !== folder.name
    ) {
      try {
        const result = await fileService.updateFolder(folder.id, {
          name: folderName.trim(),
        });
        if (result.success) {
          dispatch(
            updateFolderAction({
              folderId: folder.id,
              updatedFolder: result.folder,
            }),
          );
          if (onUpdate) {
            onUpdate(result.folder);
          }
          setIsUpdateFolderOpen(false);
          setFolderName("");
        } else {
          alert("Failed to rename folder");
        }
      } catch (error) {
        alert("Failed to rename folder");
      }
    }
  };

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

  const formatFileSize = (bytes) => {
    if (bytes === undefined || bytes === null || isNaN(bytes)) return "--";
    if (bytes === 0) return "0 Bytes";
    const k = 1024;
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + " " + sizes[i];
  };

  const handleAddComment = async () => {
    if (comment) {
      try {
        const result = await folderService.addFolderComment(folder.id, comment);
        if (result.success) {
          dispatch(
            updateFolderAction({
              folderId: folder.id,
              updatedFolder: result.folder,
            }),
          );
          dispatch(
            showToast({
              message: result?.message || "Comment added successfully",
              type: "success",
            }),
          );
          setIsCommentDialogOpen(false);
          setComment("");
          setIsMenuOpen(false);
        } else {
          alert("Failed to add comment");
        }
      } catch (error) {
        alert("Failed to add comment");
      }
    }
  };

  if (viewMode === "list") {
    return (
      <>
        <div
          className={`group flex items-center justify-between p-3 bg-card border-b border-border hover:bg-secondary/50 transition-colors cursor-pointer ${
            isDragOver ? "ring-2 ring-primary ring-opacity-60 bg-secondary" : ""
          }`}
          onClick={handleOpenFolder}
          draggable
          onDragStart={(e) => {
            e.dataTransfer.setData(
              "folder_context",
              JSON.stringify({ id: folder.id, name: folder.name }),
            );
          }}
          onDragOver={handleDragOver}
          onDragLeave={handleDragLeave}
          onDrop={handleDrop}
        >
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="w-8 h-8 shrink-0 flex items-center justify-center">
              <Folder className="w-6 h-6 text-teal-500" />
            </div>

            <div className="flex-1 min-w-0">
              <p
                className="font-medium text-sm text-foreground truncate"
                title={folder.name}
              >
                {folder.name}
              </p>
              {folder.is_locked && (
                <div className="item-lock-badge ml-2" title="Locked">
                  <Lock size={10} />
                </div>
              )}
            </div>

            {isSharedView === true ? (
              <>
                <div className="w-20 sm:w-24 text-xs text-gray-500 hidden sm:block truncate">
                  {formatFileSize(
                    folder?.folder_size ?? folder?.total_size ?? folder?.size,
                  )}
                </div>
                <div className="w-20 sm:w-24 text-xs text-gray-500 hidden md:block truncate">
                  Folder
                </div>
                <div className="w-40 text-xs text-gray-500 hidden lg:block truncate">
                  {folder?.shared_by?.full_name}
                </div>
                <div className="w-24 sm:w-32 text-xs text-gray-500 hidden sm:block truncate">
                  {formatDate(folder?.updated_at)}
                </div>
              </>
            ) : (
              <>
                <div className="w-20 sm:w-24 text-xs text-gray-500 hidden sm:block truncate">
                  {formatFileSize(
                    folder?.folder_size ?? folder?.total_size ?? folder?.size,
                  )}
                </div>
                <div className="w-20 sm:w-24 text-xs text-gray-500 hidden md:block truncate">
                  Folder
                </div>
                <div className="w-40 text-[10px] sm:text-xs text-gray-500 hidden lg:block truncate">
                  {folder.file_count || 0} files, {folder.subfolder_count || 0}{" "}
                  subfolders
                </div>
                <div className="w-24 sm:w-32 text-xs text-gray-500 hidden sm:block truncate">
                  {formatDate(folder?.updated_at || folder?.created_at)}
                </div>
              </>
            )}
          </div>

          {/* Fixed-width actions area — matches header spacer w-28 sm:w-36 */}
          <div
            className="ml-4 w-28 sm:w-36 shrink-0 flex items-center justify-end gap-2"
            onClick={(e) => e.stopPropagation()}
          >
            {folder.comment && (
              <MessageCircle
                size={14}
                title={folder.comment}
                className="text-teal-500 shrink-0"
              />
            )}
            <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
              <DropdownMenuTrigger asChild onClick={(e) => e.stopPropagation()}>
                <button className="p-1.5 text-gray-400 hover:text-gray-600 rounded-full hover:bg-gray-100 cursor-pointer transition-colors outline-none focus:ring-2 focus:ring-teal-500/20">
                  <MoreVertical size={16} />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="border-0 shadow-lg bg-card w-56"
              >
                {!isSharedView && (
                  <DropdownMenuLabel
                    className="cursor-pointer hover:bg-sidebar flex items-center gap-2"
                    onClick={() => {
                      setIsUpdateFolderOpen(true);
                      setFolderName(folder.name);
                    }}
                  >
                    <Edit size={15} />
                    Rename
                  </DropdownMenuLabel>
                )}

                <DropdownMenuSeparator />

                {!isSharedView && (
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="cursor-pointer hover:bg-sidebar flex items-center gap-2">
                      <UserPlus size={15} />
                      Share
                    </DropdownMenuSubTrigger>

                    <DropdownMenuSubContent className="w-48 bg-card border-none">
                      <DropdownMenuItem
                        className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
                        onClick={() => {
                          setIsShareDialogOpen(true);
                        }}
                      >
                        <UserPlus size={15} /> Share
                      </DropdownMenuItem>

                      <DropdownMenuItem
                        className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
                        onClick={() => {
                          setIsShareDialogOpen(true);
                        }}
                      >
                        <Link2 size={15} /> Copy link
                      </DropdownMenuItem>
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                )}

                {!isSharedView && (
                  <DropdownMenuItem
                    className="cursor-pointer hover:bg-sidebar flex items-center gap-2"
                    onClick={() => {
                      setIsCommentDialogOpen(true);
                      setComment(folder.comment);
                    }}
                  >
                    <BiComment size={15} />
                    Comment
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem
                  className="cursor-pointer hover:bg-sidebar flex items-center gap-2"
                  onClick={(e) => {
                    e.stopPropagation();
                    setIsRemarksOpen(true);
                  }}
                >
                  <MessageSquare size={15} />
                  Remarks
                </DropdownMenuItem>

                {!isTrashView && (
                  <DropdownMenuItem
                    className="cursor-pointer hover:bg-sidebar flex items-center gap-2"
                    onClick={(e) => {
                      e.stopPropagation();
                      if (folder.is_locked) {
                        setIsRemoveLockOpen(true);
                      } else {
                        setIsSetLockOpen(true);
                      }
                    }}
                  >
                    {folder.is_locked ? (
                      <>
                        <Unlock size={15} />
                        Remove Lock
                      </>
                    ) : (
                      <>
                        <Lock size={15} />
                        Lock Folder
                      </>
                    )}
                  </DropdownMenuItem>
                )}

                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    folder.is_backed_up
                      ? handleRemoveFromBackup()
                      : handleBackup();
                  }}
                  className={`gap-2 cursor-pointer ${folder.is_backed_up ? "text-red-400 focus:bg-red-400/20" : "focus:bg-blue-500/20"}`}
                >
                  <Shield
                    size={14}
                    className={
                      folder.is_backed_up ? "text-red-400" : "text-blue-400"
                    }
                  />
                  <span>
                    {folder.is_backed_up ? "Remove from Backup" : "Backup"}
                  </span>
                </DropdownMenuItem>

                <DropdownMenuSub>
                  <DropdownMenuSubTrigger className="cursor-pointer hover:bg-sidebar flex items-center gap-2">
                    <HelpCircle size={15} />
                    File Information
                  </DropdownMenuSubTrigger>

                  <DropdownMenuSubContent className="w-48 bg-card border-none">
                    <DropdownMenuItem
                      className="flex items-center gap-2 cursor-pointer hover:bg-sidebar"
                      onClick={() => setIsFolderInfoOpen(true)}
                    >
                      <Info size={15} /> Details
                    </DropdownMenuItem>
                  </DropdownMenuSubContent>
                </DropdownMenuSub>

                {/* Move to folder */}
                {!isSharedView && !isTrashView && foldersList?.length > 0 && (
                  <DropdownMenuSub>
                    <DropdownMenuSubTrigger className="flex items-center gap-2 cursor-pointer hover:bg-sidebar">
                      <Move size={15} className="text-teal-500" /> Move to
                      Folder
                    </DropdownMenuSubTrigger>
                    <DropdownMenuSubContent className="bg-card border-none w-full max-w-xs sm:max-w-sm max-h-60 overflow-y-auto">
                      <DropdownMenuItem
                        className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar cursor-pointer"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleMoveToFolder(null);
                        }}
                      >
                        <Folder size={15} /> Root (No Folder)
                      </DropdownMenuItem>
                      <DropdownMenuSeparator />
                      {foldersList.map((f) => (
                        <DropdownMenuItem
                          key={f.id}
                          className="flex items-center gap-2 px-3 py-2 rounded hover:bg-sidebar cursor-pointer"
                          onClick={(e) => {
                            e.stopPropagation();
                            handleMoveToFolder(f.id);
                          }}
                          disabled={
                            folder.id === f.id ||
                            folder.parent_folder_id === f.id
                          }
                        >
                          <Folder size={15} /> {f.name}
                        </DropdownMenuItem>
                      ))}
                    </DropdownMenuSubContent>
                  </DropdownMenuSub>
                )}
                <DropdownMenuSeparator />

                {!isSharedView && isTrashView ? (
                  <>
                    <DropdownMenuLabel
                      className={`cursor-pointer hover:bg-sidebar flex items-center gap-2 text-green-600 ${
                        isRestoring ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handleRestore();
                      }}
                      disabled={isRestoring}
                    >
                      <RotateCcw size={15} />
                      {isRestoring ? "Restoring..." : "Restore"}
                    </DropdownMenuLabel>
                    <DropdownMenuLabel
                      className={`cursor-pointer hover:bg-sidebar flex items-center gap-2 text-red-500 ${
                        isDeleting ? "opacity-50 cursor-not-allowed" : ""
                      }`}
                      onClick={(e) => {
                        e.stopPropagation();
                        handlePermanentDelete();
                      }}
                      disabled={isDeleting}
                    >
                      <Trash size={15} />
                      Delete Forever
                    </DropdownMenuLabel>
                  </>
                ) : (
                  <DropdownMenuLabel
                    className="cursor-pointer hover:bg-sidebar flex items-center gap-2 text-red-500"
                    onClick={() => setIsConfirmDialogOpen(true)}
                  >
                    <Trash size={15} />
                    Delete
                  </DropdownMenuLabel>
                )}
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <FolderNameDialog
          isOpen={isUpdateFolderOpen}
          onClose={() => setIsUpdateFolderOpen(false)}
          folderName={folderName}
          setFolderName={setFolderName}
          handleRename={handleRename}
          isUpdate={true}
        />

        <FileCommentCard
          isOpen={isCommentDialogOpen}
          onClose={() => setIsCommentDialogOpen(false)}
          comment={comment}
          setComment={setComment}
          handleAddComment={handleAddComment}
        />

        <FolderShareDialog
          isOpen={isShareDialogOpen}
          onClose={() => setIsShareDialogOpen(false)}
          folder={folder}
        />

        <FolderInfoCard
          isOpen={isFolderInfoOpen}
          onClose={() => setIsFolderInfoOpen(false)}
          folder={folder}
        />

        <ConfirmationDialog
          isOpen={isConfirmDialogOpen}
          onClose={() => setIsConfirmDialogOpen(false)}
          onConfirm={handleMoveToTrash}
          title="Delete the folder?"
          message={`Are you sure you want to delete "${folder.name}"?`}
          confirmText="Delete"
          cancelText="Cancel"
          confirmVariant="danger"
        />

        <SetLockModal
          isOpen={isSetLockOpen}
          onClose={() => setIsSetLockOpen(false)}
          itemType={itemType}
          itemId={folder.id}
          itemName={folder.name}
          onSuccess={() => {
            dispatch(
              showToast({
                message: "Folder locked successfully",
                type: "success",
              }),
            );
            if (onUpdate) onUpdate({ ...folder, is_locked: true });
            else dispatch(fetchAllData());
          }}
        />

        <RemoveLockModal
          isOpen={isRemoveLockOpen}
          onClose={() => setIsRemoveLockOpen(false)}
          itemType={itemType}
          itemId={folder.id}
          itemName={folder.name}
          onSuccess={() => {
            dispatch(
              showToast({
                message: "Lock removed successfully",
                type: "success",
              }),
            );
            if (onUpdate) onUpdate({ ...folder, is_locked: false });
            else dispatch(fetchAllData());
          }}
        />

        <AccessLockModal
          isOpen={isAccessLockOpen}
          onClose={() => setIsAccessLockOpen(false)}
          itemType={itemType}
          itemId={folder.id}
          itemName={folder.name}
          onSuccess={() => {
            router.push(`/dashboard/folder/${folder.id}`);
          }}
        />
      </>
    );
  }
  return (
    <>
      <div
        className="group relative cursor-pointer w-full"
        onClick={handleOpenFolder}
        draggable
        onDragStart={(e) => {
          e.dataTransfer.setData(
            "folder_context",
            JSON.stringify({ id: folder.id, name: folder.name }),
          );
        }}
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
      >
        {/* Physical Folder Shape Structure */}
        <div className="relative pt-3">
          {/* The Tab */}
          <div
            className={`absolute top-0 left-0 w-24 h-10 rounded-t-2xl transition-all duration-300 ${
              isDragOver ? "bg-teal-700" : "bg-teal-600"
            }`}
          />

          {/* The Body */}
          <div
            className={`relative z-10 border-2 border-transparent rounded-2xl rounded-tl-none p-6 transition-all duration-300 shadow-xl group-hover:shadow-2xl flex flex-col h-52 overflow-hidden ${
              isDragOver ? "bg-teal-700 ring-4 ring-white/20" : "bg-teal-600"
            }`}
          >
            {/* Top Section: Shared Info */}
            <div className="relative z-10 flex flex-col gap-3 mb-auto">
              {isSharedView || folder.is_shared ? (
                <>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/70">
                    Shared with
                  </span>
                  <div className="flex -space-x-3">
                    {folder?.shared_by && (
                      <div
                        className="w-10 h-10 rounded-full border-2 border-teal-600 bg-white/20 backdrop-blur-md flex items-center justify-center text-xs text-white font-bold shadow-sm"
                        title={`Shared by ${folder.shared_by.full_name}`}
                      >
                        {folder.shared_by.full_name?.charAt(0) || "U"}
                      </div>
                    )}
                    {!folder?.shared_by &&
                      [...Array(3)].map((_, i) => (
                        <div
                          key={i}
                          className="w-10 h-10 rounded-full border-2 border-teal-600 bg-white/20 backdrop-blur-md flex items-center justify-center text-xs text-white font-bold shadow-sm"
                        >
                          {String.fromCharCode(65 + i)}
                        </div>
                      ))}
                  </div>
                </>
              ) : (
                <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center">
                  <Folder className="w-6 h-6 text-white" />
                </div>
              )}
            </div>

            {/* Global Action Trigger (More Menu) */}
            <div
              className="absolute top-4 right-4 z-20"
              onClick={(e) => e.stopPropagation()}
              onPointerDown={(e) => e.stopPropagation()}
            >
              <DropdownMenu open={isMenuOpen} onOpenChange={setIsMenuOpen}>
                <DropdownMenuTrigger
                  asChild
                  onClick={(e) => e.stopPropagation()}
                >
                  <button className="p-2 text-white/50 hover:text-white rounded-full hover:bg-white/10 transition-colors outline-none cursor-pointer">
                    <MoreVertical size={22} />
                  </button>
                </DropdownMenuTrigger>

                <DropdownMenuContent
                  align="end"
                  className="border-0 shadow-xl bg-card w-48 p-1.5"
                >
                  {!isSharedView && (
                    <DropdownMenuItem
                      className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                      onClick={() => {
                        setIsUpdateFolderOpen(true);
                        setFolderName(folder.name);
                      }}
                    >
                      <Edit size={16} className="text-teal-500" />
                      Rename
                    </DropdownMenuItem>
                  )}

                  {!isSharedView && (
                    <DropdownMenuItem
                      className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                      onClick={() => setIsShareDialogOpen(true)}
                    >
                      <UserPlus size={16} className="text-teal-500" />
                      Share
                    </DropdownMenuItem>
                  )}

                  {!isSharedView && (
                    <DropdownMenuItem
                      className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                      onClick={() => {
                        setComment(folder.comment || "");
                        setIsCommentDialogOpen(true);
                      }}
                    >
                      <MessageCircle size={16} className="text-teal-500" />
                      Comment
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem
                    className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsRemarksOpen(true);
                    }}
                  >
                    <MessageSquare size={16} className="text-teal-500" />
                    Remarks
                  </DropdownMenuItem>
                  {/* Lock/Unlock Option */}
                  {!isTrashView && (
                    <DropdownMenuItem
                      className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                      onClick={(e) => {
                        e.stopPropagation();
                        if (folder.is_locked) {
                          setIsRemoveLockOpen(true);
                        } else {
                          setIsSetLockOpen(true);
                        }
                      }}
                    >
                      {folder.is_locked ? (
                        <>
                          <Unlock size={16} className="text-teal-500" />
                          Remove Lock
                        </>
                      ) : (
                        <>
                          <Lock size={16} className="text-teal-500" />
                          Lock Folder
                        </>
                      )}
                    </DropdownMenuItem>
                  )}

                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      folder.is_backed_up
                        ? handleRemoveFromBackup()
                        : handleBackup();
                    }}
                    className={`gap-2 cursor-pointer rounded-md flex items-center py-2 px-3 text-sm transition-colors ${
                      folder.is_backed_up
                        ? "text-red-500 hover:bg-red-500/10"
                        : "hover:bg-blue-500/10"
                    }`}
                  >
                    <Shield
                      size={16}
                      className={
                        folder.is_backed_up ? "text-red-500" : "text-blue-500"
                      }
                    />
                    <span>
                      {folder.is_backed_up
                        ? "Remove from Backup"
                        : "Backup Settings"}
                    </span>
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsFolderInfoOpen(true);
                    }}
                    className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                  >
                    <Eye size={16} className="text-teal-500" />
                    Information
                  </DropdownMenuItem>

                  <DropdownMenuSeparator className="my-1.5 opacity-50" />

                  {!isSharedView && isTrashView ? (
                    <>
                      <DropdownMenuItem
                        className="cursor-pointer hover:bg-green-500/10 rounded-md flex items-center gap-2 py-2 px-3 text-sm text-green-600 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          handleRestore();
                        }}
                      >
                        <RotateCcw size={16} />
                        Restore
                      </DropdownMenuItem>
                      <DropdownMenuItem
                        className="cursor-pointer hover:bg-red-500/10 rounded-md flex items-center gap-2 py-2 px-3 text-sm text-red-500 transition-colors"
                        onClick={(e) => {
                          e.stopPropagation();
                          handlePermanentDelete();
                        }}
                      >
                        <Trash size={16} />
                        Delete Forever
                      </DropdownMenuItem>
                    </>
                  ) : (
                    <DropdownMenuItem
                      className="cursor-pointer hover:bg-red-500/10 rounded-md flex items-center gap-2 py-2 px-3 text-sm text-red-500 transition-colors"
                      onClick={() => setIsConfirmDialogOpen(true)}
                    >
                      <Trash size={16} />
                      Delete
                    </DropdownMenuItem>
                  )}
                </DropdownMenuContent>
              </DropdownMenu>
            </div>

            {/* Bottom Section: Folder Information */}
            <div className="relative z-10 mt-4">
              <span className="text-[10px] font-black uppercase tracking-[0.2em] text-white/70 block mb-1.5">
                Folder
              </span>
              <h3
                className="text-xl font-bold text-white truncate mb-2 leading-tight"
                title={folder.name}
              >
                {folder.name}
              </h3>
              <div className="flex items-center justify-between">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-white/60 text-[10px] sm:text-xs font-bold uppercase tracking-wider">
                  <span className="flex items-center gap-1.5 shrink-0">
                    {folder.file_count || 0} Files
                  </span>
                  <span className="hidden xs:block w-1 h-1 rounded-full bg-white/30" />
                  <span className="flex items-center gap-1.5 shrink-0">
                    {folder.subfolder_count || 0} Folders
                  </span>
                </div>
                {folder.comment && (
                  <div
                    title={folder.comment}
                    className="flex items-center gap-1 bg-white/20 text-white text-[10px] font-semibold px-2 py-1 rounded-full backdrop-blur-sm"
                  >
                    <MessageCircle size={10} className="shrink-0" />
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
      </div>

      <FolderNameDialog
        isOpen={isUpdateFolderOpen}
        onClose={() => setIsUpdateFolderOpen(false)}
        folderName={folderName}
        setFolderName={setFolderName}
        handleRename={handleRename}
        isUpdate={true}
      />

      <FileCommentCard
        isOpen={isCommentDialogOpen}
        onClose={() => setIsCommentDialogOpen(false)}
        comment={comment}
        setComment={setComment}
        handleAddComment={handleAddComment}
      />

      <FolderShareDialog
        isOpen={isShareDialogOpen}
        onClose={() => setIsShareDialogOpen(false)}
        folder={folder}
      />

      <FolderInfoCard
        isOpen={isFolderInfoOpen}
        onClose={() => setIsFolderInfoOpen(false)}
        folder={folder}
      />

      <ConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={handleMoveToTrash}
        title="Delete the folder?"
        message={`Are you sure you want to delete "${folder.name}"?`}
        confirmText="Delete"
        cancelText="Cancel"
        confirmVariant="danger"
      />

      <SetLockModal
        isOpen={isSetLockOpen}
        onClose={() => setIsSetLockOpen(false)}
        itemType={itemType}
        itemId={folder.id}
        itemName={folder.name}
        onSuccess={() => {
          dispatch(
            showToast({
              message: "Folder locked successfully",
              type: "success",
            }),
          );
          if (onUpdate) onUpdate({ ...folder, is_locked: true });
          else dispatch(fetchAllData());
        }}
      />

      <RemoveLockModal
        isOpen={isRemoveLockOpen}
        onClose={() => setIsRemoveLockOpen(false)}
        itemType={itemType}
        itemId={folder.id}
        itemName={folder.name}
        onSuccess={() => {
          dispatch(
            showToast({
              message: "Lock removed successfully",
              type: "success",
            }),
          );
          if (onUpdate) onUpdate({ ...folder, is_locked: false });
          else dispatch(fetchAllData());
        }}
      />

      <AccessLockModal
        isOpen={isAccessLockOpen}
        onClose={() => setIsAccessLockOpen(false)}
        itemType={itemType}
        itemId={folder.id}
        itemName={folder.name}
        onSuccess={() => {
          router.push(`/dashboard/folder/${folder.id}`);
        }}
      />
      
      <RemarksDialog
        isOpen={isRemarksOpen}
        onClose={() => setIsRemarksOpen(false)}
        itemType={itemType}
        itemId={folder.id}
        itemName={folder.name}
      />
    </>
  );
}

