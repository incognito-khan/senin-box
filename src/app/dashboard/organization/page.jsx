/* eslint-disable @next/next/no-img-element */
"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { setUser } from "@/store/slices/authSlice";
import {
  startUpload,
  updateProgress,
  startScanning,
  finishUpload,
  cancelUpload,
  setUploadError,
} from "@/store/slices/uploadProgressSlice";
import { organizationService } from "@/lib/organizationService";
import { fetchActiveOrganization, setActiveOrganization } from "@/store/slices/organizationSlice";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { RefreshCw as HiOutlineRefresh } from "lucide-react"; // TODO: migrate remaining
import { nanoid } from "@reduxjs/toolkit";
import FolderNameDialog from "@/components/ui/folder-name-dialog";
import OrganizationGroups from "@/components/ui/organization-groups";
import OrganizationSettingsTab from "@/components/ui/organization-settings-tab";
import { useView } from "@/context/ViewContext";
import BackupSection from "@/components/ui/backup-section";
import { formatBytes } from "@/lib/utils";
import DropzoneOverlay from "@/components/ui/dropzone-overlay";

// New specialized components
import { FilesTabContent } from "@/components/ui/files-tab-content";
import { TeamTabContent } from "@/components/ui/team-tab-content";
import { OrganizationModals } from "@/components/ui/organization-modals";

