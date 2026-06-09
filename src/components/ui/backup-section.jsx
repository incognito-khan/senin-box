"use client";

import React, { useState, useEffect } from "react";
import {
  Shield,
  Search,
  ArrowLeft,
  Database,
  ChevronRight,
  Loader2,
} from "lucide-react";
import { useDispatch } from "react-redux";
import { showToast } from "@/store/slices/toastSlice";
import { backupService } from "@/lib/backupService";
import BackupFileCard from "@/components/ui/backup-file-card";
import BackupFolderCard from "@/components/ui/backup-folder-card";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";

/**
 * Reusable BackupSection component for org/family backup tabs.
 * Props:
 *  - type: "organization" | "family"
 *  - accentColor: tailwind color keyword, e.g. "teal" or "purple"
 */
const BackupSection = ({ type, accentColor = "blue" }) => {
  const { viewMode } = useView();
  const [backups, setBackups] = useState({ files: [], folders: [] });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentFolder, setCurrentFolder] = useState(null);
  const [navigationStack, setNavigationStack] = useState([]);
  const dispatch = useDispatch();

  const fetchBackups = async (folderId = null) => {
    try {
      setLoading(true);
      let data;
      if (folderId) {
        data = await backupService.getFolderDetail(folderId);
      } else {
        data = await backupService.listBackups(type);
      }

      if (data.success) {
        setBackups({
          files: data.files || [],
          folders: data.folders || [],
        });
        if (folderId) {
          setCurrentFolder(data.folder);
        } else {
          setCurrentFolder(null);
        }
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to load backups",
          type: "error",
        }),
      );
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchBackups();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [type]);

  const handleFolderClick = (folder) => {
    setNavigationStack([...navigationStack, currentFolder]);
    fetchBackups(folder.id);
  };

  const handleBack = () => {
    const newStack = [...navigationStack];
    const prevFolder = newStack.pop();
    setNavigationStack(newStack);
    fetchBackups(prevFolder?.id || null);
  };

  const filteredFolders = backups.folders.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const filteredFiles = backups.files.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const isEmpty = filteredFolders.length === 0 && filteredFiles.length === 0;

  const colorMap = {
    blue: "blue",
    teal: "teal",
    purple: "purple",
    green: "green",
  };
  const c = colorMap[accentColor] || "blue";

  return (
    <div className="flex flex-col h-full">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 mb-4">
        <div className="flex items-center gap-3">
          <div
            className={`p-2.5 rounded-xl bg-${c}-500/10 border border-${c}-500/20 text-${c}-400`}
          >
            <Shield className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-foreground capitalize">
              {type} Backups
            </h2>
            <p className="text-xs text-slate-400">
              Secure backup for {type} files and folders
            </p>
          </div>
        </div>

        <div className="flex items-center gap-3">
          <div className="relative group">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
            <input
              type="text"
              placeholder="Search backups..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 pr-4 py-2 bg-white/5 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all w-full md:w-56"
            />
          </div>
          <ViewToggle />
        </div>
      </div>

      {/* Breadcrumbs */}
      <div className="flex items-center gap-2 text-sm mb-4">
        {currentFolder && (
          <button
            onClick={handleBack}
            className="p-1.5 rounded-lg hover:bg-white/5 text-slate-400 hover:text-white transition-all flex items-center gap-1 group"
          >
            <ArrowLeft className="w-4 h-4 group-hover:-translate-x-0.5 transition-transform" />
            <span>Back</span>
          </button>
        )}
        <div className="flex items-center gap-1 text-slate-400">
          <span
            onClick={() => {
              if (currentFolder) {
                setNavigationStack([]);
                fetchBackups();
              }
            }}
            className={`cursor-pointer hover:text-foreground transition-colors ${!currentFolder ? "text-foreground font-medium" : ""}`}
          >
            Backups
          </span>
          {navigationStack.filter(Boolean).map((folder, idx) => (
            <React.Fragment key={folder?.id ?? idx}>
              <ChevronRight className="w-3.5 h-3.5 opacity-40" />
              <span className="opacity-60">{folder.name}</span>
            </React.Fragment>
          ))}
          {currentFolder && (
            <>
              <ChevronRight className="w-3.5 h-3.5 opacity-40" />
              <span className={`text-${c}-400 font-medium`}>
                {currentFolder.name}
              </span>
            </>
          )}
        </div>
      </div>

      {/* Content */}
      {loading ? (
        <div className="flex flex-col items-center justify-center h-48 gap-3">
          <div className="relative">
            <Loader2 className={`w-8 h-8 text-${c}-500 animate-spin`} />
            <Shield
              className={`absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-3.5 h-3.5 text-${c}-400`}
            />
          </div>
          <p className="text-slate-400 animate-pulse text-sm">
            Loading backups...
          </p>
        </div>
      ) : isEmpty ? (
        <div className="flex flex-col items-center justify-center h-48 text-center space-y-4">
          <div className="p-6 rounded-full bg-white/5 border border-white/10">
            <Database className="w-12 h-12 text-slate-600" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-semibold text-foreground">
              No backups found
            </h3>
            <p className="text-sm text-slate-500">
              {searchQuery
                ? "No items match your search."
                : `No ${type} files or folders have been backed up yet.`}
            </p>
          </div>
        </div>
      ) : (
        <div className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
          {filteredFolders.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Folders ({filteredFolders.length})
              </h3>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                    : "flex flex-col gap-3"
                }
              >
                {filteredFolders.map((folder) => (
                  <BackupFolderCard
                    key={folder.id}
                    folder={folder}
                    viewMode={viewMode}
                    onRefresh={() => fetchBackups(currentFolder?.id)}
                    onClick={handleFolderClick}
                  />
                ))}
              </div>
            </section>
          )}

          {filteredFiles.length > 0 && (
            <section className="space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                Files ({filteredFiles.length})
              </h3>
              <div
                className={
                  viewMode === "grid"
                    ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4"
                    : "flex flex-col gap-3"
                }
              >
                {filteredFiles.map((file) => (
                  <BackupFileCard
                    key={file.id}
                    file={file}
                    viewMode={viewMode}
                    onRefresh={() => fetchBackups(currentFolder?.id)}
                  />
                ))}
              </div>
            </section>
          )}
        </div>
      )}
    </div>
  );
};

export default BackupSection;
