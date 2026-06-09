"use client";

import React, { useState, useEffect } from "react";
import {
  Shield,
  Search,
  ArrowLeft,
  RefreshCcw,
  Trash2,
  Database,
  LayoutGrid,
  List,
  ChevronRight,
  Loader2,
  HardDrive,
} from "lucide-react";
import { useDispatch } from "react-redux";
import { showToast } from "@/store/slices/toastSlice";
import { backupService } from "@/lib/backupService";
import BackupFileCard from "@/components/ui/backup-file-card";
import BackupFolderCard from "@/components/ui/backup-folder-card";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { ConfirmationDialog } from "@/components/ui/confirmation-dialog";

const BackupsPage = () => {
  const { viewMode } = useView();
  const [backups, setBackups] = useState({ files: [], folders: [] });
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentFolder, setCurrentFolder] = useState(null);
  const [navigationStack, setNavigationStack] = useState([]);
  const [showClearConfirm, setShowClearConfirm] = useState(false);
  const [clearing, setClearing] = useState(false);
  const dispatch = useDispatch();

  const fetchBackups = async (folderId = null) => {
    try {
      setLoading(true);
      let data;
      if (folderId) {
        data = await backupService.getFolderDetail(folderId);
      } else {
        data = await backupService.listBackups("personal");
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
  }, []);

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

  const handleClearAll = async () => {
    try {
      setClearing(true);
      const data = await backupService.removeAllBackups();
      if (data.success) {
        dispatch(
          showToast({
            message: data.message || "All backups cleared",
            type: "success",
          }),
        );
        fetchBackups();
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to clear backups",
          type: "error",
        }),
      );
    } finally {
      setClearing(false);
      setShowClearConfirm(false);
    }
  };

  const filteredFolders = backups.folders.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const filteredFiles = backups.files.filter((f) =>
    f.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const isEmpty = filteredFolders.length === 0 && filteredFiles.length === 0;

  return (
    <div className="flex flex-col h-full bg-background text-foreground">
      {/* Header Container */}
      <div className="p-6 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="p-3 rounded-2xl bg-blue-500/10 border border-blue-500/20 text-blue-400">
              <Shield className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-2xl font-bold text-foreground">
                Secure Backups
              </h1>
              <p className="text-sm text-slate-400">
                Safe storage for your most important files
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {!isEmpty && !currentFolder && (
              <button
                onClick={() => setShowClearConfirm(true)}
                className="flex items-center gap-2 px-4 py-2.5 bg-red-500/10 hover:bg-red-500/20 text-red-500 border border-red-500/20 rounded-xl text-sm font-medium transition-all group"
              >
                <Trash2 className="w-4 h-4 group-hover:scale-110 transition-transform" />
                <span>Clear All Backups</span>
              </button>
            )}
            <div className="relative group">
              <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-500 group-focus-within:text-blue-400 transition-colors" />
              <input
                type="text"
                placeholder="Search in backups..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 pr-4 py-2.5 bg-white/5 border border-white/10 rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-blue-500/50 focus:border-blue-500/50 transition-all w-full md:w-64"
              />
            </div>
            <ViewToggle />
          </div>
        </div>

        {/* Breadcrumbs / Navigation */}
        <div className="flex items-center gap-2 text-sm">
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
                <span className="text-blue-400 font-medium">
                  {currentFolder.name}
                </span>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Content Area */}
      <div className="flex-1 overflow-y-auto px-6 pb-12 custom-scrollbar">
        {loading ? (
          <div className="flex flex-col items-center justify-center h-[50vh] gap-4">
            <div className="relative">
              <Loader2 className="w-10 h-10 text-blue-500 animate-spin" />
              <Shield className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-4 h-4 text-blue-400" />
            </div>
            <p className="text-slate-400 animate-pulse text-sm font-medium tracking-wide">
              Accessing encrypted backups...
            </p>
          </div>
        ) : isEmpty ? (
          <div className="flex flex-col items-center justify-center h-[50vh] text-center space-y-6">
            <div className="relative">
              <div className="absolute inset-0 bg-blue-500/20 blur-3xl rounded-full" />
              <div className="relative p-8 rounded-full bg-white/5 border border-white/10">
                <Database className="w-16 h-16 text-slate-600" />
              </div>
            </div>
            <div className="max-w-xs space-y-2">
              <h3 className="text-lg font-semibold text-foreground">
                No backups found
              </h3>
              <p className="text-sm text-slate-500">
                {searchQuery
                  ? "We couldn't find any items matching your search."
                  : "Your backup vault is currently empty. Start backing up important items from your dashboard."}
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-500">
            {/* Folders Section */}
            {filteredFolders.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Folders ({filteredFolders.length})
                  </h2>
                </div>
                <div
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4"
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

            {/* Files Section */}
            {filteredFiles.length > 0 && (
              <section className="space-y-4">
                <div className="flex items-center justify-between">
                  <h2 className="text-xs font-bold uppercase tracking-widest text-slate-500">
                    Files ({filteredFiles.length})
                  </h2>
                </div>
                <div
                  className={
                    viewMode === "grid"
                      ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5 gap-4"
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

      {/* Footer / Stats Bar */}
      {/* <div className="h-10 border-t border-white/5 bg-black/40 backdrop-blur-md px-6 flex items-center justify-between">
        <div className="flex items-center gap-4 text-[10px] text-slate-500 font-medium">
          <div className="flex items-center gap-1.5">
            <HardDrive className="w-3 h-3" />
            <span>ENCRYPTED VAULT</span>
          </div>
          <div className="flex items-center gap-1.5">
            <div className="w-1 h-1 rounded-full bg-green-500 animate-pulse" />
            <span>SYNCED</span>
          </div>
        </div>
        <p className="text-[10px] text-slate-600">
          Softex Cloud Bucket Protected
        </p>
      </div> */}

      <ConfirmationDialog
        isOpen={showClearConfirm}
        onClose={() => !clearing && setShowClearConfirm(false)}
        onConfirm={handleClearAll}
        title="Clear All Backups?"
        message="This will permanently delete all your files and folders from the backup section. This action cannot be undone."
        confirmText={clearing ? "Clearing..." : "Clear Everything"}
        cancelText="Cancel"
        isLoading={clearing}
      />
    </div>
  );
};

export default BackupsPage;
