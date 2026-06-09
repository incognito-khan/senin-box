"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter, usePathname, useSearchParams } from "next/navigation";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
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
import { Button } from "../ui/button";
import {
  Home,
  HardDrive,
  Users,
  Clock,
  Star,
  AlertCircle,
  Trash,
  Plus,
  ChevronDown,
  ChevronRight,
  Upload,
  Folder,
  ChevronLeft,
  Menu,
  Building2,
  MessageCircle,
  Shield,
  Settings,
  User,
  Briefcase,
  Lock,
  Palette,
  BookUser,
} from "lucide-react";
import { fileService } from "@/lib/fileService";
import { organizationService } from "@/lib/organizationService";
import { familyService } from "@/lib/familyService";

import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import {
  addFile,
  addFolder as addFolderAction,
  fetchFolders,
} from "@/store/slices/filesSlice";
import {
  startUpload,
  updateProgress,
  startScanning,
  setMalwareDetected,
  setUploadError,
  finishUpload,
} from "@/store/slices/uploadProgressSlice";
import { fetchUserProfile } from "@/store/slices/authSlice";
import { setContext, toggleContextPanel } from "@/store/slices/uiSlice";
import { nanoid } from "@reduxjs/toolkit";
import {
  setUploadController,
  removeUploadController,
} from "@/lib/uploadControllers";
import FolderNameDialog from "../ui/folder-name-dialog";
import OrganizationSwitcher from "./organization-switcher";
import DuplicateNameDialog from "../ui/duplicate-name-dialog";
import { formatBytes as formatBytesWithPrefix } from "@/lib/utils";

