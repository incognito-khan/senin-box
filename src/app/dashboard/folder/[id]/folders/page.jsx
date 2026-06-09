"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Search,
  Loader2,
  Folder,
} from "lucide-react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { fetchFolders } from "@/store/slices/filesSlice";
import Pagination from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import FolderCard from "@/components/ui/folder-card";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { getItemPassword } from "@/lib/utils";

function FolderFoldersContent() {
  const { id } = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { viewMode } = useView();
  const [search, setSearch] = useState("");
  const { folders, loading, pagination } = useAppSelector((state) => state.files);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 24;

  const currentFolder = folders.find(f => f.id.toString() === id);
  const folderName = currentFolder?.name || "Folder";

  useEffect(() => {
    const password = getItemPassword("personal_folder", id);
    dispatch(fetchFolders({ 
      parentId: id, 
      showAll: false, 
      limit: itemsPerPage, 
      page: currentPage,
      password,
      light: true
    }));
  }, [dispatch, id, currentPage]);

  // Listen for folder creation from Sidebar
  useEffect(() => {
    const handleFolderCreated = (e) => {
      const { context, folder } = e.detail;
      if (context === "home" && folder && folder.parent_folder_id?.toString() === id.toString()) {
        window.location.reload(); // Refresh to sync with server-side pagination
      }
    };

    window.addEventListener("folderCreated", handleFolderCreated);
    return () => window.removeEventListener("folderCreated", handleFolderCreated);
  }, [id]);

  const filteredItems = search 
    ? folders.filter(f => f.name.toLowerCase().includes(search.toLowerCase()))
    : folders;

  if (loading && folders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="animate-spin text-primary" size={32} />
        <p className="text-gray-500 font-medium">Loading subfolders...</p>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-6 py-6 w-full mx-auto">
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
          <div className="flex flex-col">
            <h1 className="text-2xl sm:text-3xl font-bold text-foreground tracking-tight">
              Subfolders
            </h1>
            <p className="text-sm text-muted-foreground">in {folderName}</p>
          </div>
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
              placeholder="Search subfolders..."
              className="w-full pl-10 h-11 bg-card border-border focus:ring-primary transition-all rounded-xl"
            />
          </div>
          <ViewToggle />
        </div>
      </div>

      {filteredItems.length > 0 ? (
        <div
          className={`${
            viewMode === "list"
              ? "flex flex-col space-y-2 mt-4"
              : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-4 sm:gap-6 mt-4"
          } animate-in fade-in slide-in-from-bottom-4 duration-500`}
        >
          {filteredItems.map((item) => (
            <FolderCard key={item.id} folder={item} viewMode={viewMode} />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-secondary/20 rounded-3xl border-2 border-dashed border-border mt-8">
          <div className="w-16 h-16 bg-card rounded-2xl shadow-sm flex items-center justify-center mb-4">
            <Folder size={32} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            No subfolders found
          </h3>
          <p className="text-muted-foreground text-sm mt-1">
            {search
              ? "Try adjusting your search query."
              : "This folder doesn't have any subfolders yet."}
          </p>
        </div>
      )}

      {pagination.folders && pagination.folders.total_pages > 1 && (
        <Pagination
          currentPage={pagination.folders.current_page}
          totalPages={pagination.folders.total_pages}
          hasNext={pagination.folders.has_next}
          hasPrevious={pagination.folders.has_previous}
          onPageChange={(page) => setCurrentPage(page)}
          className="py-8"
        />
      )}
    </div>
  );
}

export default function FolderFoldersPage() {
  return (
    <ProtectedRoute>
      <FolderFoldersContent />
    </ProtectedRoute>
  );
}
