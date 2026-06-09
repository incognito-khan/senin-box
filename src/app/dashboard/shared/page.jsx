"use client";

import React, { useState, useEffect } from "react";
import { Input } from "@/components/ui/input";
import {
  Info,
  File,
  User,
  Calendar,
  ChevronDown,
  LayoutGrid,
  List,
  Folder,
  FileText,
  MoreHorizontal,
  Users,
  Loader2,
  Search,
  Video,
  Check,
  Star,
  Trash,
} from "lucide-react";
import FileCard from "@/components/ui/file-card";
import { Button } from "@/components/ui/button";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { fileService } from "@/lib/fileService";
import { folderService } from "@/lib/folderService";
import FolderCard from "@/components/ui/folder-card";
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

import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import FileSection from "@/components/ui/file-section";
import FolderSection from "@/components/ui/folder-section";

export default function SharedPage() {
  const [search, setSearch] = useState("");
  const { viewMode } = useView();
  const [files, setFiles] = useState([]);
  const [folders, setFolders] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);

  const [openSections, setOpenSections] = useState({
    folders: true,
    files: true,
    videos: true,
    image: true,
  });

  const [filters, setFilters] = useState({
    type: "all", // all | folders | documents | spreadsheets | images
    modified: "all", // all | today | 7days | 30days | year
    location: "any", // any | mybox | shared | starred | trashed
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
    if (filters.location === "any") return items;

    return items.filter((item) => {
      switch (filters.location) {
        case "mybox":
          return !item.shared && !item.trashed;

        case "shared":
          return item.shared === true;

        case "starred":
          return item.starred === true;

        case "trashed":
          return item.trashed === true;

        default:
          return true;
      }
    });
  };

  const isVideoFile = (fileName) => {
    return VIDEO_EXTENSIONS.some((ext) =>
      fileName.toLowerCase().endsWith(`.${ext}`),
    );
  };

  const isImageFile = (fileName = "") =>
    IMAGE_EXTENSIONS.some((ext) => fileName.toLowerCase().endsWith(`.${ext}`));

  // const searchedFiles = files.filter((file) =>
  //   file.name.toLowerCase().includes(search.toLowerCase())
  // );

  const searchedFiles = files.filter((item) => {
    if (!search) return true;

    const q = search.toLowerCase();

    const fileMatch = item.name?.toLowerCase().includes(q);

    const emailMatch = item.shared_by?.email?.toLowerCase().includes(q);

    return fileMatch || emailMatch;
  });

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
  const searchedFolders = folders.filter((item) => {
    if (!search) return true;

    const q = search.toLowerCase();

    const folderMatch = item.name?.toLowerCase().includes(q);

    const emailMatch = item.shared_by?.email?.toLowerCase().includes(q);

    return folderMatch || emailMatch;
  });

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

  useEffect(() => {
    loadSharedFiles();
    loadSharedFolders();
  }, []);

  const loadSharedFiles = async () => {
    try {
      setIsLoading(true);
      const result = await fileService.getFilesSharedWithMe();
      if (result.success) {
        setFiles(result.files);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError("Failed to load shared files");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  const loadSharedFolders = async () => {
    try {
      setIsLoading(true);
      const result = await folderService.getFoldersSharedWithMe();
      console.log(result, "result from shared folders");
      if (result.success) {
        setFolders(result.folders);
      }
    } catch (err) {
      setError("Failed to load shared folders");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    console.log(folders, "folders from shared with me page");
  }, [folders]);

  // Group files by date
  const groupFilesByDate = (files) => {
    const now = new Date();
    const lastMonth = new Date(now.getFullYear(), now.getMonth() - 1, 1);
    const startOfYear = new Date(now.getFullYear(), 0, 1);

    const groups = {
      lastMonth: [],
      earlierThisYear: [],
      older: [],
    };

    files.forEach((file) => {
      const sharedAt = new Date(file.share_info?.shared_at || file.created_at);
      if (sharedAt >= lastMonth) {
        groups.lastMonth.push(file);
      } else if (sharedAt >= startOfYear) {
        groups.earlierThisYear.push(file);
      } else {
        groups.older.push(file);
      }
    });

    return groups;
  };

  const groupedFiles = groupFilesByDate(files);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) {
      return date.toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      });
    } else if (diffDays < 7) {
      return date.toLocaleDateString([], { weekday: "short" });
    } else {
      return date.toLocaleDateString([], { month: "short", day: "numeric" });
    }
  };

  if (isLoading) {
    return (
      <div className="px-4 py-6 w-full flex items-center justify-center min-h-[400px]">
        <Loader2 className="w-8 h-8 animate-spin text-gray-400" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="px-4 py-6 w-full">
        <div className="text-center text-red-500">{error}</div>
      </div>
    );
  }

  return (
    <div className="px-3 sm:px-4 py-4 sm:py-6 w-full">
      <div className="flex flex-col items-center gap-3 sm:gap-4 my-3 sm:my-4">
        <div className="grid grid-cols-3 items-center w-full">
          <div />
          <h3 className="text-center text-lg sm:text-2xl font-medium uppercase">
            Shared with me
          </h3>
          <div className="flex justify-end gap-2">
            <ViewToggle />
            <Info size={18} className="cursor-pointer hidden sm:block" />
          </div>
        </div>

        <div className="relative w-full sm:w-[80%] md:w-[70%] lg:w-[60%]">
          <Search className="absolute left-3 top-3 sm:top-3.5" size={14} />
          <Input
            placeholder="Search Files & Folders"
            className="w-full pl-9 py-4 sm:py-5 text-sm"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
          />
        </div>
        <div className="flex flex-wrap items-center justify-center gap-2 sm:gap-4">
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center bg-secondary gap-2 sm:gap-3 px-3 sm:px-5 py-2 rounded-full cursor-pointer">
                <File size={14} />
                <p className="font-medium text-xs sm:text-sm">Type</p>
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
                <p className="font-medium text-xs sm:text-sm">Modified</p>
                <ChevronDown size={14} />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="border-0 shadow-lg bg-card w-48"
            >
              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer hover:bg-sidebar">
                Today
              </DropdownMenuItem>

              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer hover:bg-sidebar">
                Last 7 days
              </DropdownMenuItem>

              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer hover:bg-sidebar">
                Last 30 days
              </DropdownMenuItem>

              <DropdownMenuItem className="flex items-center gap-2 cursor-pointer hover:bg-sidebar">
                This year (2025)
              </DropdownMenuItem>
              <DropdownMenuSeparator />

              <p className="text-sm px-3 text-gray-400 cursor-pointer">
                Clear All
              </p>
            </DropdownMenuContent>
          </DropdownMenu>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <div className="flex items-center bg-secondary gap-2 sm:gap-3 px-3 sm:px-5 py-2 rounded-full cursor-pointer">
                <Folder size={14} />
                <p className="font-medium text-xs sm:text-sm">Location</p>
                <ChevronDown size={14} />
              </div>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="start"
              className="border-0 shadow-lg bg-card w-48"
            >
              <DropdownMenuItem
                onClick={() =>
                  setFilters((prev) => ({ ...prev, location: "any" }))
                }
                className="flex items-center gap-2 cursor-pointer"
              >
                <Check size={15} /> Anywhere in Box
              </DropdownMenuItem>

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
        </div>
      </div>
      <FolderSection
        items={filteredFolders}
        viewMode={viewMode}
        isSharedView={true}
      />

      <FileSection
        title="Images"
        items={filteredImages}
        type="file"
        viewMode={viewMode}
        isSharedView={true}
      />

      <FileSection
        title="Files"
        items={filteredFiles}
        type="file"
        viewMode={viewMode}
        isSharedView={true}
      />

      <FileSection
        title="Videos"
        items={filteredVideos}
        type="file"
        viewMode={viewMode}
        isSharedView={true}
      />
    </div>
  );
}