export default function Sidebar({ isOpen, toggleSidebar }) {
  const pathname = usePathname();
  const searchParams = useSearchParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const fileInputRef = useRef(null);

  // Redux state
  const user = useAppSelector((state) => state.auth.user);
  const storage = useAppSelector((state) => state.auth.storage);
  const storageLimit = useAppSelector((state) => state.auth.storageLimit);
  const folders = useAppSelector((state) => state.files.folders);
  const conversations = useAppSelector((state) => state.chat.conversations);

  const activeContext = useAppSelector((state) => state.ui.activeContext);
  const isContextPanelOpen = useAppSelector(
    (state) => state.ui.isContextPanelOpen,
  );

  const totalUnreadCount = conversations.reduce(
    (sum, conv) => sum + (conv.unread_count || 0),
    0,
  );

  // Local component state
  const [newDropdownOpen, setNewDropdownOpen] = useState(false);
  const [isUploading, setIsUploading] = useState(false);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [selectedFiles, setSelectedFiles] = useState([]);
  const [uploadDialogOpen, setUploadDialogOpen] = useState(false);
  const [largeFileDialogOpen, setLargeFileDialogOpen] = useState(false);
  const [largeFileInfo, setLargeFileInfo] = useState(null);
  const [pendingUpload, setPendingUpload] = useState(null);
  const [duplicateQueue, setDuplicateQueue] = useState([]);
  const [duplicateFileDialogOpen, setDuplicateFileDialogOpen] = useState(false);
  const [isMyBoxExpanded, setIsMyBoxExpanded] = useState(false);
  const [noMembershipModal, setNoMembershipModal] = useState({
    show: false,
    type: "",
  });

  const isOrgUser =
    user?.user_type === "org_admin" || user?.user_type === "org_member";
  const isFamilyMember = !!user?.has_family;

  useEffect(() => {
    // Only fetch profile on mount to get initial storage/limit
    // The storage is updated via events or explicit actions elsewhere
    dispatch(fetchUserProfile());
  }, [dispatch]);

  // Sync activeContext with current URL on mount/navigation
  useEffect(() => {
    if (pathname.startsWith("/dashboard/organization")) {
      dispatch(setContext("organization"));
    } else if (pathname.startsWith("/dashboard/family")) {
      dispatch(setContext("family"));
    } else if (
      pathname.startsWith("/dashboard/settings") ||
      pathname.startsWith("/dashboard/profile") ||
      pathname.startsWith("/dashboard/pricing")
    ) {
      dispatch(setContext("settings"));
    } else if (pathname.startsWith("/dashboard")) {
      dispatch(setContext("home"));
    }
  }, [pathname, dispatch]);

  useEffect(() => {
    const handlePersonalUpload = (e) => {
      if (e.detail?.context === "personal" && e.detail?.files?.length) {
        Array.from(e.detail.files).forEach((file) => {
          startBackgroundUpload(file, e.detail.folderId || null);
        });
      }
    };
    window.addEventListener("personalUpload", handlePersonalUpload);
    return () =>
      window.removeEventListener("personalUpload", handlePersonalUpload);
  }, []);

  useEffect(() => {
    if (duplicateQueue.length > 0 && !duplicateFileDialogOpen) {
      // Small timeout allows the dialog closing animation to finish
      // and guarantees a clean re-open for the next file in the queue
      const timer = setTimeout(() => setDuplicateFileDialogOpen(true), 300);
      return () => clearTimeout(timer);
    }
  }, [duplicateQueue, duplicateFileDialogOpen]);

  // Context Menu Items Configuration
  const contextMenus = {
    home: [
      { title: "Dashboard", icon: Home, path: "/dashboard" },
      { title: "Recent Files", icon: Clock, path: "/dashboard/recent" },
      { title: "Favorites", icon: Star, path: "/dashboard/starred" },
      { title: "Trash", icon: Trash, path: "/dashboard/trash" },
      { title: "Complaints", icon: AlertCircle, path: "/dashboard/complaints" },
      {
        title: "My Box",
        icon: HardDrive,
        path: "/dashboard/my-box",
        children: folders.map((f) => ({
          title: f.name,
          path: `/dashboard/folder/${f.id}`,
        })),
      },
      { title: "Shared with me", icon: Users, path: "/dashboard/shared" },
      { title: "Contacts", icon: BookUser, path: "/dashboard/contacts" },
      { title: "Senin Chat", icon: MessageCircle, path: "/dashboard/chat" },
      { title: "Backups", icon: Shield, path: "/dashboard/backups" },
    ],
    organization: [
      {
        title: "Files & Folders",
        icon: Building2,
        path: "/dashboard/organization?tab=files",
      },
      {
        title: "Team Members",
        icon: Users,
        path: "/dashboard/organization?tab=team",
      },
      {
        title: "Groups",
        icon: Briefcase,
        path: "/dashboard/organization?tab=groups",
      },
      {
        title: "Settings",
        icon: Settings,
        path: "/dashboard/organization?tab=settings",
      },
      {
        title: "Backup",
        icon: Shield,
        path: "/dashboard/organization?tab=backup",
      },
    ],
    family: [
      {
        title: "Family Files",
        icon: Home,
        path: "/dashboard/family?tab=files",
      },
      { title: "Members", icon: Users, path: "/dashboard/family?tab=members" },
      {
        title: "Settings",
        icon: Settings,
        path: "/dashboard/family?tab=settings",
      },
      { title: "Backup", icon: Shield, path: "/dashboard/family?tab=backup" },
    ],
    settings: [
      { title: "Profile", icon: User, path: "/dashboard/profile" },
      {
        title: "Storage",
        icon: HardDrive,
        path: "/dashboard/settings?tab=storage",
      },
      { title: "Backup", icon: Shield, path: "/dashboard/settings?tab=backup" },
      {
        title: "Personalization",
        icon: Palette,
        path: "/dashboard/settings?tab=personalization",
      },
      {
        title: "Preferences",
        icon: Settings,
        path: "/dashboard/settings?tab=preferences",
      },
      {
        title: "Security",
        icon: Lock,
        path: "/dashboard/settings?tab=security",
      },
      { title: "Billing", icon: Briefcase, path: "/dashboard/pricing" },
    ],
  };

  const handleContextClick = (context) => {
    if (context === "organization" && !isOrgUser) {
      setNoMembershipModal({ show: true, type: "Organization" });
      return;
    }
    if (context === "family" && !isFamilyMember) {
      setNoMembershipModal({ show: true, type: "Family" });
      return;
    }
    dispatch(setContext(context));
    // Always open panel when switching context
    if (!isContextPanelOpen) {
      dispatch(toggleContextPanel());
    }
    // Navigate to the first link in the context menu
    const firstItem = contextMenus[context]?.[0];
    if (firstItem?.path) {
      router.push(firstItem.path);
    }
  };

  const isActive = (path) => {
    if (!path) return false;
    const [itemPath, itemQuery] = path.split("?");
    const currentQuery = searchParams?.toString();
    // For paths with query, match both path and tab
    if (itemQuery) {
      const tabParam = new URLSearchParams(itemQuery).get("tab");
      const currentTab = searchParams?.get("tab");
      return pathname === itemPath && currentTab === tabParam;
    }
    return pathname === itemPath;
  };

  // --- Upload Logic ---
  const handleFileUpload = async () => {
    let folderId = null;
    if (pathname.includes("/dashboard/folder/")) {
      folderId = pathname.split("/").pop();
    }
    const filesToUpload =
      fileInputRef.current?.files?.length > 0
        ? Array.from(fileInputRef.current.files)
        : selectedFiles;
    if (!filesToUpload || filesToUpload.length === 0) return;
    setUploadDialogOpen(false);
    setIsUploading(false);
    setSelectedFiles([]);
    if (fileInputRef.current) fileInputRef.current.value = "";

    // For org/family, delegate to the page's own upload pipeline via custom event
    // (avoids CORS issues from using the personal presigned URL endpoint)
    if (activeContext === "organization" || activeContext === "family") {
      window.dispatchEvent(
        new CustomEvent("sidebarUpload", {
          detail: { files: filesToUpload, context: activeContext },
        }),
      );
      return;
    }

    // Personal: use the existing direct upload pipeline
    filesToUpload.forEach((file) => startBackgroundUpload(file, folderId));
  };

  const startBackgroundUpload = async (file, folderId) => {
    const uploadId = nanoid();
    const abortController = new AbortController();
    let storageType =
      activeContext === "organization"
        ? "organization"
        : activeContext === "family"
          ? "family"
          : "personal";
    setUploadController(uploadId, abortController);
    dispatch(
      startUpload({ id: uploadId, fileName: file.name, fileSize: file.size }),
    );
    try {
      const result = await fileService.uploadFileDirect(
        file,
        folderId,
        (progress) =>
          progress >= 100
            ? dispatch(startScanning({ id: uploadId }))
            : dispatch(
                updateProgress({ id: uploadId, progress, status: "uploading" }),
              ),
        abortController.signal,
        async (fileInfo) =>
          new Promise((resolve) => {
            setLargeFileInfo(fileInfo);
            setLargeFileDialogOpen(true);
            setPendingUpload({ resolve, uploadId });
          }),
        async (fileName) =>
          new Promise((resolve) => {
            setDuplicateQueue((prev) => [...prev, { fileName, resolve }]);
          }),
        null,
        storageType,
      );
      if (result.success) {
        dispatch(finishUpload({ id: uploadId }));
        dispatch(fetchUserProfile());
        const fileObj = result.file || result.data || result;
        if (fileObj && storageType === "personal") {
          dispatch(addFile(fileObj));
        }
        window.dispatchEvent(
          new CustomEvent("fileUploaded", {
            detail: { storageType, file: fileObj },
          }),
        );
      }
    } catch (err) {
      dispatch(
        setUploadError({
          id: uploadId,
          message: err.message || "Upload failed",
        }),
      );
    } finally {
      removeUploadController(uploadId);
    }
  };

  const handleCreateFolder = async (name) => {
    const finalName = name || folderName;
    if (!finalName?.trim()) return;
    setIsCreatingFolder(true);
    try {
      let result;
      // Detect current folder ID from URL
      let parentFolderId = null;
      if (pathname.includes("/folder/")) {
        parentFolderId = pathname.split("/").pop();
      }

      if (activeContext === "organization") {
        result = await organizationService.createFolder(
          finalName.trim(),
          parentFolderId,
        );
      } else if (activeContext === "family") {
        result = await familyService.createFolder(
          finalName.trim(),
          parentFolderId,
        );
      } else {
        result = await fileService.createFolder({
          name: finalName.trim(),
          parent_folder: parentFolderId,
        });
      }
      if (result && result.success !== false) {
        if (activeContext === "home") {
          dispatch(addFolderAction(result.folder || result));
        }
        dispatch(
          showToast({
            message: "Folder created successfully",
            type: "success",
          }),
        );
        setNewDropdownOpen(false);
        setIsCreateFolderOpen(false);
        setFolderName("");
        // Notify any listening components (e.g. org/family file lists)
        window.dispatchEvent(
          new CustomEvent("folderCreated", {
            detail: { context: activeContext, folder: result.folder || result },
          }),
        );
      }
    } catch (error) {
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

  const handleLargeFileContinue = () => {
    if (pendingUpload?.resolve) {
      pendingUpload.resolve(true);
    }
    setPendingUpload(null);
    setLargeFileDialogOpen(false);
    setLargeFileInfo(null);
  };

  const handleLargeFileCancel = () => {
    if (pendingUpload?.resolve) {
      pendingUpload.resolve(false);
    }
    setPendingUpload(null);
    setLargeFileDialogOpen(false);
    setLargeFileInfo(null);
  };

  return (
    <>
      {/* Mobile Backdrop Overlay */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/40 backdrop-blur-sm z-30 lg:hidden"
          onClick={toggleSidebar}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-40 transition-all duration-300 flex ${isOpen ? "translate-x-0" : "-translate-x-full lg:translate-x-0 shadow-none"}`}
      >
        {/* Primary Sidebar (Icon Rail - Hidden on Mobile) */}
        <div className="hidden lg:flex w-16 h-full bg-teal-800 flex-col items-center py-6 gap-6 z-50 shadow-xl border-r border-teal-700/50">
          <div className="relative group">
            <button
              onClick={() => dispatch(toggleContextPanel())}
              className="mb-4 p-2 text-white hover:bg-white/10 rounded-lg transition-colors cursor-pointer"
            >
              <Menu size={24} />
            </button>
            <div className="absolute left-full ml-2 px-3 py-1 bg-black/80 backdrop-blur-md text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 translate-x-2 group-hover:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-white/10">
              Toggle Panel
            </div>
          </div>

          <div className="relative group">
            <button
              onClick={() => handleContextClick("home")}
              className={`p-3 rounded-xl transition-colors cursor-pointer ${activeContext === "home" ? "bg-white/20 text-white" : "text-teal-100 hover:bg-white/10"}`}
            >
              <Home size={24} />
            </button>
            <div className="absolute left-full ml-2 px-3 py-1 bg-black/80 backdrop-blur-md text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 translate-x-2 group-hover:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-white/10">
              Home
            </div>
          </div>
          <div className="relative group">
            <button
              onClick={() => handleContextClick("organization")}
              className={`p-3 rounded-xl transition-colors cursor-pointer ${activeContext === "organization" ? "bg-white/20 text-white" : "text-teal-100 hover:bg-white/10"}`}
            >
              <Building2 size={24} />
            </button>
            <div className="absolute left-full ml-2 px-3 py-1 bg-black/80 backdrop-blur-md text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 translate-x-2 group-hover:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-white/10">
              Organization
            </div>
          </div>
          <div className="relative group">
            <button
              onClick={() => handleContextClick("family")}
              className={`p-3 rounded-xl transition-colors cursor-pointer ${activeContext === "family" ? "bg-white/20 text-white" : "text-teal-100 hover:bg-white/10"}`}
            >
              <Users size={24} />
            </button>
            <div className="absolute left-full ml-2 px-3 py-1 bg-black/80 backdrop-blur-md text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 translate-x-2 group-hover:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-white/10">
              Family
            </div>
          </div>
          <div className="mt-auto flex flex-col items-center gap-6">
            <div className="relative group">
              <button
                onClick={() => handleContextClick("settings")}
                className={`p-3 rounded-xl transition-colors cursor-pointer ${activeContext === "settings" ? "bg-white/20 text-white" : "text-teal-100 hover:bg-white/10"}`}
              >
                <Settings size={24} />
              </button>
              <div className="absolute left-full ml-2 px-3 py-1 bg-black/80 backdrop-blur-md text-white text-xs font-bold rounded-lg opacity-0 group-hover:opacity-100 pointer-events-none transition-all duration-300 translate-x-2 group-hover:translate-x-0 whitespace-nowrap z-[100] shadow-xl border border-white/10">
                Settings
              </div>
            </div>
          </div>
        </div>

        {/* Secondary Sidebar (Context Panel - Unified on Mobile) */}
        <div
          className={`h-full bg-background transition-all duration-300 border-r border-border relative overflow-hidden shadow-sm ${isOpen ? "w-72" : "w-0"} ${isContextPanelOpen ? "lg:w-64" : "lg:w-0"}`}
        >
          <div className="w-72 lg:w-64 p-6 flex flex-col h-full">
            {/* Header Area */}
            <div className="flex items-center justify-between mb-8">
              <div className="flex flex-col">
                <h2 className="text-xl font-bold text-foreground capitalize leading-tight">
                  {activeContext}
                </h2>
                <p className="text-[10px] text-teal-600 dark:text-teal-400 font-medium tracking-wider uppercase">
                  Senin Box
                </p>
              </div>

              <div className="flex gap-1">
                {/* Desktop Toggle */}
                <button
                  onClick={() => dispatch(toggleContextPanel())}
                  className="hidden lg:block p-1 hover:bg-secondary rounded-md transition-colors"
                >
                  <ChevronLeft
                    size={20}
                    className={`transition-transform duration-300 ${!isContextPanelOpen ? "rotate-180" : ""}`}
                  />
                </button>
                {/* Mobile Close Button */}
                <button
                  onClick={toggleSidebar}
                  className="lg:hidden p-1.5 hover:bg-secondary rounded-full transition-colors text-gray-500 dark:text-gray-400"
                >
                  <ChevronLeft size={24} />
                </button>
              </div>
            </div>

            {/* Mobile Context Switcher (Only visible on mobile) */}
            <div className="lg:hidden mb-6">
              <label className="text-[10px] font-bold text-gray-400 dark:text-gray-500 uppercase tracking-widest mb-2 block">
                Switch Context
              </label>
              <div className="grid grid-cols-4 gap-2">
                <button
                  onClick={() => handleContextClick("home")}
                  className={`p-3 rounded-xl flex justify-center ${activeContext === "home" ? "bg-teal-600 text-white shadow-md" : "bg-gray-50 dark:bg-gray-800/50 text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
                >
                  <Home size={20} />
                </button>
                <button
                  onClick={() => handleContextClick("organization")}
                  className={`p-3 rounded-xl flex justify-center ${activeContext === "organization" ? "bg-teal-600 text-white shadow-md" : "bg-gray-50 dark:bg-gray-800/50 text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
                >
                  <Building2 size={20} />
                </button>
                <button
                  onClick={() => handleContextClick("family")}
                  className={`p-3 rounded-xl flex justify-center ${activeContext === "family" ? "bg-teal-600 text-white shadow-md" : "bg-gray-50 dark:bg-gray-800/50 text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
                >
                  <Users size={20} />
                </button>
                <button
                  onClick={() => handleContextClick("settings")}
                  className={`p-3 rounded-xl flex justify-center ${activeContext === "settings" ? "bg-teal-600 text-white shadow-md" : "bg-gray-50 dark:bg-gray-800/50 text-gray-400 dark:text-gray-500 hover:bg-gray-100 dark:hover:bg-gray-800"}`}
                >
                  <Settings size={20} />
                </button>
              </div>
            </div>

            {/* Context Actions */}
            <DropdownMenu
              open={newDropdownOpen}
              onOpenChange={setNewDropdownOpen}
            >
              <DropdownMenuTrigger asChild>
                <Button
                  variant="default"
                  className="mb-6 w-full py-6 font-semibold rounded-xl bg-teal-600 hover:bg-teal-700 text-white shadow-lg transition-all flex items-center justify-center gap-2"
                >
                  <Plus size={20} />
                  <span>New</span>
                </Button>
              </DropdownMenuTrigger>
              <DropdownMenuContent
                align="start"
                className="w-56 p-2 rounded-xl bg-card border border-border"
              >
                <DropdownMenuItem
                  className="flex gap-3 p-3 rounded-lg cursor-pointer hover:bg-card/50"
                  onClick={() => setUploadDialogOpen(true)}
                >
                  <Upload size={18} /> <span>File Upload</span>
                </DropdownMenuItem>
                <DropdownMenuItem
                  className="flex gap-3 p-3 rounded-lg cursor-pointer hover:bg-card/50"
                  onClick={() => setIsCreateFolderOpen(true)}
                >
                  <Folder size={18} /> <span>New Folder</span>
                </DropdownMenuItem>
              </DropdownMenuContent>
            </DropdownMenu>

            {/* Navigation List */}
            <nav className="flex-1 space-y-1 overflow-y-auto scrollbar-hide -mx-2 px-2">
              {contextMenus[activeContext]?.map((item) => {
                const hasChildren = item.children && item.children.length > 0;
                const isMyBox = item.title === "My Box";
                const isExpanded = isMyBox
                  ? isMyBoxExpanded
                  : isActive(item.path);

                return (
                  <div key={item.title}>
                    <div
                      onClick={() => {
                        if (isMyBox) {
                          setIsMyBoxExpanded(!isMyBoxExpanded);
                          // Optional: also navigate to my-box if not already there
                          if (!isActive(item.path)) router.push(item.path);
                        } else if (item.path) {
                          router.push(item.path);
                          if (window.innerWidth < 1024) toggleSidebar();
                        }
                      }}
                      className={`flex items-center gap-3 px-4 py-3 rounded-xl cursor-pointer transition-all ${isActive(item.path) ? "bg-teal-600 text-white font-semibold shadow-md shadow-teal-600/20" : "text-foreground hover:bg-teal-600/10"}`}
                    >
                      <item.icon
                        size={18}
                        className={
                          isActive(item.path)
                            ? "text-white"
                            : "text-teal-600 dark:text-teal-400"
                        }
                      />
                      <span className="text-sm flex-1">{item.title}</span>

                      {isMyBox && (
                        <ChevronDown
                          size={16}
                          className={`transition-transform duration-300 ${isMyBoxExpanded ? "rotate-180" : ""} ${isActive(item.path) ? "text-white" : "text-gray-400 dark:text-gray-500"}`}
                        />
                      )}

                      {item.title === "Senin Chat" && totalUnreadCount > 0 && (
                        <span className="bg-teal-600 text-white text-[10px] font-bold rounded-full px-1.5 py-0.5 min-w-[18px] flex items-center justify-center shadow-sm border border-white/20">
                          {totalUnreadCount}
                        </span>
                      )}
                    </div>

                    {(isMyBox
                      ? isMyBoxExpanded
                      : item.children && isActive(item.path)) && (
                      <div className="ml-9 mt-1 space-y-1 border-l-2 border-teal-100 pl-3 mb-3 animate-in fade-in slide-in-from-top-1 duration-300">
                        {item.children?.map((child) => (
                          <div
                            key={child.title}
                            onClick={() => {
                              router.push(child.path);
                              if (window.innerWidth < 1024) toggleSidebar();
                            }}
                            className={`px-4 py-2.5 text-[13px] rounded-lg cursor-pointer transition-all flex items-center gap-2 ${isActive(child.path) ? "text-teal-600 font-bold bg-teal-50 dark:bg-teal-900/30 dark:text-teal-400" : "text-gray-500 dark:text-gray-400 hover:text-teal-600 dark:hover:text-teal-400 hover:bg-teal-50/50 dark:hover:bg-teal-900/10"}`}
                          >
                            <Folder
                              size={14}
                              className={
                                isActive(child.path)
                                  ? "text-teal-600 dark:text-teal-400"
                                  : "text-gray-400 dark:text-gray-500"
                              }
                            />
                            <span className="truncate">{child.title}</span>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
            </nav>

            {/* Storage Info (Simplified for Footer) */}
            <div className="mt-auto pt-6 border-t border-gray-100">
              <div className="flex justify-between items-center mb-2 text-[10px] text-gray-500 dark:text-gray-400 font-bold uppercase tracking-wider">
                <span>Storage</span>
                <span>
                  {storageLimit > 0
                    ? Math.round((storage / storageLimit) * 100)
                    : 0}
                  % Used
                </span>
              </div>
              <div className="w-full h-1.5 bg-gray-100 dark:bg-gray-800 rounded-full overflow-hidden">
                <div
                  className={`h-full transition-all duration-1000 ${storageLimit > 0 && storage / storageLimit > 0.9 ? "bg-red-500" : "bg-teal-500"}`}
                  style={{
                    width: `${storageLimit > 0 ? Math.min(100, (storage / storageLimit) * 100) : 0}%`,
                  }}
                ></div>
              </div>
              <p className="mt-2 text-[10px] text-gray-400 dark:text-gray-500 font-medium">
                {formatBytesWithPrefix(storage)} of{" "}
                {formatBytesWithPrefix(storageLimit || 0)} used
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* --- Modals & Dialogs (mostly unchanged) --- */}
      <Dialog open={uploadDialogOpen} onOpenChange={setUploadDialogOpen}>
        <DialogContent className="sm:max-w-md bg-white p-8 rounded-3xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-black">
              Upload File
            </DialogTitle>
          </DialogHeader>
          <div className="mt-4 flex flex-col gap-4">
            <div
              className="border-2 border-dashed border-gray-200 rounded-2xl p-10 flex flex-col items-center justify-center gap-3 hover:border-teal-400 transition-colors cursor-pointer"
              onDragOver={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
              onDrop={(e) => {
                e.preventDefault();
                e.stopPropagation();
                if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
                  setSelectedFiles((prev) => [
                    ...prev,
                    ...Array.from(e.dataTransfer.files),
                  ]);
                }
              }}
              onClick={() => fileInputRef.current?.click()}
            >
              <Upload className="text-gray-400" size={40} />
              <Button
                variant="outline"
                className="rounded-full px-8 pointer-events-none"
              >
                Select Files
              </Button>
              <p className="text-xs text-gray-400">
                {selectedFiles.length > 0
                  ? `${selectedFiles.length} files selected`
                  : "Drag and drop files here"}
              </p>
            </div>
          </div>
          <DialogFooter className="mt-6 flex gap-3">
            <Button
              className="text-black"
              variant="ghost"
              onClick={() => setUploadDialogOpen(false)}
            >
              Cancel
            </Button>
            <Button
              onClick={handleFileUpload}
              disabled={selectedFiles.length === 0 || isUploading}
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-full px-10"
            >
              Upload
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <FolderNameDialog
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
        folderName={folderName}
        setFolderName={setFolderName}
        handleCreateFolder={handleCreateFolder}
        isCreatingFolder={isCreatingFolder}
      />

      <DuplicateNameDialog
        isOpen={duplicateFileDialogOpen}
        onClose={() => {
          setDuplicateFileDialogOpen(false);
          if (duplicateQueue.length > 0) {
            duplicateQueue[0].resolve(null);
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        onConfirm={(newName) => {
          setDuplicateFileDialogOpen(false);
          if (duplicateQueue.length > 0) {
            duplicateQueue[0].resolve(newName);
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        currentName={
          duplicateQueue.length > 0 ? duplicateQueue[0].fileName : ""
        }
      />

      <AlertDialog
        open={noMembershipModal.show}
        onOpenChange={(s) =>
          setNoMembershipModal((prev) => ({ ...prev, show: s }))
        }
      >
        <AlertDialogContent className="rounded-3xl p-8">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-bold">
              Access Denied
            </AlertDialogTitle>
            <AlertDialogDescription className="text-lg">
              You are not part of any {noMembershipModal.type} yet. Join or
              create one to start collaborating.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-8 flex gap-4">
            <AlertDialogCancel className="rounded-full px-8">
              Close
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={() => router.push("/dashboard/settings")}
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-full px-10"
            >
              Create from Settings
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      <AlertDialog
        open={largeFileDialogOpen}
        onOpenChange={setLargeFileDialogOpen}
      >
        <AlertDialogContent className="rounded-3xl p-8">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-bold">
              Large File Upload
            </AlertDialogTitle>
            <AlertDialogDescription className="text-lg">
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

      <DuplicateNameDialog
        isOpen={duplicateFileDialogOpen}
        onClose={() => {
          setDuplicateFileDialogOpen(false);
          if (duplicateQueue.length > 0) {
            const currentItem = duplicateQueue[0];
            if (currentItem.resolve) currentItem.resolve(null);
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        onConfirm={(newName) => {
          setDuplicateFileDialogOpen(false);
          if (duplicateQueue.length > 0) {
            const currentItem = duplicateQueue[0];
            if (currentItem.resolve) currentItem.resolve(newName);
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        currentName={duplicateQueue.length > 0 ? duplicateQueue[0].fileName : ""}
      />
      <input
        type="file"
        ref={fileInputRef}
        className="hidden"
        multiple
        onChange={(e) => {
          if (e.target.files && e.target.files.length > 0) {
            setSelectedFiles(Array.from(e.target.files));
          }
        }}
      />
    </>
  );
}
