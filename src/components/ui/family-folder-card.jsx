import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Folder as HiOutlineFolder, MoreVertical as HiOutlineDotsVertical, Trash2 as HiOutlineTrash, Share2 as HiOutlineShare, Pencil as HiOutlinePencil } from "lucide-react"; // TODO: migrate remaining
import { MessageSquare as BiComment } from "lucide-react";
import { familyService } from "@/lib/familyService";
import { backupService } from "@/lib/backupService";
import { fetchAllData } from "@/store/slices/filesSlice";
import { showToast } from "@/store/slices/toastSlice";
import { SetLockModal, RemoveLockModal, AccessLockModal } from "./lock-modals";
import { getItemPassword } from "@/lib/utils";
import { Lock, Unlock, Shield, Eye, MessageSquare } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import FamilyFolderShareDialog from "./family-folder-share-dialog";
import FileCommentCard from "./file-comment-card";
import FolderInfoCard from "./folder-info-card";
import RemarksDialog from "./remarks-dialog";


const formatDate = (dateString) => {
  if (!dateString) return "—";
  const date = new Date(dateString);
  const now = new Date();
  const diffDays = Math.ceil(Math.abs(now - date) / (1000 * 60 * 60 * 24));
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

export const FamilyFolderCard = ({
  folder,
  handleInitiateRename,
  viewMode = "grid",
  onRefresh = null,
  isTrashView = false,
}) => {
  const [shareDialogOpen, setShareDialogOpen] = useState(false);
  const [folderInfoDialogOpen, setFolderInfoDialogOpen] = useState(false);
  const [commentDialogOpen, setCommentDialogOpen] = useState(false);
  const [comment, setComment] = useState(folder.comment || "");
  const [shareInfo, setShareInfo] = useState(null);
  const [isDragOver, setIsDragOver] = useState(false);
  const [isSetLockOpen, setIsSetLockOpen] = useState(false);
  const [isRemoveLockOpen, setIsRemoveLockOpen] = useState(false);
  const [isAccessLockOpen, setIsAccessLockOpen] = useState(false);
  const [isRemarksOpen, setIsRemarksOpen] = useState(false);
  const router = useRouter();
  const dispatch = useAppDispatch();

  const fetchShareInfo = async () => {
    try {
      const result = await familyService.getFolderShareInfo(folder.id);
      if (result.success && result.share) {
        setShareInfo(result.share);
      } else {
        setShareInfo(null);
      }
    } catch (error) {
      // Silently handle
    }
  };

  // Fetch share info only when needed (hover or interaction)
  const handleOpenChange = (open) => {
    if (open && !shareInfo) {
      fetchShareInfo();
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

  const handleDrop = async (e) => {
    e.preventDefault();
    setIsDragOver(false);
    const fileId = e.dataTransfer.getData("text/plain");
    if (fileId) {
      try {
        await familyService.updateFile(parseInt(fileId), { folder: folder.id });
        dispatch(fetchAllData());
        if (onRefresh) onRefresh();
        dispatch(
          showToast({
            message: `File moved to ${folder.name}`,
            type: "success",
          }),
        );
      } catch (error) {
        console.error("Error moving file:", error);
        dispatch(
          showToast({
            message: "Failed to move file",
            type: "error",
          }),
        );
      }
    }
  };

  const handleDeleteFolder = async (id) => {
    try {
      await familyService.deleteFolder(id);
      dispatch(
        showToast({
          message: "Folder deleted successfully",
          type: "success",
        }),
      );
      dispatch(fetchAllData());
      if (onRefresh) onRefresh();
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

  const handleAddComment = async () => {
    try {
      const response = await familyService.updateFolder(folder.id, {
        comment: comment,
      });
      // The update might return the full folder or just some fields
      // Based on my backend PATCH implementation, it returns the serialized folder
      folder.comment = response.comment;
      dispatch(
        showToast({
          message: "Comment updated successfully",
          type: "success",
        }),
      );
      setCommentDialogOpen(false);
    } catch (error) {
      console.error("Failed to update comment:", error);
      dispatch(
        showToast({
          message: error?.message || "Failed to update comment",
          type: "error",
        }),
      );
    }
  };

  const handleFolderClick = (e) => {
    // Don't trigger if any dialogs are open
    if (shareDialogOpen || folderInfoDialogOpen || commentDialogOpen || isAccessLockOpen || isSetLockOpen || isRemoveLockOpen) {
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

    if (folder.is_locked && !getItemPassword("family_folder", folder.id)) {
      setIsAccessLockOpen(true);
      return;
    }
    router.push(`/dashboard/family/folder/${folder.id}`);
  };

  const handleBackup = async () => {
    try {
      const res = await backupService.backupItems([], [folder.id], "family");
      if (res.success) {
        dispatch(
          showToast({
            message: "Folder backed up successfully",
            type: "success",
          }),
        );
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
    try {
      const res = await backupService.removeFromBackup([], [], {
        originalFolderIds: [folder.id],
        type: "family",
      });

      if (res.success) {
        dispatch(
          showToast({
            message: "Folder removed from backup successfully",
            type: "success",
          }),
        );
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

  if (viewMode === "list") {
    return (
      <>
        <div
          className="group flex items-center justify-between p-3 bg-card border-b border-border hover:bg-secondary/50 transition-colors cursor-pointer"
          onClick={handleFolderClick}
          draggable={true}
          onDragStart={(e) => {
            e.dataTransfer.setData(
              "folder_context",
              JSON.stringify({ id: folder.id, name: folder.name }),
            );
          }}
        >
          <div className="flex items-center gap-4 flex-1 min-w-0">
            <div className="w-8 h-8 shrink-0 flex items-center justify-center">
              <HiOutlineFolder className="w-6 h-6 text-blue-500" />
            </div>

            <div className="flex-1 min-w-0">
              <p className="font-medium text-sm text-foreground truncate">
                {folder.name}
              </p>
              {folder.is_locked && (
                <div className="item-lock-badge ml-2" title="Locked">
                  <Lock size={10} className="text-blue-500" />
                </div>
              )}
            </div>

            <div className="w-20 sm:w-24 text-xs text-slate-500 hidden sm:block truncate">
              {formatFileSize(folder?.folder_size ?? folder?.total_size ?? folder?.size)}
            </div>
            <div className="w-20 sm:w-24 text-xs text-slate-500 hidden md:block truncate">
              Folder
            </div>
            <div className="w-40 text-[10px] sm:text-xs text-slate-500 hidden lg:block truncate">
              {folder.file_count || 0} files, {folder.subfolder_count || 0} subfolders
            </div>
            <div className="w-24 sm:w-32 text-xs text-slate-500 hidden sm:block truncate">
              {formatDate(folder?.updated_at || folder?.created_at)}
            </div>
          </div>

          <div
            className="ml-4 w-28 sm:w-36 shrink-0 flex items-center justify-end"
            onClick={(e) => e.stopPropagation()}
          >
            <DropdownMenu onOpenChange={handleOpenChange}>
              <DropdownMenuTrigger asChild>
                <button
                  className="p-1.5 text-slate-400 hover:text-slate-600 rounded-full hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors outline-none"
                  onClick={(e) => e.stopPropagation()}
                >
                  <HiOutlineDotsVertical className="w-4 h-4" />
                </button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="end"
                className="border-0 shadow-lg bg-card w-48"
              >
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setShareDialogOpen(true);
                  }}
                  className="cursor-pointer hover:bg-sidebar"
                >
                  <HiOutlineShare className="mr-2" size={16} />
                  Share
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    handleInitiateRename(folder.id);
                  }}
                  className="cursor-pointer hover:bg-sidebar"
                >
                  <HiOutlinePencil className="mr-2" size={16} />
                  Rename
                </DropdownMenuItem>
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
                    size={16}
                    className={
                      folder.is_backed_up ? "text-red-400" : "text-blue-400"
                    }
                  />
                  <span>
                    {folder.is_backed_up ? "Remove from Backup" : "Backup"}
                  </span>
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
                    setIsRemarksOpen(true);
                  }}
                  className="cursor-pointer hover:bg-sidebar"
                >
                  <MessageSquare className="mr-2" size={16} />
                  Remarks
                </DropdownMenuItem>

                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    setFolderInfoDialogOpen(true);
                  }}
                  className="cursor-pointer hover:bg-sidebar"
                >
                  <Eye className="mr-2" size={16} />
                  Info
                </DropdownMenuItem>
                <DropdownMenuItem
                  onClick={(e) => {
                    e.stopPropagation();
                    handleDeleteFolder(folder.id);
                  }}
                  className="cursor-pointer hover:bg-sidebar text-red-600"
                >
                  <HiOutlineTrash className="mr-2" size={16} />
                  Delete
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>
          </div>
        </div>

        <FamilyFolderShareDialog
          isOpen={shareDialogOpen}
          onClose={() => setShareDialogOpen(false)}
          folder={folder}
          fetchShareInfo={fetchShareInfo}
        />

        <FileCommentCard
          isOpen={commentDialogOpen}
          onClose={() => setCommentDialogOpen(false)}
          comment={comment}
          setComment={setComment}
          handleAddComment={handleAddComment}
        />

        <FolderInfoCard
          isOpen={folderInfoDialogOpen}
          onClose={() => setFolderInfoDialogOpen(false)}
          folder={folder}
        />

        <SetLockModal
          isOpen={isSetLockOpen}
          onClose={() => setIsSetLockOpen(false)}
          itemType="family_folder"
          itemId={folder.id}
          itemName={folder.name}
          onSuccess={() => {
            dispatch(
              showToast({ message: "Folder locked successfully", type: "success" }),
            );
            if (onRefresh) onRefresh();
            else dispatch(fetchAllData());
          }}
        />

        <RemoveLockModal
          isOpen={isRemoveLockOpen}
          onClose={() => setIsRemoveLockOpen(false)}
          itemType="family_folder"
          itemId={folder.id}
          itemName={folder.name}
          onSuccess={() => {
            dispatch(
              showToast({ message: "Lock removed successfully", type: "success" }),
            );
            if (onRefresh) onRefresh();
            else dispatch(fetchAllData());
          }}
        />

        <AccessLockModal
          isOpen={isAccessLockOpen}
          onClose={() => setIsAccessLockOpen(false)}
          itemType="family_folder"
          itemId={folder.id}
          itemName={folder.name}
          onSuccess={() => {
            router.push(`/dashboard/family/folder/${folder.id}`);
          }}
        />
      </>
    );
  }

  return (
    <>
      <div
        className="group relative cursor-pointer w-full"
        onClick={handleFolderClick}
        draggable={true}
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
              isDragOver ? "bg-teal-600" : "bg-teal-600"
            }`}
          />

          {/* The Body */}
          <div
            className={`relative z-10 border-2 border-transparent rounded-2xl rounded-tl-none p-6 transition-all duration-300 shadow-xl group-hover:shadow-2xl flex flex-col h-52 overflow-hidden ${
              isDragOver ? "bg-teal-600 ring-4 ring-teal-600" : "bg-teal-600"
            }`}
          >
            {/* Top Section: Shared Info */}
            <div className="relative z-10 flex flex-col gap-3 mb-auto">
              {shareInfo ? (
                <>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em] text-foreground/70">
                    Shared with
                  </span>
                  <div className="flex -space-x-3 overflow-hidden">
                    {shareInfo.members?.slice(0, 3).map((m, i) => (
                      <div
                        key={m.id}
                        className="w-10 h-10 rounded-full border-2 border-teal-600 bg-white/20 backdrop-blur-md flex items-center justify-center text-[10px] text-white font-bold shadow-sm"
                        title={m.full_name}
                      >
                        {m.full_name?.charAt(0) || "U"}
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <div className="w-11 h-11 rounded-xl bg-white/10 flex items-center justify-center">
                  <HiOutlineFolder className="w-6 h-6 text-white" />
                </div>
              )}
            </div>

            {/* Global Action Trigger (More Menu) */}
            <div
              className="absolute top-4 right-4 z-20"
              onClick={(e) => e.stopPropagation()}
            >
              <DropdownMenu onOpenChange={handleOpenChange}>
                <DropdownMenuTrigger asChild>
                  <button
                    className="p-2 text-white/50 hover:text-white rounded-full hover:bg-white/10 transition-colors outline-none cursor-pointer"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <HiOutlineDotsVertical className="w-5 h-5" />
                  </button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="end"
                  className="border-0 shadow-xl bg-card w-48 p-1.5"
                >
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      setShareDialogOpen(true);
                    }}
                    className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                  >
                    <HiOutlineShare size={16} className="text-blue-500" />
                    Share
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      handleInitiateRename(folder.id);
                    }}
                    className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                  >
                    <HiOutlinePencil size={16} className="text-blue-500" />
                    Rename
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      folder.is_backed_up
                        ? handleRemoveFromBackup()
                        : handleBackup();
                    }}
                    className={`gap-2 cursor-pointer rounded-md flex items-center py-2 px-3 text-sm transition-colors ${folder.is_backed_up ? "text-red-500 hover:bg-red-500/10" : "hover:bg-blue-500/10"}`}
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
                          <Unlock size={16} className="text-blue-500" />
                          Remove Lock
                        </>
                      ) : (
                        <>
                          <Lock size={16} className="text-blue-500" />
                          Lock Folder
                        </>
                      )}
                    </DropdownMenuItem>
                  )}
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      setComment(folder.comment || "");
                      setCommentDialogOpen(true);
                    }}
                    className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                  >
                    <BiComment size={16} className="text-blue-500" />
                    Comment
                  </DropdownMenuItem>

                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsRemarksOpen(true);
                    }}
                    className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                  >
                    <MessageSquare size={16} className="text-blue-500" />
                    Remarks
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      setFolderInfoDialogOpen(true);
                    }}
                    className="cursor-pointer hover:bg-secondary/50 rounded-md flex items-center gap-2 py-2 px-3 text-sm transition-colors"
                  >
                    <Eye size={16} className="text-blue-500" />
                    Information
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={(e) => {
                      e.stopPropagation();
                      handleDeleteFolder(folder.id);
                    }}
                    className="cursor-pointer hover:bg-red-500/10 rounded-md flex items-center gap-2 py-2 px-3 text-sm text-red-500 transition-colors"
                  >
                    <HiOutlineTrash size={16} />
                    Delete
                  </DropdownMenuItem>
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
              {folder.is_locked && (
                <div className="absolute top-4 left-4 z-20 item-lock-badge" title="Locked">
                  <Lock size={12} className="text-white" />
                </div>
              )}
              <div className="flex items-center gap-4 text-white/60 text-xs font-bold uppercase tracking-wider">
                <span className="flex items-center gap-2">
                  {folder.file_count || 0} Files
                </span>
                <span className="w-1 h-1 rounded-full bg-white/30" />
                <span className="flex items-center gap-2">
                  {folder.subfolder_count || 0} Folders
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      <FamilyFolderShareDialog
        isOpen={shareDialogOpen}
        onClose={() => setShareDialogOpen(false)}
        folder={folder}
        fetchShareInfo={fetchShareInfo}
      />

      <FileCommentCard
        isOpen={commentDialogOpen}
        onClose={() => setCommentDialogOpen(false)}
        comment={comment}
        setComment={setComment}
        handleAddComment={handleAddComment}
      />

      <FolderInfoCard
        isOpen={folderInfoDialogOpen}
        onClose={() => setFolderInfoDialogOpen(false)}
        folder={folder}
      />

      <SetLockModal
        isOpen={isSetLockOpen}
        onClose={() => setIsSetLockOpen(false)}
        itemType="family_folder"
        itemId={folder.id}
        itemName={folder.name}
        onSuccess={() => {
          dispatch(
            showToast({ message: "Folder locked successfully", type: "success" }),
          );
          if (onRefresh) onRefresh();
          else dispatch(fetchAllData());
        }}
      />

      <RemoveLockModal
        isOpen={isRemoveLockOpen}
        onClose={() => setIsRemoveLockOpen(false)}
        itemType="family_folder"
        itemId={folder.id}
        itemName={folder.name}
        onSuccess={() => {
          dispatch(
            showToast({ message: "Lock removed successfully", type: "success" }),
          );
          if (onRefresh) onRefresh();
          else dispatch(fetchAllData());
        }}
      />

      <AccessLockModal
        isOpen={isAccessLockOpen}
        onClose={() => setIsAccessLockOpen(false)}
        itemType="family_folder"
        itemId={folder.id}
        itemName={folder.name}
        onSuccess={() => {
          router.push(`/dashboard/family/folder/${folder.id}`);
        }}
      />

      <RemarksDialog
        isOpen={isRemarksOpen}
        onClose={() => setIsRemarksOpen(false)}
        itemType="family_folder"
        itemId={folder.id}
        itemName={folder.name}
      />
    </>
  );
};

