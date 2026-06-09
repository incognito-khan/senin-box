"use client";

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
  Clock,
  Video,
  Check,
  Users,
  Star,
  Trash,
} from "lucide-react";
import FileCard from "@/components/ui/file-card";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchRecentFiles } from "@/store/slices/filesSlice";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { ImagePlus as TbPhotoStar } from "lucide-react";

import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";

export default function RecentPage() {
  const dispatch = useAppDispatch();
  const { recentFiles, recentLoading } = useAppSelector((state) => state.files);
  const { viewMode } = useView();
  const [filters, setFilters] = useState({
    type: "all", // all | documents | videos | images
    location: "any", // any | mybox | shared | starred | trashed
  });

  const VIDEO_EXTENSIONS = ["mp4", "mkv", "avi", "mov", "webm", "flv"];
  const IMAGE_EXTENSIONS = ["png", "jpg", "jpeg", "webp", "gif", "svg"];

  const isVideoFile = (fileName) => {
    return VIDEO_EXTENSIONS.some((ext) =>
      fileName.toLowerCase().endsWith(`.${ext}`),
    );
  };

  const isImageFile = (fileName = "") =>
    IMAGE_EXTENSIONS.some((ext) => fileName.toLowerCase().endsWith(`.${ext}`));

  const applyLocationFilter = (files) => {
    if (filters.location === "any") return files;

    return files.filter((file) => {
      switch (filters.location) {
        case "mybox":
          return !file.shared && !file.trashed;

        case "shared":
          return file.shared === true;

        case "starred":
          return file.starred === true;

        case "trashed":
          return file.trashed === true;

        default:
          return true;
      }
    });
  };

  // Filter recent files based on type and location
  const filteredRecentFiles =
    filters.type === "all"
      ? applyLocationFilter(recentFiles)
      : filters.type === "documents"
        ? applyLocationFilter(
            recentFiles.filter(
              (file) => !isVideoFile(file.name) && !isImageFile(file.name),
            ),
          )
        : filters.type === "videos"
          ? applyLocationFilter(
              recentFiles.filter((file) => isVideoFile(file.name)),
            )
          : filters.type === "images"
            ? applyLocationFilter(
                recentFiles.filter((file) => isImageFile(file.name)),
              )
            : applyLocationFilter(recentFiles);

  useEffect(() => {
    dispatch(fetchRecentFiles());
  }, [dispatch]);

  // Group files by date
  const groupFilesByDate = (files) => {
    const groups = {
      today: [],
      yesterday: [],
      thisWeek: [],
      thisMonth: [],
      older: [],
    };

    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const weekAgo = new Date(today);
    weekAgo.setDate(weekAgo.getDate() - 7);
    const monthAgo = new Date(today);
    monthAgo.setDate(monthAgo.getDate() - 30);

    files.forEach((file) => {
      const fileDate = new Date(file.created_at);
      const fileDateOnly = new Date(
        fileDate.getFullYear(),
        fileDate.getMonth(),
        fileDate.getDate(),
      );

      if (fileDateOnly.getTime() === today.getTime()) {
        groups.today.push(file);
      } else if (fileDateOnly.getTime() === yesterday.getTime()) {
        groups.yesterday.push(file);
      } else if (fileDateOnly >= weekAgo) {
        groups.thisWeek.push(file);
      } else if (fileDateOnly >= monthAgo) {
        groups.thisMonth.push(file);
      } else {
        groups.older.push(file);
      }
    });

    return groups;
  };

  const groupedFiles = groupFilesByDate(filteredRecentFiles);

  const handleFileDeleted = (fileId) => {
    // File moved to trash - refresh the list
    dispatch(fetchRecentFiles());
  };

  return (
    <div className="px-3 sm:px-4 py-4 sm:py-6 w-full">
      <div className="flex justify-between items-center w-full">
        <h3 className="text-xl sm:text-2xl font-medium">Recent</h3>
        <div className="flex items-center gap-4">
          <ViewToggle />
          {/* <Info size={18} className='cursor-pointer' /> */}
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

      {recentLoading ? (
        <div className="w-full mt-20 sm:mt-40 flex flex-col items-center justify-center gap-2">
          <Loader2
            size={32}
            className="animate-spin text-gray-400 sm:w-10 sm:h-10"
          />
          <p className="text-gray-400 text-sm sm:text-base">
            Loading recent files...
          </p>
        </div>
      ) : recentFiles.length === 0 ? (
        <div className="w-full mt-20 sm:mt-40 flex flex-col items-center justify-center gap-1 px-4">
          <Clock size={60} className="text-gray-300 sm:w-20 sm:h-20" />
          <p className="font-semibold text-xl sm:text-2xl mt-2 text-center">
            No recent files
          </p>
          <p className="text-sm sm:text-base text-gray-400 text-center">
            Files you upload will appear here
          </p>
        </div>
      ) : (
        <div className="mt-4 sm:mt-6">
          {groupedFiles.today.length > 0 && (
            <Section
              title="Today"
              files={groupedFiles.today}
              viewMode={viewMode}
              onDelete={handleFileDeleted}
            />
          )}
          {groupedFiles.yesterday.length > 0 && (
            <Section
              title="Yesterday"
              files={groupedFiles.yesterday}
              viewMode={viewMode}
              onDelete={handleFileDeleted}
            />
          )}
          {groupedFiles.thisWeek.length > 0 && (
            <Section
              title="Earlier this week"
              files={groupedFiles.thisWeek}
              viewMode={viewMode}
              onDelete={handleFileDeleted}
            />
          )}
          {groupedFiles.thisMonth.length > 0 && (
            <Section
              title="Earlier this month"
              files={groupedFiles.thisMonth}
              viewMode={viewMode}
              onDelete={handleFileDeleted}
            />
          )}
          {groupedFiles.older.length > 0 && (
            <Section
              title="Older"
              files={groupedFiles.older}
              viewMode={viewMode}
              onDelete={handleFileDeleted}
            />
          )}
        </div>
      )}
    </div>
  );
}

function Section({ title, files, viewMode, onDelete }) {
  return (
    <section className="mt-5 sm:mt-7 space-y-3 w-full">
      <h4 className="text-sm font-semibold text-gray-600 dark:text-gray-400">
        {title}
      </h4>
      <div
        className={
          viewMode === "grid"
            ? "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4"
            : "flex flex-col gap-2"
        }
      >
        {files.map((file) => (
          <FileCard
            key={file.id}
            file={file}
            onDelete={onDelete}
            allFiles={files}
            viewMode={viewMode}
          />
        ))}
      </div>
    </section>
  );
}

