"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  ChevronLeft,
  Search,
  Folder,
  Loader2,
  LayoutGrid,
  List,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import FolderCard from "@/components/ui/folder-card";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { fetchFolders } from "@/store/slices/filesSlice";
import Pagination from "@/components/ui/pagination";

const FoldersPageContent = () => {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { viewMode } = useView();
  const [search, setSearch] = useState("");
  const { folders, loading, pagination } = useAppSelector((state) => state.files);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 18;

  useEffect(() => {
    dispatch(fetchFolders({ limit: itemsPerPage, page: currentPage, light: true }));
  }, [dispatch, currentPage]);

  const filteredFolders = folders.filter((folder) =>
    folder.name.toLowerCase().includes(search.toLowerCase()),
  );

  return (
    <div className="px-3 sm:px-6 py-6 w-full max-w-[1600px] mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Section */}
      <div className="flex flex-col space-y-6 mb-8">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Button
              variant="ghost"
              size="icon"
              onClick={() => router.back()}
              className="rounded-full hover:bg-secondary transition-all active:scale-90"
            >
              <ChevronLeft size={24} />
            </Button>
            <div>
              <h1 className="text-2xl sm:text-3xl font-bold text-gray-900 tracking-tight flex items-center gap-3">
                <Folder className="text-blue-500" size={28} />
                All Folders
              </h1>
              <p className="text-sm text-gray-500 mt-1">
                Manage and organize your personal workspace
              </p>
            </div>
          </div>
          <div className="hidden sm:flex items-center gap-3">
            <ViewToggle />
          </div>
        </div>

        {/* Search and Filter Bar */}
        <div className="flex flex-col sm:flex-row gap-4 items-center bg-white p-2 rounded-2xl shadow-sm border border-gray-100">
          <div className="relative flex-1 w-full">
            <Search
              className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400"
              size={18}
            />
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search folders..."
              className="w-full pl-11 py-6 bg-transparent border-0 focus-visible:ring-0 text-base"
            />
          </div>
          <div className="sm:hidden w-full flex justify-end px-2 pb-2">
            <ViewToggle />
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex flex-col items-center justify-center py-24 space-y-4">
          <div className="relative">
            <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
            <div className="absolute inset-0 blur-xl bg-blue-500/20 animate-pulse rounded-full" />
          </div>
          <p className="text-gray-500 animate-pulse font-medium">
            Loading your folders...
          </p>
        </div>
      ) : filteredFolders.length > 0 ? (
        <div
          className={`${
            viewMode === "list"
              ? "flex flex-col space-y-3"
              : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 Gap-4 sm:gap-6"
          } animate-in fade-in duration-500`}
        >
          {filteredFolders.map((folder) => (
            <FolderCard key={folder.id} folder={folder} viewMode={viewMode} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-gray-50/50 rounded-3xl border-2 border-dashed border-gray-200">
          <Folder size={48} className="text-gray-300 mb-4" />
          <h3 className="text-lg font-semibold text-gray-900">No folders found</h3>
          <p className="text-gray-500 text-sm mt-1">
            {search ? "Try adjusting your search query." : "You haven't created any folders yet."}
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
        />
      )}
    </div>
  );
};

export default function FoldersPage() {
  return (
    <ProtectedRoute>
      <FoldersPageContent />
    </ProtectedRoute>
  );
}
