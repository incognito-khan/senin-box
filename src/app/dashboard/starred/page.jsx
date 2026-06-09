"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useEffect } from "react";
import {
  Info,
  File,
  User,
  Calendar,
  ChevronDown,
  LayoutGrid,
  List,
  Folder,
  Loader2,
  Video,
  FileText,
  MoreHorizontal,
} from "lucide-react";
import FileCard from "@/components/ui/file-card";
import { Button } from "@/components/ui/button";
import { fileService } from "@/lib/fileService";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Table,
  TableHeader,
  TableRow,
  TableHead,
  TableBody,
  TableCell,
} from "@/components/ui/table";
import { ImagePlus as TbPhotoStar } from "lucide-react";

import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import FileSection from "@/components/ui/file-section";

export default function StarredPage() {
  const { viewMode } = useView();
  const [files, setFiles] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [filters, setFilters] = useState({
    type: "all", // all | documents | videos | images
    modified: "all", // all | today | 7days | 30days | year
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

  const applyModifiedFilter = (files) => {
    if (filters.modified === "all") return files;

    return files.filter((file) => {
      const date = file.created_at; // Use created_at for starred files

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

  const isVideoFile = (fileName) => {
    return VIDEO_EXTENSIONS.some((ext) =>
      fileName.toLowerCase().endsWith(`.${ext}`),
    );
  };

  const isImageFile = (fileName = "") =>
    IMAGE_EXTENSIONS.some((ext) => fileName.toLowerCase().endsWith(`.${ext}`));

  // Filter starred files based on type and modified filters
  const filteredFiles =
    filters.type === "all"
      ? applyModifiedFilter(files)
      : filters.type === "documents"
        ? applyModifiedFilter(
            files.filter(
              (file) => !isVideoFile(file.name) && !isImageFile(file.name),
            ),
          )
        : filters.type === "videos"
          ? applyModifiedFilter(files.filter((file) => isVideoFile(file.name)))
          : filters.type === "images"
            ? applyModifiedFilter(
                files.filter((file) => isImageFile(file.name)),
              )
            : applyModifiedFilter(files);

  useEffect(() => {
    loadStarredFiles();
  }, []);

  const loadStarredFiles = async () => {
    try {
      setIsLoading(true);
      const result = await fileService.getStarredFiles();
      console.log(result, "result from loadStarredFiles");
      if (result.success) {
        setFiles(result.files);
      } else {
        setError(result.message);
      }
    } catch (err) {
      setError("Failed to load starred files");
      console.error(err);
    } finally {
      setIsLoading(false);
    }
  };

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

  const groupedFiles = groupFilesByDate(filteredFiles);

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

  const handleUnstarred = (id) => {
    const filteredFiles = files.filter((f) => f.id !== id);
    setFiles(filteredFiles);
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
      <div className="flex justify-between items-center w-full">
        <h3 className="text-xl sm:text-2xl font-medium">Starred</h3>
        <div className="flex items-center gap-4">
          <ViewToggle />
          <Info size={18} className="cursor-pointer hidden sm:block" />
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-2 sm:gap-4 mt-3 sm:mt-4">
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
                setFilters((prev) => ({ ...prev, type: "documents" }))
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
              <p className="font-medium text-xs sm:text-sm">Modified</p>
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
      </div>
      {filteredFiles.length === 0 ? (
        <div className="w-full mt-20 sm:mt-40 flex flex-col items-center justify-center gap-1 px-4">
          <img
            src="https://ssl.gstatic.com/docs/doclist/images/empty_state_starred_files_v3.svg"
            alt="no files"
            className="w-40 sm:w-56"
          />
          <p className="font-semibold text-xl sm:text-2xl mt-2 text-center">
            No Starred files
          </p>
          <p className="text-sm sm:text-base text-gray-400 text-center">
            Add stars to things that you want to easily find later
          </p>
        </div>
      ) : (
        <div className="mt-4 sm:mt-6">
          <FileSection
            title="Last Month"
            items={groupedFiles.lastMonth}
            handleUnstarred={handleUnstarred}
            viewMode={viewMode}
          />
          <FileSection
            title="Earlier this year"
            items={groupedFiles.earlierThisYear}
            handleUnstarred={handleUnstarred}
            viewMode={viewMode}
          />
          <FileSection
            title="Older"
            items={groupedFiles.older}
            handleUnstarred={handleUnstarred}
            viewMode={viewMode}
          />
        </div>
      )}
    </div>
  );
}

