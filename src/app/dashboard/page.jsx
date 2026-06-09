"use client";

import React, { useState } from "react";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import {
  Search,
  File,
  User,
  Calendar,
  ChevronDown,
  ChevronRight,
  Folder,
  Loader2,
  Users,
  Star,
  Trash,
  Check,
  Video,
} from "lucide-react";
import FolderCard from "@/components/ui/folder-card";
import FileCard from "@/components/ui/file-card";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import {
  fetchAllData,
  fetchTrashedFiles,
  fetchTrashedFolders,
} from "@/store/slices/filesSlice";
import { fetchUserProfile } from "@/store/slices/authSlice";
import FileSection from "@/components/ui/file-section";
import FolderSection from "@/components/ui/folder-section";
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
import { ImagePlus as TbPhotoStar } from "lucide-react";
import DropzoneOverlay from "@/components/ui/dropzone-overlay";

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

const locationLabels = {
  mybox: "My Box",
  shared: "Shared with me",
  starred: "Starred",
  trashed: "Trash",
};

function DashboardContent() {
  const [search, setSearch] = useState("");
  const { viewMode } = useView();
  const { folders, files, trashedFiles, trashedFolders, loading, pagination } =
    useAppSelector((state) => state.files);
  const dispatch = useAppDispatch();

  // Redundant fetches removed: handled by ReduxInitializer and guards.
  // Trashed files/folders will be fetched on-demand when user opens Trash section if needed,
  // but for now, we'll keep the dashboard clean.
  React.useEffect(() => {
    // Only fetch trashed data if we really need it for the initial view (e.g. for counts)
    // but the global fetchAllData handles main files/folders.
    dispatch(fetchTrashedFiles());
    dispatch(fetchTrashedFolders());
  }, [dispatch]);

  const [openSections, setOpenSections] = useState({
    folders: true,
    files: true,
    videos: true,
    image: true,
  });
  const [filters, setFilters] = useState({
    type: "all", // all | folders | documents | spreadsheets | images
    modified: "all", // all | today | 7days | 30days | year
    location: "mybox", // mybox | shared | starred | trashed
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
      const date = item.created_at; // ✅ FIXED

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

  const applyLocationFilter = (items) => {
    const locationFiltered = (() => {
      if (filters.location === "any") return items;

      return items.filter((item) => {
        switch (filters.location) {
          case "mybox":
            return !item.is_shared && !item.is_trashed;

          case "shared":
            return item.is_shared === true;

          case "starred":
            return item.is_starred === true;

          case "trashed":
            return true;

          default:
            return true;
        }
      });
    })();

    // Apply root-only filter unless we are searching or in the trashed location
    if (search === "" && filters.location !== "trashed") {
      return locationFiltered.filter((item) => {
        // Strict root check: an item is at root if it has NO parent indicators
        // Checks all known possible fields for parent context across different entities (Files, Folders, Organization, etc.)
        return (
          !item.folder &&
          !item.parent_folder_id &&
          !item.parent_folder &&
          !item.parent_id &&
          !item.parent &&
          !item.folder_id
        );
      });
    }

    return locationFiltered;
  };

  const isVideoFile = (fileName) => {
    return VIDEO_EXTENSIONS.some((ext) =>
      fileName.toLowerCase().endsWith(`.${ext}`),
    );
  };

  const isImageFile = (fileName = "") =>
    IMAGE_EXTENSIONS.some((ext) => fileName.toLowerCase().endsWith(`.${ext}`));

  const baseFiles = filters.location === "trashed" ? trashedFiles : files;
  const searchedFiles = baseFiles.filter(
    (file) =>
      file.name.toLowerCase().includes(search.toLowerCase()) &&
      (search !== "" || !file.folder),
  );

  const filteredFiles =
    filters.type === "all" || filters.type === "files"
      ? applyLocationFilter(
          applyModifiedFilter(
            searchedFiles.filter(
              (file) => !isVideoFile(file.name) && !isImageFile(file.name),
            ),
          ),
        )
      : [];

  const filteredVideos =
    filters.type === "all" || filters.type === "videos"
      ? applyLocationFilter(
          applyModifiedFilter(
            searchedFiles.filter((file) => isVideoFile(file.name)),
          ),
        )
      : [];

  const filteredImages =
    filters.type === "all" || filters.type === "images"
      ? applyLocationFilter(
          applyModifiedFilter(
            searchedFiles.filter((file) => isImageFile(file.name)),
          ),
        )
      : [];

  // Filter folders based on search
  const baseFolders = filters.location === "trashed" ? trashedFolders : folders;
  const searchedFolders = baseFolders.filter(
    (folder) =>
      folder.name.toLowerCase().includes(search.toLowerCase()) &&
      (search !== "" || (!folder.parent_folder_id && !folder.parent_folder)),
  );

  const filteredFolders =
    filters.type === "all" || filters.type === "folders"
      ? applyLocationFilter(applyModifiedFilter(searchedFolders))
      : [];

  const toggleSection = (key) => {
    setOpenSections((prev) => ({
      ...prev,
      [key]: !prev[key],
    }));
  };

  if (loading) {
    return (
      <div className="px-4 py-6 w-full flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="animate-spin" size={20} />
          <span>Loading your files...</span>
        </div>
      </div>
    );
  }

  return (
    <div className={`px-3 sm:px-4 py-4 sm:py-6 w-full min-h-[80vh] transition-colors rounded-xl`}>
      <DropzoneOverlay 
        context="Personal"
        onDrop={(files) => {
          window.dispatchEvent(
            new CustomEvent("personalUpload", {
              detail: { files, context: "personal" },
            })
          );
        }}
      />
      <div className="flex flex-col items-center gap-3 sm:gap-4">
        <h2 className="text-center text-xl sm:text-2xl font-poppins flex items-center gap-1">
          Welcome to Senin Box{" "}
          <span className="relative w-8 h-8 sm:w-10 sm:h-10 inline-block mx-1 sm:mx-2">
            <Image src="/logo.png" alt="logo" fill className="object-contain" />
          </span>
        </h2>
        <div className="relative w-full sm:w-[80%] md:w-[70%] lg:w-[60%]">
          <Search className="absolute left-3 top-3 sm:top-3.5" size={14} />
          <Input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search in Drive"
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

          {/* <div className="flex items-center bg-secondary gap-3 px-5 py-2 rounded-full">
            <User size={14} />
            <p className="font-medium text-sm">People</p>
            <ChevronDown size={14} />
          </div> */}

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

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center bg-secondary gap-2 sm:gap-3 px-3 sm:px-5 py-2 rounded-full cursor-pointer">
                <Folder size={14} />
                <p className="font-medium text-xs sm:text-sm">
                  {locationLabels[filters.location] || "Location"}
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
                  setFilters((prev) => ({ ...prev, location: "mybox" }))
                }
                className="flex items-center gap-2 cursor-pointer"
              >
                <Folder size={15} /> My Box
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() =>
                  setFilters((prev) => ({ ...prev, location: "shared" }))
                }
                className="flex items-center gap-2 cursor-pointer"
              >
                <Users size={15} /> Shared with me
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() =>
                  setFilters((prev) => ({ ...prev, location: "starred" }))
                }
                className="flex items-center gap-2 cursor-pointer"
              >
                <Star size={15} /> Starred
              </DropdownMenuItem>

              <DropdownMenuItem
                onClick={() =>
                  setFilters((prev) => ({ ...prev, location: "trashed" }))
                }
                className="flex items-center gap-2 cursor-pointer"
              >
                <Trash size={15} /> Trashed
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
          <ViewToggle />
        </div>
      </div>

      <div className="mt-6 sm:mt-10 space-y-6 sm:space-y-8">
        <FolderSection 
          items={filteredFolders} 
          viewMode={viewMode} 
          hasMoreServer={pagination.folders?.has_next}
        />

        <FileSection
          title="Images"
          items={filteredImages}
          type="file"
          viewMode={viewMode}
          hasMoreServer={pagination.files?.has_next}
        />

        <FileSection
          title="Files"
          items={filteredFiles}
          type="file"
          viewMode={viewMode}
          hasMoreServer={pagination.files?.has_next}
        />

        <FileSection
          title="Videos"
          items={filteredVideos}
          type="file"
          viewMode={viewMode}
          hasMoreServer={pagination.files?.has_next}
        />

        {filteredFolders.length === 0 &&
          filteredFiles.length === 0 &&
          files.length === 0 &&
          folders.length === 0 && (
            <div className="text-center py-12">
              <Folder size={48} className="mx-auto text-gray-400 mb-4" />
              <h3 className="text-lg font-medium text-gray-600 mb-2">
                No files or folders yet
              </h3>
              <p className="text-gray-500">
                Upload your first file or create a folder to get started!
              </p>
            </div>
          )}
      </div>
    </div>
  );
}

export default function DashboardPage() {
  return (
    <ProtectedRoute>
      <DashboardContent />
    </ProtectedRoute>
  );
}

