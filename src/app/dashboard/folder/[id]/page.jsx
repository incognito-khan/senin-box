"use client";

import React, { useState, useEffect, useRef } from "react";
import { useParams, useRouter } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Search,
  File,
  User,
  Calendar,
  ChevronDown,
  ChevronRight,
  Folder,
  Loader2,
  ArrowLeft,
  Plus,
  Video,
  MoreHorizontal,
  Upload,
  Lock,
} from "lucide-react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ImagePlus as TbPhotoStar } from "lucide-react";
import DropzoneOverlay from "@/components/ui/dropzone-overlay";
import FolderCard from "@/components/ui/folder-card";
import FileCard from "@/components/ui/file-card";
import FileSection from "@/components/ui/file-section";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  addFolder,
  updateFolder as updateFolderAction,
  fetchAllData,
} from "@/store/slices/filesSlice";
import { fileService } from "@/lib/fileService";
import FolderNameDialog from "@/components/ui/folder-name-dialog";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { showToast } from "@/store/slices/toastSlice";
import { AccessLockModal } from "@/components/ui/lock-modals";
import { getItemPassword } from "@/lib/utils";

const typeLabels = {
  all: "Type",
  folders: "Folders",
  files: "Documents",
  videos: "Videos",
  images: "Images",
};

const modifiedLabels = {
  all: "Modified",
  today: "Today",
  "7days": "Last 7 days",
  "30days": "Last 30 days",
  year: "This year",
};

