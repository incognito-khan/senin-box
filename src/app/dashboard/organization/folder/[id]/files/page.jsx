"use client";

import React, { useState, useEffect } from "react";
import { useParams, useRouter, useSearchParams } from "next/navigation";
import {
  ChevronLeft,
  Search,
  Loader2,
  File,
  Video as VideoIcon,
  Image as ImageIcon,
} from "lucide-react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { organizationService } from "@/lib/organizationService";
import Pagination from "@/components/ui/pagination";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import FileCard from "@/components/ui/file-card";
import { ViewToggle } from "@/components/ui/view-toggle";
import { useView } from "@/context/ViewContext";
import { isVideoFile, isImageFile } from "@/lib/fileExtensions";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { getItemPassword } from "@/lib/utils";
import { showToast } from "@/store/slices/toastSlice";

function OrganizationFolderFilesContent() {
  const { id } = useParams();
  const searchParams = useSearchParams();
  const type = searchParams.get("type") || "all";
  const router = useRouter();
  const dispatch = useAppDispatch();
  const { viewMode } = useView();
  const [search, setSearch] = useState("");
  const user = useAppSelector((state) => state.auth.user);
  
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(true);
  const [pagination, setPagination] = useState(null);
  const [currentPage, setCurrentPage] = useState(1);
  const [role, setRole] = useState(null);
  const [folder, setFolder] = useState(null);
  const [allFolders, setAllFolders] = useState([]);
  const itemsPerPage = 24;

  useEffect(() => {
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
          setFiles(result.files || []);
          setPagination(result.pagination);
        }

        // Fetch all folders for move functionality
        const allFoldersResult = await organizationService.getFolders(null, true);
        if (allFoldersResult.success) {
          setAllFolders(allFoldersResult.all_folders || allFoldersResult.folders || []);
        }
      } catch (error) {
        console.error("Failed to fetch organization files:", error);
        dispatch(showToast({ message: "Failed to load files", type: "error" }));
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [id, currentPage, dispatch]);

  // Listen for real-time updates
  useEffect(() => {
    const handleFileUploaded = (e) => {
      const { storageType, file } = e.detail;
      const fileFolderId = file?.folder_id || file?.folder;
      if (storageType === "organization" && file && String(fileFolderId) === String(id)) {
        // If it matches current type filter
        const matchesType = type === "all" || 
          (type === "images" && isImageFile(file.name)) ||
          (type === "videos" && isVideoFile(file.name)) ||
          (type === "files" && !isImageFile(file.name) && !isVideoFile(file.name));
          
        if (matchesType) {
          setFiles((prev) => [file, ...prev]);
        }
      }
    };

    window.addEventListener("fileUploaded", handleFileUploaded);
    return () => window.removeEventListener("fileUploaded", handleFileUploaded);
  }, [id, type]);

  const categoryName = type === "all" ? "Files" : type.charAt(0).toUpperCase() + type.slice(1);

  const filteredItems = files.filter((f) => {
    const matchesSearch = !search || f.name.toLowerCase().includes(search.toLowerCase());
    const matchesType = type === "all" || 
      (type === "images" && isImageFile(f.name)) ||
      (type === "videos" && isVideoFile(f.name)) ||
      (type === "files" && !isImageFile(f.name) && !isVideoFile(f.name));
    return matchesSearch && matchesType;
  });

  const handleMoveToTrash = async (fileId) => {
    try {
      const result = await organizationService.moveFileToTrash(fileId);
      if (result.success) {
        dispatch(showToast({ message: "File moved to trash", type: "success" }));
        setFiles(files.filter((f) => f.id !== fileId));
      }
    } catch (error) {
      dispatch(showToast({ message: error.message || "Failed to move to trash", type: "error" }));
    }
  };

  const handleMoveToFolder = async (fileId, targetFolderId) => {
    try {
      const result = await organizationService.moveFileToFolder(fileId, targetFolderId);
      if (result.success) {
        if (String(targetFolderId) !== String(id)) {
          setFiles(files.filter((f) => f.id !== fileId));
        }
        dispatch(showToast({ message: "File moved successfully", type: "success" }));
      }
    } catch (error) {
      dispatch(showToast({ message: error.message || "Failed to move file", type: "error" }));
    }
  };

  if (loading && files.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center min-h-[400px] gap-3">
        <Loader2 className="animate-spin text-primary" size={32} />
        <p className="text-gray-500 font-medium">Loading {categoryName}...</p>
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
              Organization {categoryName}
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
              placeholder={`Search in ${categoryName}...`}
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
            <FileCard
              key={item.id}
              file={{
                ...item,
                user: {
                  first_name: item.uploaded_by_name?.split(" ")[0] || "",
                  last_name: item.uploaded_by_name?.split(" ").slice(1).join(" ") || "",
                  email: item.uploaded_by_email,
                  id: item.uploaded_by_id,
                },
              }}
              allFiles={files}
              viewMode={viewMode}
              isOrganizationFile={true}
              organizationRole={role}
              currentUserId={user?.id}
              orgFolders={allFolders.filter((f) => String(f.id) !== String(id))}
              onMoveToFolder={handleMoveToFolder}
              onDelete={handleMoveToTrash}
            />
          ))}
        </div>
      ) : (
        <div className="flex flex-col items-center justify-center py-20 bg-secondary/20 rounded-3xl border-2 border-dashed border-border mt-8">
          <div className="w-16 h-16 bg-card rounded-2xl shadow-sm flex items-center justify-center mb-4">
            {type === "videos" ? (
              <VideoIcon size={32} className="text-gray-300" />
            ) : type === "images" ? (
              <ImageIcon size={32} className="text-gray-300" />
            ) : (
              <File size={32} className="text-gray-300" />
            )}
          </div>
          <h3 className="text-lg font-semibold text-foreground">
            No {categoryName} found
          </h3>
          <p className="text-muted-foreground text-sm mt-1">
            {search
              ? "Try adjusting your search query."
              : `This folder doesn't have any ${categoryName} yet.`}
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

export default function OrganizationFolderFilesPage() {
  return (
    <ProtectedRoute>
      <OrganizationFolderFilesContent />
    </ProtectedRoute>
  );
}