export default function OrganizationPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const { viewMode } = useView();

  const [organization, setOrganization] = useState(null);
  const [members, setMembers] = useState([]);
  const [invitations, setInvitations] = useState([]);
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [groups, setGroups] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [activeTab, setActiveTab] = useState("files");
  
  const reduxActiveOrg = useAppSelector(state => state.organization.activeOrganization);
  const reduxActiveRole = useAppSelector(state => state.organization.activeRole);
  const [role, setRole] = useState(null);
  const [memberProfilePictures, setMemberProfilePictures] = useState({});
  const [newName, setNewName] = useState("");
  const [renamingFolderId, setRenamingFolderId] = useState(null);
  const [isFolderRenaming, setIsFolderRenaming] = useState(false);

  // Pagination states
  const [filesPage, setFilesPage] = useState(1);
  const [hasMoreFiles, setHasMoreFiles] = useState(true);
  const [isFetchingMoreFiles, setIsFetchingMoreFiles] = useState(false);

  const [foldersPage, setFoldersPage] = useState(1);
  const [hasMoreFolders, setHasMoreFolders] = useState(true);
  const [isFetchingMoreFolders, setIsFetchingMoreFolders] = useState(false);

  // Modal states
  const [inviteDialogOpen, setInviteDialogOpen] = useState(false);
  const [inviteEmail, setInviteEmail] = useState("");
  const [isInviting, setIsInviting] = useState(false);
  const [createFolderDialogOpen, setCreateFolderDialogOpen] = useState(false);
  const [newFolderName, setNewFolderName] = useState("");
  const [isCreatingFolder, setIsCreatingFolder] = useState(false);
  const [confirmRemoveDialog, setConfirmRemoveDialog] = useState({
    open: false,
    member: null,
  });
  const [isStorageOverviewOpen, setIsStorageOverviewOpen] = useState(false);

  // Duplicates and Large Files
  const [duplicateQueue, setDuplicateQueue] = useState([]);
  const [duplicateFileDialogOpen, setDuplicateFileDialogOpen] = useState(false);
  const [largeFileDialogOpen, setLargeFileDialogOpen] = useState(false);
  const [largeFileInfo, setLargeFileInfo] = useState(null);
  const [pendingLargeFileUpload, setPendingLargeFileUpload] = useState(null);

  const fileInputRef = useRef(null);
  const hasFetchedRef = useRef(false);

  const fetchOrganizationData = useCallback(
    async (options = {}) => {
      const { silent = false, parts = ["org", "members", "invites", "files", "folders", "groups"], force = false } = options;
      if (!silent) setIsLoading(true);
      
      try {
        let currentOrgId = organization?.id;

        // 1. Core Organization Fetch (Required)
        if (parts.includes("org")) {
          // If we already have it in Redux and it's silent/partial, we can skip or use it
          // But for the main page, we usually want to ensure it's fresh if not silent
          const orgResult = await dispatch(fetchActiveOrganization(force)).unwrap();
          
          setOrganization(orgResult.organization);
          currentOrgId = orgResult.organization.id;
          setRole(orgResult.role);
          
          // Sync auth role if needed
          dispatch(setUser({ ...user, active_organization_role: orgResult.role }));
        }

        // 2. Secondary Data Fetch (Parallel & Optional)
        const secondaryParts = parts.filter(part => part !== "org");
        const secondaryPromises = secondaryParts.map(part => {
          switch (part) {
            case "members": return organizationService.getMembers(force).catch(() => ({ success: false }));
            case "invites": 
              if (currentOrgId) {
                return organizationService.getInvitations(currentOrgId, force).catch(() => ({ success: false }));
              }
              return Promise.resolve({ success: false });
            case "folders": return organizationService.getFolders(null, false, 1, 20).catch(() => ({ success: false }));
            case "files": return organizationService.getFiles(null, 1, 20).catch(() => ({ success: false }));
            case "groups": return organizationService.getGroups(force).catch(() => ({ success: false }));
            default: return Promise.resolve({ success: false });
          }
        });

        const results = await Promise.all(secondaryPromises);
        
        secondaryParts.forEach((part, index) => {
          const res = results[index];
          // Relaxed check: Only return if res is null or explicitly success === false
          if (!res || res.success === false) return;

          switch (part) {
            case "members": setMembers(res.members || []); break;
            case "invites": setInvitations(res.invitations || []); break;
            case "folders": 
              setFolders(res.folders || []); 
              if (res.pagination) {
                setFoldersPage(res.pagination.current_page);
                setHasMoreFolders(res.pagination.has_next);
              } else {
                setHasMoreFolders(false);
              }
              break;
            case "files": 
              setFiles(res.files || []); 
              if (res.pagination) {
                setFilesPage(res.pagination.current_page);
                setHasMoreFiles(res.pagination.has_next);
              } else {
                setHasMoreFiles(false);
              }
              break;
            case "groups": setGroups(res.groups || []); break;
          }
        });

      } catch (error) {
        console.error("Failed to fetch organization data:", error);
      } finally {
        setIsLoading(false);
      }
    },
    [dispatch, user, organization?.id],
  );

  const loadMoreFiles = useCallback(async () => {
    if (!hasMoreFiles || isFetchingMoreFiles) return;
    setIsFetchingMoreFiles(true);
    try {
      const res = await organizationService.getFiles(null, filesPage + 1, 20);
      if (res.success) {
        setFiles(prev => [...prev, ...res.files]);
        if (res.pagination) {
          setFilesPage(res.pagination.current_page);
          setHasMoreFiles(res.pagination.has_next);
        } else {
          setHasMoreFiles(false);
        }
      }
    } catch (error) {
      console.error("Failed to load more files:", error);
    } finally {
      setIsFetchingMoreFiles(false);
    }
  }, [hasMoreFiles, isFetchingMoreFiles, filesPage]);

  const loadMoreFolders = useCallback(async () => {
    if (!hasMoreFolders || isFetchingMoreFolders) return;
    setIsFetchingMoreFolders(true);
    try {
      const res = await organizationService.getFolders(null, false, foldersPage + 1, 20);
      if (res.success) {
        setFolders(prev => [...prev, ...res.folders]);
        if (res.pagination) {
          setFoldersPage(res.pagination.current_page);
          setHasMoreFolders(res.pagination.has_next);
        } else {
          setHasMoreFolders(false);
        }
      }
    } catch (error) {
      console.error("Failed to load more folders:", error);
    } finally {
      setIsFetchingMoreFolders(false);
    }
  }, [hasMoreFolders, isFetchingMoreFolders, foldersPage]);

  useEffect(() => {
    if (!hasFetchedRef.current) {
      fetchOrganizationData();
      hasFetchedRef.current = true;
    }
  }, [fetchOrganizationData]);

  // Open dialog if there are items in the duplicate queue
  useEffect(() => {
    if (duplicateQueue.length > 0 && !duplicateFileDialogOpen) {
      // Small timeout allows the dialog closing animation to finish
      // and guarantees a clean re-open for the next file in the queue
      const timer = setTimeout(() => setDuplicateFileDialogOpen(true), 300);
      return () => clearTimeout(timer);
    }
  }, [duplicateQueue, duplicateFileDialogOpen]);

  useEffect(() => {
    const tab = searchParams?.get("tab");
    if (tab && ["files", "team", "groups", "settings", "backup"].includes(tab)) {
      setActiveTab(tab);
    }
  }, [searchParams]);


  const handleRefresh = useCallback(() => {
    const partsMapping = {
      files: ["org", "files", "folders"],
      team: ["org", "members", "invites"],
      groups: ["org", "groups", "members"],
    };
    fetchOrganizationData({ silent: true, parts: partsMapping[activeTab] || ["org"], force: true });
  }, [fetchOrganizationData, activeTab]);

  const handleCreateFolder = async (folderName) => {
    if (!folderName.trim()) return;
    setIsCreatingFolder(true);
    try {
      const result = await organizationService.createFolder(folderName.trim());
      if (result.success) {
        dispatch(showToast({ message: "Folder created", type: "success" }));
        setCreateFolderDialogOpen(false);
        setNewFolderName("");
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: error.message || "Failed to create folder", type: "error" }));
    } finally {
      setIsCreatingFolder(false);
    }
  };

  const handleRenameFolder = async (nameOrId, optionalName) => {
    // Determine if we're receiving (id, name) or just (name) from the dialog
    const id = optionalName ? nameOrId : renamingFolderId;
    const finalName = optionalName ? optionalName : nameOrId;

    if (!finalName?.trim() || !id) return;

    try {
      const result = await organizationService.renameFolder(id, finalName.trim());
      if (result.success) {
        dispatch(showToast({ message: "Folder renamed", type: "success" }));
        setRenamingFolderId(null);
        setNewName("");
        setIsFolderRenaming(false);
        setCreateFolderDialogOpen(false); // Close the dialog
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: error.message || "Failed to rename folder", type: "error" }));
    }
  };

  const handleInitiateRename = (id) => {
    const folder = folders.find((f) => f.id === id);
    if (folder) {
      setNewName(folder.name);
      setRenamingFolderId(id);
      setIsFolderRenaming(true);
      setCreateFolderDialogOpen(true);
    }
  };

  const handleMoveToTrash = async (fileId) => {
    try {
      const result = await organizationService.moveFileToTrash(fileId);
      if (result.success) {
        dispatch(showToast({ message: "File moved to trash", type: "success" }));
        setFiles(prev => prev.filter((f) => f.id !== fileId));
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: "Failed to move file to trash", type: "error" }));
    }
  };

  const handleMoveToFolder = async (fileId, folderId) => {
    try {
      const result = await organizationService.moveFileToFolder(fileId, folderId);
      if (result.success) {
        dispatch(showToast({ message: "File moved successfully", type: "success" }));
        if (folderId !== null) {
          setFiles(prev => prev.filter((f) => f.id !== fileId));
        }
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: "Failed to move file", type: "error" }));
    }
  };

  const handleDeleteFolder = async (folderId) => {
    try {
      const result = await organizationService.deleteFolder(folderId);
      if (result.success) {
        dispatch(showToast({ message: "Folder deleted", type: "success" }));
        setFolders(prev => prev.filter((f) => f.id !== folderId));
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: error.message || "Failed to delete folder", type: "error" }));
    }
  };

  const handleFileUpload = async (e) => {
    const filesArray = Array.from(e.target.files);
    if (filesArray.length === 0) return;
    processAndUploadFiles(filesArray);
  };

  const processAndUploadFiles = async (filesArray, folderId = null) => {
    for (const file of filesArray) {
      const existingFile = files.find((f) => f.name === file.name);
      if (existingFile) {
        setDuplicateQueue((prev) => [...prev, { file, name: file.name, folderId }]);
        setDuplicateFileDialogOpen(true);
        continue;
      }
      if (file.size > 2 * 1024 * 1024 * 1024) {
        setLargeFileInfo({
          fileName: file.name,
          fileSizeGB: (file.size / (1024 * 1024 * 1024)).toFixed(2),
          message: "Large files might take longer to upload.",
        });
        setPendingLargeFileUpload({ file, folderId });
        setLargeFileDialogOpen(true);
        continue;
      }
      startBackgroundUpload(file, folderId);
    }
  };

  const startBackgroundUpload = async (file, folderId = null) => {
    const tempId = nanoid();
    dispatch(startUpload({ id: tempId, fileName: file.name, fileSize: file.size }));

    try {
      const uploadResult = await organizationService.uploadFile(
        file,
        folderId,
        (progress) => {
          dispatch(updateProgress({ id: tempId, progress }));
        }
      );

      if (uploadResult.success) {
        dispatch(startScanning({ id: tempId }));
        dispatch(finishUpload({ id: tempId }));
        handleRefresh();
      }
    } catch (error) {
      // If the backend says it's a duplicate, silently cancel the upload indicator
      // and push the file into the rename queue so the user can pick a new name.
      const errData = error?.response?.data || error;
      if (errData?.code === "duplicate_file") {
        dispatch(cancelUpload({ id: tempId }));
        setDuplicateQueue((prev) => [...prev, { file, name: file.name, folderId }]);
        return;
      }
      dispatch(setUploadError({ id: tempId, message: error.message }));
    }
  };

  const handleLargeFileContinue = () => {
    if (pendingLargeFileUpload) {
      startBackgroundUpload(pendingLargeFileUpload.file, pendingLargeFileUpload.folderId);
      setLargeFileDialogOpen(false);
      setPendingLargeFileUpload(null);
    }
  };

  const handleLargeFileCancel = () => {
    setLargeFileDialogOpen(false);
    setPendingLargeFileUpload(null);
  };

  const handleSendInvitation = async () => {
    if (!inviteEmail.trim()) return;
    setIsInviting(true);
    try {
      const result = await organizationService.sendInvitation(inviteEmail.trim(), organization.id);
      if (result.success) {
        dispatch(showToast({ message: "Invitation sent", type: "success" }));
        setInviteDialogOpen(false);
        setInviteEmail("");
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: error.message || "Failed to invite", type: "error" }));
    } finally {
      setIsInviting(false);
    }
  };

  const handleCancelInvitation = async (id) => {
    try {
      const result = await organizationService.cancelInvitation(id, organization.id);
      if (result.success) {
        dispatch(showToast({ message: "Invitation canceled", type: "success" }));
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: "Failed to cancel invitation", type: "error" }));
    }
  };

  const handleRemoveMember = async () => {
    if (!confirmRemoveDialog.member) return;
    try {
      const result = await organizationService.removeMember(confirmRemoveDialog.member.id, organization.id);
      if (result.success) {
        dispatch(showToast({ message: "Member removed", type: "success" }));
        setConfirmRemoveDialog({ open: false, member: null });
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: "Failed to remove member", type: "error" }));
    }
  };

  const handleToggleAdmin = async (member) => {
    try {
      const result = await organizationService.toggleAdminRole(organization.id, member.id);
      if (result.success) {
        dispatch(showToast({ message: result.message || "Role updated", type: "success" }));
        handleRefresh();
      }
    } catch (error) {
      dispatch(showToast({ message: "Failed to update role", type: "error" }));
    }
  };

  useEffect(() => {
    const handleUpload = (e) => {
      if (e.detail?.storageType === "organization") {
        handleRefresh();
      }
    };
    const handleFolderCreated = (e) => {
      console.log("OrganizationPage: Folder created event received:", e.detail);
      if (e.detail?.context === "organization") {
        handleRefresh();
      }
    };
    const handleSidebarUpload = (e) => {
      if (e.detail?.context === "organization" && e.detail?.files?.length) {
        Array.from(e.detail.files).forEach((file) => {
          processAndUploadFiles([file]);
        });
      }
    };

    window.addEventListener("fileUploaded", handleUpload);
    window.addEventListener("folderCreated", handleFolderCreated);
    window.addEventListener("sidebarUpload", handleSidebarUpload);

    return () => {
      window.removeEventListener("fileUploaded", handleUpload);
      window.removeEventListener("folderCreated", handleFolderCreated);
      window.removeEventListener("sidebarUpload", handleSidebarUpload);
    };
  }, [handleRefresh, processAndUploadFiles]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center h-64">
        <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (!organization) {
    return (
      <div className="flex flex-col items-center justify-center h-64">
        <p className="text-foreground mb-4">You are not part of any organization</p>
        <Button onClick={() => router.push("/dashboard")} className="bg-teal-600 text-white">
          Go to Dashboard
        </Button>
      </div>
    );
  }

  const filteredSharedFiles = files.filter((f) => f.is_shared_with_me);
  const filteredSharedFolders = folders.filter((f) => f.is_shared_with_me);


  return (
    <div className="p-6">
      <DropzoneOverlay context="Organization" onDrop={(files) => processAndUploadFiles(files)} />
      
      {/* Header */}
      <div className="mb-8">
        <div className="flex items-center justify-between mb-2">
          <h1 className="text-2xl font-bold text-foreground">{organization.name}</h1>
          <Button variant="ghost" size="icon" onClick={() => fetchOrganizationData()}>
            <HiOutlineRefresh size={20} />
          </Button>
        </div>
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <p className="text-gray-500">
            {organization.member_count} members • {formatBytes(organization.total_storage_used)} used
            {organization.storage_limit && (
              <span className="text-xs ml-2 text-primary font-medium">
                ({Math.round((organization.total_storage_used / organization.storage_limit) * 100)}% of {formatBytes(organization.storage_limit)})
              </span>
            )}
          </p>
          <Button variant="outline" size="sm" onClick={() => setIsStorageOverviewOpen(true)}>
            Detailed Overview
          </Button>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-4 mb-6 border-b border-gray-200">
        {["files", "team", "groups", "settings", "backup"].map((tab) => {
          if (tab === "backup" && role !== "admin") return null;
          let label = tab === "files" ? "Files & Folders" : tab === "team" ? "Team Members" : tab === "groups" ? "Groups" : tab;
          label = label.charAt(0).toUpperCase() + label.slice(1);
          return (
            <button
              key={tab}
              onClick={() => router.push(`/dashboard/organization?tab=${tab}`)}
              className={`pb-3 px-1 font-medium transition-colors ${activeTab === tab ? "text-teal-600 border-b-2 border-teal-600" : "text-gray-500"}`}
            >
              {label}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === "files" ? (
        <FilesTabContent
          role={role}
          folders={folders}
          files={files}
          filteredSharedFiles={filteredSharedFiles}
          filteredSharedFolders={filteredSharedFolders}
          viewMode={viewMode}
          user={user}
          handleInitiateRename={handleInitiateRename}
          handleMoveToTrash={handleMoveToTrash}
          handleDeleteFolder={handleDeleteFolder}
          handleMoveToFolder={handleMoveToFolder}
          handleRefresh={handleRefresh}
          setCreateFolderDialogOpen={setCreateFolderDialogOpen}
          fileInputRef={fileInputRef}
          handleFileUpload={handleFileUpload}
          router={router}
          loadMoreFiles={loadMoreFiles}
          hasMoreFiles={hasMoreFiles}
          isFetchingMoreFiles={isFetchingMoreFiles}
          loadMoreFolders={loadMoreFolders}
          hasMoreFolders={hasMoreFolders}
          isFetchingMoreFolders={isFetchingMoreFolders}
        />
      ) : activeTab === "team" ? (
        <TeamTabContent
          role={role}
          invitations={invitations}
          members={members}
          memberProfilePictures={memberProfilePictures}
          organization={organization}
          user={user}
          setInviteDialogOpen={setInviteDialogOpen}
          handleCancelInvitation={handleCancelInvitation}
          handleToggleAdmin={handleToggleAdmin}
          setConfirmRemoveDialog={setConfirmRemoveDialog}
        />
      ) : activeTab === "groups" ? (
        <div className="flex flex-col gap-4">
          <h2 className="text-lg font-semibold">Groups</h2>
          <OrganizationGroups members={members} role={role} groups={groups} setGroups={setGroups} />
        </div>
      ) : activeTab === "settings" ? (
        <OrganizationSettingsTab
          organization={organization}
          fetchOrganizationData={fetchOrganizationData}
        />
      ) : activeTab === "backup" ? (
        <BackupSection type="organization" accentColor="teal" />
      ) : null}

      {/* Modals Container */}
      <OrganizationModals
        organization={organization}
        members={members}
        isStorageOverviewOpen={isStorageOverviewOpen}
        setIsStorageOverviewOpen={setIsStorageOverviewOpen}
        duplicateFileDialogOpen={duplicateFileDialogOpen}
        setDuplicateFileDialogOpen={setDuplicateFileDialogOpen}
        duplicateQueue={duplicateQueue}
        setDuplicateQueue={setDuplicateQueue}
        startBackgroundUpload={startBackgroundUpload}
        largeFileDialogOpen={largeFileDialogOpen}
        setLargeFileDialogOpen={setLargeFileDialogOpen}
        largeFileInfo={largeFileInfo}
        handleLargeFileCancel={handleLargeFileCancel}
        handleLargeFileContinue={handleLargeFileContinue}
        pendingLargeFileUpload={pendingLargeFileUpload}
      />

      <FolderNameDialog
        isOpen={createFolderDialogOpen}
        onClose={() => {
          setCreateFolderDialogOpen(false);
          setRenamingFolderId(null);
          setNewFolderName("");
        }}
        folderName={newFolderName}
        isCreatingFolder={isCreatingFolder}
        handleCreateFolder={handleCreateFolder}
        isUpdate={isFolderRenaming}
        handleRename={handleRenameFolder}
      />

      <Dialog open={confirmRemoveDialog.open} onOpenChange={(open) => setConfirmRemoveDialog({ open, member: null })}>
        <DialogContent>
          <DialogHeader><DialogTitle>Remove Member</DialogTitle></DialogHeader>
          <div className="py-4">
            Are you sure you want to remove {confirmRemoveDialog.member?.user_name || confirmRemoveDialog.member?.user_email}?
          </div>
          <DialogFooter>
            <Button variant="ghost" onClick={() => setConfirmRemoveDialog({ open: false, member: null })}>Cancel</Button>
            <Button onClick={handleRemoveMember} className="bg-red-600">Remove</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={inviteDialogOpen} onOpenChange={setInviteDialogOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Invite Member</DialogTitle>
          </DialogHeader>
          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <label htmlFor="email" className="text-sm font-medium">
                Email Address
              </label>
              <input
                id="email"
                type="email"
                value={inviteEmail}
                onChange={(e) => setInviteEmail(e.target.value)}
                placeholder="Enter email address"
                className="w-full px-3 py-2 border border-border rounded-md focus:outline-none focus:ring-2 focus:ring-teal-500 bg-background"
                onKeyPress={(e) => {
                  if (e.key === "Enter") handleSendInvitation();
                }}
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => {
                setInviteDialogOpen(false);
                setInviteEmail("");
              }}
            >
              Cancel
            </Button>
            <Button
              onClick={handleSendInvitation}
              className="bg-teal-600 hover:bg-teal-700 text-white"
              disabled={isInviting || !inviteEmail.trim()}
            >
              {isInviting ? "Inviting..." : "Send Invitation"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


