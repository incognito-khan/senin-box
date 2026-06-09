"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Search,
  Loader2,
  Folder,
  File,
  Video as VideoIcon,
  Image as ImageIcon,
  LayoutGrid,
  List,
} from "lucide-react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { fetchFiles, fetchFolders } from "@/store/slices/filesSlice";
import Pagination from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import FileCard from "@/components/ui/file-card";
import FolderCard from "@/components/ui/folder-card";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { isVideoFile, isImageFile } from "@/lib/fileExtensions";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";

function CategoryContent() {
  const { type } = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { viewMode } = useView();
  const [search, setSearch] = useState("");
  const { folders, files, loading, pagination } = useAppSelector((state) => state.files);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;

  useEffect(() => {
    if (type === "folders") {
      dispatch(fetchFolders({ limit: itemsPerPage, page: currentPage, light: true }));
    } else {
      dispatch(fetchFiles({ type, limit: itemsPerPage, page: currentPage, light: true }));
    }
  }, [dispatch, type, currentPage]);
  const categoryName =
    type.charAt(0).toUpperCase() + type.slice(1).replace(/-/g, " ");

  const getFilteredItems = () => {
    let items = [];
    let itemType = "file";

    switch (type) {
      case "folders":
        items = folders;
        itemType = "folder";
        break;
      case "images":
        items = files.filter((f) => isImageFile(f.name));
        break;
      case "videos":
        items = files.filter((f) => isVideoFile(f.name));
        break;
      case "files":
        items = files.filter(
          (f) => !isImageFile(f.name) && !isVideoFile(f.name),
        );
        break;
      default:
        items = files;
    }

    if (search) {
      items = items.filter((item) =>
        item.name.toLowerCase().includes(search.toLowerCase()),
      );
    }

    return { items, itemType };
  };

  const { items, itemType } = getFilteredItems();

  if (loading) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="animate-spin text-blue-600" size={32} />
        <p className="text-gray-500 font-medium">Loading {categoryName}...</p>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 py-6 w-full mx-auto">
      {/* Header */}
      <div className="flex flex-col gap-6 mb-8">
        <div className="flex items-center gap-4">
          <Button
            variant="ghost"
            size="icon"
            onClick={() => router.back()}
            className="rounded-full hover:bg-secondary"
          >
            <ChevronLeft size={20} />
          </Button>
          <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight">
            {categoryName}
          </h1>
        </div>

        <div className="flex flex-col sm:flex-row gap-4 items-center">
          <div className="relative flex-1 w-full">
            <Search
              className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search in ${categoryName}...`}
              className="w-full pl-10 h-11 bg-white border-gray-200 focus:ring-blue-500 transition-all rounded-xl"
            />
          </div>
          <ViewToggle />
        </div>
      </div>

      {/* Content */}
      {items.length > 0 ? (
        <div
          className={`${
            viewMode === "list"
              ? "flex flex-col space-y-2 mt-4"
              : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 mt-4"
          } animate-in fade-in slide-in-from-bottom-4 duration-500`}
        >
          {items.map((item) =>
            itemType === "folder" ? (
              <FolderCard key={item.id} folder={item} viewMode={viewMode} />
            ) : (
              <FileCard
                key={item.id}
                file={item}
                allFiles={items}
                viewMode={viewMode}
              />
            ),
          )}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-200 mt-8">
          <div className="w-16 h-16 bg-white rounded-2xl shadow-sm flex items-center justify-center mb-4">
            {type === "folders" ? (
              <Folder size={32} className="text-gray-300" />
            ) : type === "videos" ? (
              <VideoIcon size={32} className="text-gray-300" />
            ) : type === "images" ? (
              <ImageIcon size={32} className="text-gray-300" />
            ) : (
              <File size={32} className="text-gray-300" />
            )}
          </div>
          <h3 className="text-lg font-semibold text-gray-900">
            No {categoryName} found
          </h3>
          <p className="text-gray-500 text-sm mt-1">
            {search
              ? "Try adjusting your search query."
              : `You haven't added any ${categoryName} yet.`}
          </p>
        </div>
      )}

      {pagination && pagination.total_pages > 1 && (
        <Pagination
          currentPage={pagination.current_page}
          totalPages={pagination.total_pages}
          hasNext={pagination.has_next}
          hasPrevious={pagination.has_previous}
          onPageChange={(page) => setCurrentPage(page)}
          className="pb-8"
        />
      )}
    </div>
  );
}

export default function CategoryPage() {
  return (
    <ProtectedRoute>
      <CategoryContent />
    </ProtectedRoute>
  );
}
