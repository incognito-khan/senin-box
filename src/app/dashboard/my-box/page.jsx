"use client";
/* eslint-disable @next/next/no-img-element */

import React, { useState, useEffect } from "react";
import Image from "next/image";
import { Input } from "@/components/ui/input";
import {
  Search,
  File,
  User,
  Calendar,
  ChevronDown,
  LayoutGrid,
  List,
  Folder,
  Loader2,
} from "lucide-react";
import FolderCard from "@/components/ui/folder-card";
import FileCard from "@/components/ui/file-card";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { fetchAllData } from "@/store/slices/filesSlice";

import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import FileSection from "@/components/ui/file-section";
import FolderSection from "@/components/ui/folder-section";

export default function MyDrivePage() {
  const dispatch = useAppDispatch();
  const [search, setSearch] = useState("");
  const { viewMode } = useView();
  const { folders, files, loading } = useAppSelector((state) => state.files);

  // Filter to only show root level items (no parent folder)
  const rootFolders = folders.filter((f) => !f.parent_folder);
  const rootFiles = files.filter((f) => !f.folder && !f.is_trashed);

  // Filter based on search
  const filteredFolders = rootFolders.filter((folder) =>
    folder.name.toLowerCase().includes(search.toLowerCase()),
  );

  const filteredFiles = rootFiles.filter((file) =>
    file.name.toLowerCase().includes(search.toLowerCase()),
  );

  const hasContent = filteredFolders.length > 0 || filteredFiles.length > 0;
  const isEmpty = rootFolders.length === 0 && rootFiles.length === 0;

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
    <div className="px-3 sm:px-4 py-4 sm:py-6 w-full">
      <div className="flex flex-col items-center gap-3 sm:gap-4 relative">
        <h2 className="text-center text-xl sm:text-2xl font-poppins flex items-center gap-1">
          My Box{" "}
          <span className="relative w-6 h-6 sm:w-8 sm:h-8 inline-block mx-1 sm:mx-2">
            <Image src="/logo.png" alt="logo" fill className="object-contain" />
          </span>
        </h2>
        <div className="relative w-full sm:w-[80%] md:w-[70%] lg:w-[60%] flex gap-2 items-center">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-3 sm:top-3.5" size={14} />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search in My Box"
              className="w-full pl-9 py-4 sm:py-5 text-sm"
            />
          </div>
          <ViewToggle />
        </div>
      </div>

      {isEmpty ? (
        <div className="w-full mt-20 sm:mt-40 flex flex-col items-center justify-center gap-1 px-4">
          <img
            src="https://ssl.gstatic.com/docs/doclist/images/empty_state_trash_v4.svg"
            alt="empty box"
            className="w-40 sm:w-56"
          />
          <p className="font-semibold text-xl sm:text-2xl mt-2 text-center">
            Your Box is empty
          </p>
          <p className="text-sm sm:text-base text-gray-400 text-center">
            Create a new folder or upload files to get started
          </p>
        </div>
      ) : !hasContent ? (
        <div className="w-full mt-20 sm:mt-40 flex flex-col items-center justify-center gap-1 px-4">
          <img
            src="https://ssl.gstatic.com/docs/doclist/images/empty_state_trash_v4.svg"
            alt="no results"
            className="w-40 sm:w-56"
          />
          <p className="font-semibold text-xl sm:text-2xl mt-2 text-center">
            No results found
          </p>
          <p className="text-sm sm:text-base text-gray-400 text-center">
            Try adjusting your search query
          </p>
        </div>
      ) : (
        <div className="mt-4 sm:mt-6">
          <FolderSection items={filteredFolders} viewMode={viewMode} />

          <FileSection
            title="Files"
            items={filteredFiles}
            type="file"
            viewMode={viewMode}
          />
        </div>
      )}
    </div>
  );
}
