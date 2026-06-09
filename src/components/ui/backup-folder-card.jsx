"use client";

import React, { useState } from "react";
import {
  Folder,
  RefreshCcw,
  RefreshCw,
  Trash2,
  Shield,
  MoreVertical,
  FolderOpen,
  Calendar,
  Layers,
  ChevronRight,
} from "lucide-react";
// import { format } from "date-fns";
import { useDispatch } from "react-redux";
import { showToast } from "@/store/slices/toastSlice";
import { backupService } from "@/lib/backupService";
import { fetchAllData } from "@/store/slices/filesSlice";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "./dropdown-menu";

const BackupFolderCard = ({
  folder,
  viewMode = "grid",
  onRefresh,
  onClick,
}) => {
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSyncing, setIsSyncing] = useState(false);
  const [isRemoving, setIsRemoving] = useState(false);
  const dispatch = useDispatch();

  const handleRestore = async (e) => {
    e.stopPropagation();
    try {
      setIsRefreshing(true);
      const response = await backupService.restoreItems([], [folder.id]);
      if (response.success) {
        const wasSkipped = response.skipped_folders?.length > 0;
        dispatch(
          showToast({
            message:
              response.message ||
              (wasSkipped
                ? "Folder already exists in your dashboard"
                : "Folder restored successfully"),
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
          message: error.message || "Failed to restore folder",
          type: "error",
        }),
      );
    } finally {
      setIsRefreshing(false);
    }
  };

  const handleSync = async (e) => {
    e.stopPropagation();
    try {
      setIsSyncing(true);
      const response = await backupService.syncBackup(folder.id);
      if (response.success) {
        dispatch(
          showToast({
            message: response.message || "Backup synced successfully",
            type: "success",
          }),
        );
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to sync backup",
          type: "error",
        }),
      );
    } finally {
      setIsSyncing(false);
    }
  };

  const handleRemove = async (e) => {
    e.stopPropagation();
    try {
      setIsRemoving(true);
      const response = await backupService.removeFromBackup([], [folder.id]);
      if (response.success) {
        dispatch(
          showToast({
            message: "Folder removed from backup",
            type: "success",
          }),
        );
        dispatch(fetchAllData());
        if (onRefresh) onRefresh();
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to remove folder",
          type: "error",
        }),
      );
    } finally {
      setIsRemoving(false);
    }
  };

  if (viewMode === "list") {
    return (
      <div
        onClick={() => onClick && onClick(folder)}
        className="flex items-center justify-between p-3 rounded-xl bg-white/5 border border-white/10 hover:bg-white/10 transition-all duration-300 group cursor-pointer"
        draggable={true}
        onDragStart={(e) => {
          e.dataTransfer.setData(
            "folder_context",
            JSON.stringify({ id: folder.id, name: folder.name }),
          );
        }}
      >
        <div className="flex items-center gap-3">
          <div className="p-2 rounded-lg bg-orange-500/10 text-orange-400 group-hover:scale-110 transition-transform">
            <Folder className="w-5 h-5 fill-current" />
          </div>
          <div>
            <h3 className="text-sm font-medium text-foreground truncate max-w-[200px]">
              {folder.name}
            </h3>
            <div className="flex items-center gap-2 text-xs text-slate-400">
              <span>{folder.file_count || 0} files</span>
              <span>•</span>
              <span className="flex items-center gap-1">
                <Calendar className="w-3 h-3" />
                {new Intl.DateTimeFormat("en-US", {
                  month: "short",
                  day: "numeric",
                  year: "numeric",
                }).format(new Date(folder.backed_up_at))}
              </span>
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            onClick={handleRestore}
            disabled={isRefreshing}
            className="p-2 rounded-lg hover:bg-green-500/20 text-slate-400 hover:text-green-400 transition-colors"
            title="Restore Folder"
          >
            <RefreshCcw
              className={`w-4 h-4 ${isRefreshing ? "animate-spin" : ""}`}
            />
          </button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                onClick={(e) => e.stopPropagation()}
                className="p-2 rounded-lg hover:bg-foreground/60 text-foreground hover:text-background transition-colors cursor-pointer"
                title="More options"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-slate-900 border-white/10 text-white"
            >
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onClick && onClick(folder);
                }}
                className="gap-2 cursor-pointer"
              >
                <FolderOpen className="w-4 h-4 text-blue-400" />
                <span>Open Folder</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleSync}
                disabled={isSyncing}
                className="gap-2 cursor-pointer focus:bg-blue-500/20"
              >
                <RefreshCw
                  className={`w-4 h-4 text-blue-400 ${isSyncing ? "animate-spin" : ""}`}
                />
                <span>Sync Backup</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleRestore}
                className="gap-2 cursor-pointer focus:bg-green-500/20"
              >
                <RefreshCcw className="w-4 h-4 text-green-400" />
                <span>Restore All</span>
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
          <ChevronRight className="w-4 h-4 text-slate-600 group-hover:text-slate-400 group-hover:translate-x-1 transition-all" />
        </div>
      </div>
    );
  }

  return (
    <div
      onClick={() => onClick && onClick(folder)}
      className="relative group rounded-2xl bg-card border border-border hover:border-orange-500/50 transition-all duration-300 cursor-pointer flex flex-col overflow-hidden"
      draggable={true}
      onDragStart={(e) => {
        e.dataTransfer.setData(
          "folder_context",
          JSON.stringify({ id: folder.id, name: folder.name }),
        );
      }}
    >
      {/* Header */}
      <div className="flex items-center justify-between px-4 py-3">
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <Folder className="w-5 h-5 text-orange-400 fill-current" />
          <div className="flex-1 min-w-0">
            <h6
              className="text-sm font-medium text-foreground truncate px-2"
              title={folder.name}
            >
              {folder.name}
            </h6>
          </div>
        </div>

        <div onClick={(e) => e.stopPropagation()}>
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <button
                onClick={(e) => e.stopPropagation()}
                className="p-1.5 rounded-lg text-card-foreground bg-card transition-colors cursor-pointer"
              >
                <MoreVertical className="w-4 h-4" />
              </button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-card border border-border text-card-foreground"
            >
              <DropdownMenuItem
                onClick={(e) => {
                  e.stopPropagation();
                  onClick && onClick(folder);
                }}
                className="gap-2 cursor-pointer focus:bg-blue-500/20"
              >
                <FolderOpen className="w-4 h-4 text-blue-400" />
                <span>Open Folder</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleSync}
                disabled={isSyncing}
                className="gap-2 cursor-pointer focus:bg-blue-500/20"
              >
                <RefreshCw
                  className={`w-4 h-4 text-blue-400 ${isSyncing ? "animate-spin" : ""}`}
                />
                <span>Sync Backup</span>
              </DropdownMenuItem>
              <DropdownMenuItem
                onClick={handleRestore}
                className="gap-2 cursor-pointer focus:bg-green-500/20"
              >
                <RefreshCcw className="w-4 h-4 text-green-400" />
                <span>Restore All</span>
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

      <div className="flex flex-col items-center gap-4 text-center px-4">
        <div className="relative">
          <div className="p-5 rounded-2xl bg-orange-500/10 text-orange-400 group-hover:scale-110 transition-transform duration-500 shadow-lg shadow-orange-500/5">
            <Folder className="w-10 h-10 fill-current" />
          </div>
          <div className="absolute -bottom-1 -right-1 p-1.5 rounded-lg bg-slate-900 border border-white/10 text-blue-400">
            <Shield className="w-3.5 h-3.5" />
          </div>
        </div>

        <div className="w-full space-y-1">
          <p className="text-xs text-slate-400">
            {folder.file_count || 0} files • {folder.subfolder_count || 0}{" "}
            folders
          </p>
        </div>

        <div className="flex items-center gap-2 w-full pt-2 pb-4">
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
          {folder.original_type}
        </span>
        <span className="flex items-center gap-1">
          <Calendar className="w-3 h-3" />
          {new Intl.DateTimeFormat("en-US", {
            month: "short",
            day: "numeric",
          }).format(new Date(folder.backed_up_at))}
        </span>
      </div>
    </div>
  );
};

export default BackupFolderCard;
