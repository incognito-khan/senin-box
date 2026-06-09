"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  ChevronLeft,
  Search,
  Loader2,
  Folder as FolderIcon,
} from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { organizationService } from "@/lib/organizationService";
import Pagination from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { OrgFolderCard } from "@/components/ui/org-folder-card";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { getItemPassword } from "@/lib/utils";
import { showToast } from "@/store/slices/toastSlice";

function OrganizationFolderFoldersContent() {
  const { id } = useParams();
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { viewMode } = useView();
  const [search, setSearch] = useState("");
  
  const [subfolders, setSubfolders] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [role, setRole] = useState(null);
  const [folder, setFolder] = useState(null);
  const itemsPerPage = 24;

  const fetchData = async () => {
    setLoading(true);
    try {
      const password = getItemPassword("organization_folder", id);
      // Fetch organization role
      const orgResult = await organizationService.getOrganization();
      if (orgResult.success) {
        setRole(orgResult.role || orgResult.member?.role || 'member');
      }

      const result = await organizationService.getFolderDetails(id, currentPage, itemsPerPage, password);
      if (result.success) {
        setFolder(result.folder);
        setSubfolders(result.subfolders || []);
        setPagination(result.pagination);
      }
    } catch (error) {
      console.error("Failed to fetch organization folders:", error);
      dispatch(showToast({ message: "Failed to load folders", type: "error" }));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, [id, currentPage, dispatch]);

  const filteredItems = subfolders.filter((f) => {
    return !search || f.name.toLowerCase().includes(search.toLowerCase());
  });

  const handleDeleteFolder = async (folderId) => {
    try {
      const result = await organizationService.deleteFolder(folderId);
      if (result.success) {
        dispatch(showToast({ message: "Folder deleted", type: "success" }));
        setSubfolders(subfolders.filter((f) => f.id !== folderId));
      }
    } catch (error) {
      dispatch(showToast({ message: error.message || "Failed to delete", type: "error" }));
    }
  };

  if (loading && subfolders.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="animate-spin text-primary" size={32} />
        <p className="text-gray-500 font-medium">Loading Folders...</p>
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
              Organization Folders
            </h1>
            <p className="text-sm text-muted-foreground">in {folder?.name || "Folder"}</p>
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
              placeholder="Search folders..."
              className="w-full pl-10 h-11 bg-card border-border focus:ring-primary transition-all rounded-xl"
            />
          </div>
          <ViewToggle />
        </div>
      </div>

      {filteredItems.length > 0 ? (
        <>
          {viewMode === "list" && (
            <div className="flex items-center justify-between p-3 border-b border-border text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-8 shrink-0"></div>
                <div className="flex-1 min-w-0">Folder Name</div>
                <div className="w-20 sm:w-24 hidden sm:block">Size</div>
                <div className="w-20 sm:w-24 hidden md:block">Type</div>
                <div className="w-40 hidden lg:block">Info</div>
                <div className="w-24 sm:w-32 hidden sm:block">Modified</div>
              </div>
              <div className="w-28 sm:w-36 ml-4"></div>
            </div>
          )}
          <div
            className={
              viewMode === "list"
                ? "flex flex-col space-y-2 mt-4"
                : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 mt-4"
            }
          >
            {filteredItems.map((subfolder) => (
              <OrgFolderCard
                key={subfolder.id}
                folder={subfolder}
                handleDeleteFolder={handleDeleteFolder}
                role={role}
                viewMode={viewMode}
                onRefresh={fetchData}
              />
            ))}
          </div>
        </>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-secondary/20 rounded-3xl border-2 border-dashed border-border mt-8">
          <div className="w-16 h-16 bg-card rounded-2xl shadow-sm flex items-center justify-center mb-4">
            <FolderIcon size={32} className="text-gray-300" />
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            No folders found
          </h3>
          <p className="text-muted-foreground text-sm mt-1">
            {search
              ? "Try adjusting your search query."
              : "This folder doesn't have any subfolders yet."}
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
          className="py-8"
        />
      )}
    </div>
  );
}

export default function OrganizationFolderFoldersPage() {
  return (
    <ProtectedRoute>
      <OrganizationFolderFoldersContent />
    </ProtectedRoute>
  );
}
