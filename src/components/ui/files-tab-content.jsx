"use client";

import React, { memo } from "react";
import { Folder as HiOutlineFolder, FolderPlus as HiOutlineFolderAdd, Upload as HiOutlineUpload, Trash2 as HiOutlineTrash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { ViewToggle } from "@/components/ui/view-toggle";
import { OrgFolderCard } from "@/components/ui/org-folder-card";
import FileCard from "@/components/ui/file-card";

const FilesTabComponent = ({
  role,
  folders,
  files,
  filteredSharedFiles,
  filteredSharedFolders,
  viewMode,
  user,
  isDragOver,
  handleDragOver,
  handleDragLeave,
  handleDrop,
  handleInitiateRename,
  handleMoveToTrash,
  handleDeleteFolder,
  handleMoveToFolder,
  handleRefresh,
  setCreateFolderDialogOpen,
  fileInputRef,
  handleFileUpload,
  router,
  isDragOverUpload,
  loadMoreFiles,
  hasMoreFiles,
  isFetchingMoreFiles,
  loadMoreFolders,
  hasMoreFolders,
  isFetchingMoreFolders,
}) => {

  return (
    <div
      className={`transition-colors rounded-xl min-h-[50vh] ${
        isDragOverUpload ? "bg-blue-50/50 border-2 border-dashed border-primary" : ""
      }`}
    >
      {role === "admin" && (
        <div className="flex flex-col sm:flex-row gap-3 mb-6 justify-between items-start sm:items-center">
          <div className="flex gap-3 w-full sm:w-auto">
            <Button
              onClick={() => setCreateFolderDialogOpen(true)}
              className="bg-teal-600 hover:bg-teal-700 text-white flex-1 sm:flex-none"
            >
              <HiOutlineFolderAdd className="mr-2" size={18} />
              New Folder
            </Button>
            <Button
              onClick={() => fileInputRef.current?.click()}
              variant="outline"
              className="cursor-pointer flex-1 sm:flex-none"
            >
              <HiOutlineUpload className="mr-2" size={18} />
              Upload File
            </Button>
          </div>
          <div className="flex gap-3 w-full sm:w-auto justify-end">
            <ViewToggle />
            <Button
              size="icon"
              className="border-red-300 text-red-600 shrink-0"
              onClick={() => router.push("/dashboard/organization/trash")}
            >
              <HiOutlineTrash size={18} className="text-white" />
            </Button>
          </div>
          <input
            type="file"
            ref={fileInputRef}
            className="hidden"
            multiple
            onChange={handleFileUpload}
          />
        </div>
      )}

      {role !== "admin" && (
        <div className="flex items-center justify-end mb-3">
          <ViewToggle />
        </div>
      )}

      {/* Folders */}
      {folders.length > 0 && (
        <div className="mb-6">
          <h3 className="text-sm font-medium text-gray-500 mb-3">Folders</h3>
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
                ? "flex flex-col space-y-2"
                : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
            }
          >
            {folders.map((folder) => (
              <OrgFolderCard
                key={`folder-${folder.id}`}
                folder={folder}
                isDragOver={isDragOver}
                handleDragOver={handleDragOver}
                handleDragLeave={handleDragLeave}
                handleDrop={(e) => handleDrop(e, folder.id, folder.name)}
                handleInitiateRename={handleInitiateRename}
                handleDeleteFolder={handleDeleteFolder}
                role={role}
                viewMode={viewMode}
                onRefresh={handleRefresh}
              />
            ))}
          </div>

          {hasMoreFolders && (
            <div className="flex justify-center pt-6 pb-2">
              <Button 
                variant="outline" 
                onClick={loadMoreFolders} 
                disabled={isFetchingMoreFolders}
                className="rounded-full px-6 py-4 border-2 hover:bg-gray-100 transition-all font-medium cursor-pointer text-teal-700 border-teal-200 text-sm"
              >
                {isFetchingMoreFolders ? (
                  <div className="flex items-center gap-2">
                    <div className="w-3 h-3 border-2 border-teal-600 border-t-transparent animate-spin rounded-full" />
                    Loading folders...
                  </div>
                ) : "Load More Folders"}
              </Button>
            </div>
          )}
        </div>
      )}

      {/* Files */}
      {files.length > 0 && (
        <div>
          <h3 className="text-sm font-medium text-gray-500 mb-3">Files</h3>
          {viewMode === "list" && (
            <div className="flex items-center justify-between p-3 border-b border-border text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-8 shrink-0"></div>
                <div className="flex-1 min-w-0">Name</div>
                <div className="w-20 sm:w-24 hidden sm:block">Size</div>
                <div className="w-20 sm:w-24 hidden md:block">Type</div>
                <div className="w-24 sm:w-32 hidden sm:block">Modified</div>
              </div>
              <div className="w-28 sm:w-36 ml-4"></div>
            </div>
          )}
          <div
            className={
              viewMode === "list"
                ? "flex flex-col space-y-2"
                : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
            }
          >
            {files.map((file) => (
              <FileCard
                key={`file-${file.id}`}
                file={file}
                onDelete={() => handleMoveToTrash(file.id)}
                allFiles={files}
                isOrganizationFile={true}
                organizationRole={role}
                currentUserId={user?.id}
                orgFolders={folders}
                onMoveToFolder={handleMoveToFolder}
                role={role}
                viewMode={viewMode}
                onRefresh={handleRefresh}
              />
            ))}
          </div>

          {hasMoreFiles && (
            <div className="flex justify-center pt-8 pb-4">
              <Button 
                variant="outline" 
                onClick={loadMoreFiles} 
                disabled={isFetchingMoreFiles}
                className="rounded-full px-8 py-6 border-2 hover:bg-gray-100 transition-all font-medium cursor-pointer text-teal-700 border-teal-200"
              >
                {isFetchingMoreFiles ? (
                  <div className="flex items-center gap-2">
                    <div className="w-4 h-4 border-2 border-teal-600 border-t-transparent animate-spin rounded-full" />
                    Loading items...
                  </div>
                ) : "Load More Items"}
              </Button>
            </div>
          )}

        </div>
      )}

      {/* Shared Files */}
      {filteredSharedFiles?.length > 0 && (
        <div className="my-6">
          <h3 className="text-sm font-medium text-gray-500 mb-3">Shared Files</h3>
          {viewMode === "list" && (
            <div className="flex items-center justify-between p-3 border-b border-border text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider mb-2">
              <div className="flex items-center gap-4 flex-1 min-w-0">
                <div className="w-8 shrink-0"></div>
                <div className="flex-1 min-w-0">Name</div>
                <div className="w-20 sm:w-24 hidden sm:block">Size</div>
                <div className="w-20 sm:w-24 hidden md:block">Type</div>
                <div className="w-24 sm:w-32 hidden sm:block">Modified</div>
              </div>
              <div className="w-28 sm:w-36 ml-4"></div>
            </div>
          )}
          <div
            className={
              viewMode === "list"
                ? "flex flex-col space-y-2"
                : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
            }
          >
            {filteredSharedFiles?.map((file) => (
              <FileCard
                key={`shared-file-${file.id}`}
                file={file}
                role={role}
                isOrganizationFile={true}
                viewMode={viewMode}
                onRefresh={handleRefresh}
              />
            ))}
          </div>
        </div>
      )}

      {/* Shared Folders */}
      {filteredSharedFolders?.length > 0 && (
        <div className="my-6">
          <h3 className="text-sm font-medium text-gray-500 mb-3">Shared Folders</h3>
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
                ? "flex flex-col space-y-2"
                : "grid grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4"
            }
          >
            {filteredSharedFolders?.map((folder) => (
              <OrgFolderCard
                key={`shared-folder-${folder.id}`}
                folder={folder}
                role={role}
                viewMode={viewMode}
                onRefresh={handleRefresh}
                handleDeleteFolder={handleDeleteFolder}
              />
            ))}
          </div>
        </div>
      )}

      {folders.length === 0 &&
        files.length === 0 &&
        filteredSharedFiles.length === 0 &&
        filteredSharedFolders === 0 && (
          <div className="text-center py-12">
            <HiOutlineFolder className="w-16 h-16 text-gray-300 mx-auto mb-4" />
            <p className="text-gray-500 mb-2">No files or folders yet</p>
            <p className="text-sm text-gray-400">Upload files or create folders to get started</p>
          </div>
        )}
    </div>
  );
};

export const FilesTabContent = memo(FilesTabComponent);