function FolderContent() {
  const { id } = useParams();
  const router = useRouter();
  const [search, setSearch] = useState("");
  const { viewMode } = useView();
  const dispatch = useAppDispatch();
  const { folders, files, loading } = useAppSelector((state) => state.files);
  const [folderFiles, setFolderFiles] = useState([]);
  const [folderFolders, setFolderFolders] = useState([]);
  const [folderLoading, setFolderLoading] = useState(true);
  const [folderPagination, setFolderPagination] = useState({
    files: null,
    folders: null,
  });
  const [currentFolder, setCurrentFolder] = useState(null);
  const [isCreateFolderOpen, setIsCreateFolderOpen] = useState(false);
  const fileInputRef = useRef(null);
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [folderName, setFolderName] = useState("");
  const [isDragOverBack, setIsDragOverBack] = useState(false);
  const [filters, setFilters] = useState({
    type: "all",
    modified: "all",
  });
  const [isAccessLockOpen, setIsAccessLockOpen] = useState(false);
  const [lockError, setLockError] = useState(false);
  const handleFileDelete = (fileId) => {
    setFolderFiles((prevFiles) =>
      prevFiles.filter((file) => file.id !== fileId),
    );
    // Update the folder's file count in global state
    dispatch(
      updateFolderAction({
        folderId: parseInt(id),
        updatedFolder: {
          file_count: currentFolder ? currentFolder.file_count - 1 : 0,
        },
      }),
    );
  };

  const handleFolderDelete = (folderId) => {
    setFolderFolders((prevFolders) =>
      prevFolders.filter((f) => f.id !== folderId),
    );
  };

  // useEffect(() => {
  //   const loadFolderContent = async () => {
  //     setFolderLoading(true);
  //     setLockError(false);
  //     try {
  //       const password = getItemPassword("personal_folder", id);
  //       // We still fetch to ensure we have the latest redirected data if needed,
  //       // but the reactive effects above will also handle updates from other parts of the app.
  //       const [filesResult, foldersResult] = await Promise.all([
  //         fileService.getFiles(id, null, password),
  //         fileService.getFolders(false, id, password),
  //       ]);
  //       if (filesResult.success) {
  //         setFolderFiles(filesResult.files || []);
  //       }
  //       if (foldersResult.success) {
  //         setFolderFolders(foldersResult.folders || []);
  //       }
  //     } catch (error) {
  //       console.error("Error loading folder content:", error);
  //       if (error.error === "locked") {
  //         setLockError(true);
  //         setIsAccessLockOpen(true);
  //       }
  //     } finally {
  //       setFolderLoading(false);
  //     }
  //   };

  //   loadFolderContent();
  // }, [id]);

  const loadFolderContent = async () => {
    setFolderLoading(true);
    setLockError(false);
    try {
      const password = getItemPassword("personal_folder", id);
      // Fetch limited data for the initial folder view to reduce server load
      const [filesResult, foldersResult] = await Promise.all([
        fileService.getFiles(id, null, password, 12, 1),
        fileService.getFolders(false, id, password, 12, 1, true),
      ]);

      if (filesResult.success) {
        setFolderFiles(filesResult.files || []);
        setFolderPagination((prev) => ({
          ...prev,
          files: filesResult.pagination,
        }));
      }

      if (foldersResult.success) {
        setFolderFolders(foldersResult.folders || []);
        setFolderPagination((prev) => ({
          ...prev,
          folders: foldersResult.pagination,
        }));
      }
    } catch (error) {
      console.error("Error loading folder content:", error);
      if (error.error === "locked") {
        setLockError(true);
        setIsAccessLockOpen(true);
      }
    } finally {
      setFolderLoading(false);
    }
  };

  // Then use it in useEffect
  useEffect(() => {
    loadFolderContent();
  }, [id]);

  // Listen for background uploads/folder creation from Sidebar
  useEffect(() => {
    const handleFileUploaded = (e) => {
      const { storageType, file } = e.detail;
      const fileFolderId = file?.folder_id || file?.folder || file?.parent_folder_id;
      
      // Strict storage type check and robust ID comparison
      if (storageType === "personal" && file && String(fileFolderId) === String(id)) {
        setFolderFiles((prev) => [file, ...prev]);
      }
    };

    const handleFolderCreated = (e) => {
      const { context, folder } = e.detail;
      const folderParentId = folder?.parent_folder_id || folder?.parent_folder || folder?.parent_id;
      if ((context === "home" || context === "personal") && folder && String(folderParentId) === String(id)) {
        setFolderFolders((prev) => [folder, ...prev]);
      }
    };

    window.addEventListener("fileUploaded", handleFileUploaded);
    window.addEventListener("folderCreated", handleFolderCreated);
    return () => {
      window.removeEventListener("fileUploaded", handleFileUploaded);
      window.removeEventListener("folderCreated", handleFolderCreated);
    };
  }, [id]);

  useEffect(() => {
    const folder = folders.find((f) => f.id.toString() === id);
    setCurrentFolder(folder);
  }, [folders, id]);

  // Handle folder creation
  const handleCreateFolder = async (name) => {
    const finalName = name || folderName;
    if (!finalName || finalName.trim() === "") return;

    setIsCreatingFolder(true);
    try {
      const result = await fileService.createFolder({
        name: finalName.trim(),
        parent_folder_id: parseInt(id),
      });
      if (result.success) {
        setFolderFolders((prev) => [result.folder, ...prev]);
        setIsCreateFolderOpen(false);
        setFolderName("");
      } else {
        alert("Folder creation failed: " + result.message);
      }
    } catch (error) {
      console.error("Folder creation error:", error);
      alert("Folder creation failed. Please try again.");
    } finally {
      setIsCreatingFolder(false);
    }
  };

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
      const date = item.created_at;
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

  const VIDEO_EXTENSIONS = ["mp4", "mkv", "avi", "mov", "webm", "flv"];
  const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "svg"];

  const isVideoFile = (fileName) => {
    return VIDEO_EXTENSIONS.some((ext) =>
      fileName.toLowerCase().endsWith(`.${ext}`),
    );
  };

  const isImageFile = (fileName = "") =>
    IMAGE_EXTENSIONS.some((ext) => fileName.toLowerCase().endsWith(`.${ext}`));

  const searchedFiles = folderFiles.filter((file) =>
    file.name.toLowerCase().includes(search.toLowerCase()),
  );

  const searchedFolders = folderFolders.filter((folder) =>
    folder.name.toLowerCase().includes(search.toLowerCase()),
  );

  const timeFilteredFiles = applyModifiedFilter(searchedFiles);
  const timeFilteredFolders = applyModifiedFilter(searchedFolders);

  const filteredFolders =
    filters.type === "all" || filters.type === "folders"
      ? timeFilteredFolders
      : [];

  const filteredImages =
    filters.type === "all" || filters.type === "images"
      ? timeFilteredFiles.filter((file) => isImageFile(file.name))
      : [];

  const filteredVideos =
    filters.type === "all" || filters.type === "videos"
      ? timeFilteredFiles.filter((file) => isVideoFile(file.name))
      : [];

  const filteredDocs =
    filters.type === "all" || filters.type === "files"
      ? timeFilteredFiles.filter(
          (file) => !isVideoFile(file.name) && !isImageFile(file.name),
        )
      : [];

  if (loading || folderLoading) {
    return (
      <div className="px-4 py-6 w-full flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="animate-spin" size={20} />
          <span>Loading folder contents...</span>
        </div>
      </div>
    );
  }

  if (lockError) {
    return (
      <div className="px-4 py-6 w-full flex flex-col items-center justify-center min-h-[60vh]">
        <div className="bg-card p-8 rounded-2xl shadow-xl border flex flex-col items-center gap-4 max-w-md w-full">
          <div className="w-16 h-16 bg-primary/10 rounded-full flex items-center justify-center text-primary">
            <Lock size={32} />
          </div>
          <h2 className="text-xl font-bold">Folder is Locked</h2>
          <p className="text-gray-500 text-center">
            This folder is password protected. You need to provide the correct
            password to view its contents.
          </p>
          <Button
            onClick={() => setIsAccessLockOpen(true)}
            className="w-full mt-4"
          >
            Unlock Folder
          </Button>
          <Button
            variant="ghost"
            onClick={() => router.back()}
            className="w-full"
          >
            Go Back
          </Button>
        </div>
        <AccessLockModal
          isOpen={isAccessLockOpen}
          onClose={() => setIsAccessLockOpen(false)}
          itemType="personal_folder"
          itemId={id}
          itemName={currentFolder?.name || "Folder"}
          onSuccess={() => {
            setLockError(false);
            loadFolderContent();
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`px-3 sm:px-4 py-4 sm:py-6 w-full min-h-[80vh] transition-colors rounded-xl`}
    >
      <DropzoneOverlay
        context="Personal Folder"
        onDrop={(files) => {
          window.dispatchEvent(
            new CustomEvent("personalUpload", {
              detail: { files, context: "personal", folderId: id },
            }),
          );
        }}
      />
      <div className="flex items-center justify-between gap-2 sm:gap-4 mb-4 sm:mb-6">
        <div className="flex items-center gap-2 sm:gap-4">
          <div
            className={`cursor-pointer p-1.5 sm:p-2 rounded shrink-0 transition-all duration-200 ${
              isDragOverBack
                ? "bg-primary/20 ring-2 ring-primary scale-110"
                : "hover:bg-secondary"
            }`}
            onClick={() => router.back()}
            onDragOver={(e) => {
              e.preventDefault();
              setIsDragOverBack(true);
            }}
            onDragLeave={() => setIsDragOverBack(false)}
            onDrop={async (e) => {
              e.preventDefault();
              setIsDragOverBack(false);

              const fileId = e.dataTransfer.getData("text/plain");
              const folderContext = e.dataTransfer.getData("folder_context");

              const targetParentId = currentFolder?.parent_folder_id || null;

              try {
                if (fileId) {
                  const idInt = parseInt(fileId);
                  await fileService.updateFile(idInt, {
                    folder: targetParentId,
                  });
                  setFolderFiles((prev) => prev.filter((f) => f.id !== idInt));
                  dispatch(
                    showToast({
                      message: "File moved to parent folder",
                      type: "success",
                    }),
                  );
                } else if (folderContext) {
                  const { id: draggedFolderId } = JSON.parse(folderContext);
                  await fileService.updateFolder(draggedFolderId, {
                    parent_folder_id: targetParentId,
                  });
                  setFolderFolders((prev) =>
                    prev.filter((f) => f.id !== draggedFolderId),
                  );
                  dispatch(
                    showToast({
                      message: "Folder moved to parent folder",
                      type: "success",
                    }),
                  );
                }

                dispatch(fetchAllData());
              } catch (error) {
                console.error("Error moving item back:", error);
                dispatch(
                  showToast({ message: "Failed to move item", type: "error" }),
                );
              }
            }}
          >
            <ArrowLeft size={20} />
          </div>

          <div className="flex items-center gap-1 sm:gap-2 text-xs sm:text-sm font-poppins">
            <span
              className="hover:underline cursor-pointer text-gray-500 shrink-0"
              onClick={() => router.push("/dashboard")}
            >
              My Box
            </span>
            {(() => {
              const crumbs = [];
              let folderId = id;

              if (folders && folders.length > 0) {
                while (folderId) {
                  const folder = folders.find(
                    (f) => f.id.toString() === folderId.toString(),
                  );
                  if (folder) {
                    crumbs.unshift(folder);
                    const parentId =
                      folder.parent_folder_id ||
                      (folder.parent_folder &&
                      typeof folder.parent_folder === "object"
                        ? folder.parent_folder.id
                        : folder.parent_folder) ||
                      folder.parent_id;

                    folderId = parentId;
                  } else {
                    break;
                  }
                }
              }

              if (crumbs.length === 0) return null;

              if (crumbs.length <= 3) {
                return crumbs.map((crumb, index) => (
                  <React.Fragment key={crumb.id}>
                    <ChevronRight
                      size={16}
                      className="text-gray-400 shrink-0"
                    />
                    <span
                      className={`${index === crumbs.length - 1 ? "font-bold text-foreground" : "hover:underline cursor-pointer text-gray-500"}`}
                      onClick={() => {
                        if (index !== crumbs.length - 1) {
                          router.push(`/dashboard/folder/${crumb.id}`);
                        }
                      }}
                      title={crumb.name}
                    >
                      {crumb.name}
                    </span>
                  </React.Fragment>
                ));
              }

              const hiddenCrumbs = crumbs.slice(0, crumbs.length - 2);
              const visibleCrumbs = crumbs.slice(crumbs.length - 2);

              return (
                <>
                  <ChevronRight size={16} className="text-gray-400 shrink-0" />
                  <DropdownMenu>
                    <DropdownMenuTrigger className="flex items-center text-muted-foreground hover:text-foreground bg-secondary/40 hover:bg-secondary rounded px-1.5 py-0.5 cursor-pointer outline-none transition-colors">
                      <MoreHorizontal size={16} />
                    </DropdownMenuTrigger>
                    <DropdownMenuContent
                      align="start"
                      className="w-48 bg-card border shadow-md"
                    >
                      {hiddenCrumbs.map((crumb) => (
                        <DropdownMenuItem
                          key={crumb.id}
                          onClick={() =>
                            router.push(`/dashboard/folder/${crumb.id}`)
                          }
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
                      <ChevronRight
                        size={16}
                        className="text-gray-400 shrink-0"
                      />
                      <span
                        className={`${idx === visibleCrumbs.length - 1 ? "font-bold text-foreground" : "hover:underline cursor-pointer text-gray-500"}`}
                        onClick={() => {
                          if (idx !== visibleCrumbs.length - 1) {
                            router.push(`/dashboard/folder/${crumb.id}`);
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
        <ViewToggle />
      </div>

      <div className="flex flex-col items-center gap-3 sm:gap-4">
        <div className="relative w-full sm:w-[80%] md:w-[70%] lg:w-[60%]">
          <Search className="absolute left-3 top-3 sm:top-3.5" size={14} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search in this folder"
            className="w-full pl-9 py-4 sm:py-5 text-sm"
          />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center bg-secondary gap-2 sm:gap-3 px-3 sm:px-5 py-2 rounded-full cursor-pointer">
                <File size={14} />
                <p className="font-medium text-xs sm:text-sm">
                  {typeLabels[filters.type] || "Type"}
                </p>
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
                onClick={() =>
                  setFilters((prev) => ({ ...prev, type: "files" }))
                }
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
                <p className="font-medium text-xs sm:text-sm">
                  {modifiedLabels[filters.modified] || "Modified"}
                </p>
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
                This year
              </DropdownMenuItem>
              <DropdownMenuSeparator />

              <p
                className="text-sm px-3 py-1.5 text-gray-400 cursor-pointer hover:bg-sidebar rounded-sm"
                onClick={() =>
                  setFilters((prev) => ({ ...prev, modified: "all" }))
                }
              >
                Clear All
              </p>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
        <div className="flex items-center gap-2">
          {currentFolder?.is_shared !== true && (
            <>
              <input
                type="file"
                multiple
                ref={fileInputRef}
                className="hidden"
                onChange={(e) => {
                  const files = e.target.files;
                  if (files && files.length > 0) {
                    window.dispatchEvent(
                      new CustomEvent("personalUpload", {
                        detail: { files, context: "personal", folderId: id },
                      }),
                    );
                  }
                }}
              />
              <Button
                onClick={() => fileInputRef.current?.click()}
                variant="outline"
                className="px-4 sm:px-6 py-2 sm:py-3 font-medium rounded-lg border-primary text-primary hover:bg-primary/5 flex items-center gap-2 transition-all"
              >
                <Upload size={18} />
                <span className="hidden sm:inline text-sm text-primary">
                  Upload
                </span>
              </Button>
              <Button
                onClick={() => setIsCreateFolderOpen(true)}
                disabled={isCreatingFolder}
                className="px-4 sm:px-6 py-2 sm:py-3 font-medium rounded-lg bg-primary hover:bg-primary/90 text-white shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-2"
              >
                <Plus size={18} />
                <span className="hidden sm:inline text-sm">
                  {isCreatingFolder ? "Creating..." : "New Folder"}
                </span>
                <span className="sm:hidden text-sm">New</span>
              </Button>
            </>
          )}
        </div>
      </div>

      <div className="mt-6 sm:mt-10 space-y-6 sm:space-y-8">
        {filteredFolders.length > 0 && (
          <FolderSection
            title="Subfolders"
            items={filteredFolders}
            viewMode={viewMode}
            hasMoreServer={folderPagination.folders?.has_next}
            viewAllPath={`/dashboard/folder/${id}/folders`}
            onDelete={handleFolderDelete}
            onItemMoved={(id, type) => {
              if (type === "file")
                setFolderFiles((prev) => prev.filter((f) => f.id !== id));
              if (type === "folder")
                setFolderFolders((prev) => prev.filter((f) => f.id !== id));
            }}
            onUpdate={(updatedFolder) => {
              setFolderFolders((prev) =>
                prev.map((f) =>
                  f.id === updatedFolder.id ? updatedFolder : f,
                ),
              );
            }}
          />
        )}

        {filteredImages.length > 0 && (
          <FileSection
            title="Images"
            items={filteredImages}
            onDelete={handleFileDelete}
            viewMode={viewMode}
            allFiles={folderFiles}
            hasMoreServer={folderPagination.files?.has_next}
            viewAllPath={`/dashboard/folder/${id}/files?type=images`}
          />
        )}

        {filteredDocs.length > 0 && (
          <FileSection
            title="Files"
            items={filteredDocs}
            onDelete={handleFileDelete}
            viewMode={viewMode}
            allFiles={folderFiles}
            hasMoreServer={folderPagination.files?.has_next}
            viewAllPath={`/dashboard/folder/${id}/files?type=files`}
          />
        )}

        {filteredVideos.length > 0 && (
          <FileSection
            title="Videos"
            items={filteredVideos}
            onDelete={handleFileDelete}
            viewMode={viewMode}
            allFiles={folderFiles}
            hasMoreServer={folderPagination.files?.has_next}
            viewAllPath={`/dashboard/folder/${id}/files?type=videos`}
          />
        )}

        {filteredFolders.length === 0 &&
          filteredImages.length === 0 &&
          filteredDocs.length === 0 &&
          filteredVideos.length === 0 && (
            <div className="text-center py-8 sm:py-12 px-4">
              <Folder
                size={40}
                className="mx-auto text-gray-400 mb-3 sm:mb-4 sm:w-12 sm:h-12"
              />
              <h3 className="text-base sm:text-lg font-medium text-gray-600 mb-2">
                This folder is empty
              </h3>
              <p className="text-sm sm:text-base text-gray-500">
                Upload files or create subfolders to get started!
              </p>
            </div>
          )}
      </div>

      <FolderNameDialog
        isOpen={isCreateFolderOpen}
        onClose={() => setIsCreateFolderOpen(false)}
        folderName={folderName}
        setFolderName={setFolderName}
        handleCreateFolder={handleCreateFolder}
        isCreatingFolder={isCreatingFolder}
      />
    </div>
  );
}

export default function FolderPage() {
  return (
    <ProtectedRoute>
      <FolderContent />
    </ProtectedRoute>
  );
}
