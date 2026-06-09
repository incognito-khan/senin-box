"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
/* eslint-disable react-hooks/exhaustive-deps */
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  X,
  Search,
  Link2,
  Copy,
  Check,
  Globe,
  Lock,
  Users,
  Loader2,
  UserPlus,
  Shield,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { fileService } from "@/lib/fileService";
import { organizationService } from "@/lib/organizationService";
import { familyService } from "@/lib/familyService";
import { e2eCrypto } from "@/lib/e2eCrypto";
import { showToast } from "@/store/slices/toastSlice";
import { useDispatch } from "react-redux";

export default function ShareDialog({ isOpen, onClose, file }) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [shareInfo, setShareInfo] = useState(null);
  const [shareType, setShareType] = useState("private");
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("users"); // "users" or "link"
  const [comment, setComment] = useState("");
  const [sharePassword, setSharePassword] = useState("");
  const [passwordHint, setPasswordHint] = useState("");
  const [hasExistingPassword, setHasExistingPassword] = useState(false);
  const [isPasswordModified, setIsPasswordModified] = useState(false);
  const [showPasswordSettings, setShowPasswordSettings] = useState(false);
  const dispatch = useDispatch();

  const fallbackCopyTextToClipboard = (text) => {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;

      // Avoid scrolling to bottom
      textArea.style.top = "0";
      textArea.style.left = "0";
      textArea.style.position = "fixed";
      textArea.style.opacity = "0";

      document.body.appendChild(textArea);
      textArea.focus();
      textArea.select();

      const successful = document.execCommand("copy");
      document.body.removeChild(textArea);
      return successful;
    } catch (err) {
      console.error("Fallback: Oops, unable to copy", err);
      return false;
    }
  };

  // Load existing share info when dialog opens
  useEffect(() => {
    if (isOpen && file) {
      loadShareInfo();
    }
  }, [isOpen, file]);

  const getStorageType = () => {
    if (file.is_organization || file.organization) return "organization";
    if (file.is_family || file.family || file.family_id) return "family";
    return "personal";
  };

  const getService = () => {
    const type = getStorageType();
    if (type === "organization") return organizationService;
    if (type === "family") return familyService;
    return fileService;
  };

  const isFolder =
    file.total_files !== undefined ||
    file.total_folders !== undefined ||
    file.is_folder;

  const loadShareInfo = async () => {
    try {
      const service = getService();
      let result;

      if (getStorageType() === "organization") {
        result = isFolder
          ? await service.getFolderShareInfo(file.id)
          : await service.getFileShareInfo(file.id);
      } else if (getStorageType() === "family") {
        result = isFolder
          ? await service.getFolderShareInfo(file.id)
          : await service.getFileShareInfo(file.id);
      } else {
        result = await service.getFileShareInfo(file.id);
      }

      if (result.success && result.share) {
        setShareInfo(result.share);
        setShareType(result.share.share_type);
        setSelectedUsers(result.share.shared_with || []);
        setComment(result.share.comment);
        setPasswordHint(result.share.password_hint || "");
        setHasExistingPassword(result.share.has_password || false);
        setSharePassword("");
        setIsPasswordModified(false);
      } else {
        setShareInfo(null);
        setShareType("private");
        setSelectedUsers([]);
      }
    } catch (error) {
      // Silently handle share info loading errors
    }
  };

  // Debounced user search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        try {
          const result = await fileService.searchUsers(searchQuery);
          if (result.success) {
            // Filter out already selected users
            const filtered = result.users.filter(
              (user) => !selectedUsers.find((u) => u.id === user.id),
            );
            setSearchResults(filtered);
          }
        } catch (error) {
          console.error("Error searching users:", error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedUsers]);

  useEffect(() => {
    console.log(shareInfo, "shareInfo");
  }, [shareInfo]);

  const handleSelectUser = (user) => {
    setSelectedUsers([...selectedUsers, user]);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleRemoveUser = async (userId) => {
    // If already shared, remove from backend
    if (shareInfo) {
      try {
        const service = getService();
        if (getStorageType() === "organization") {
          isFolder
            ? await service.removeAccessFromFolderShare(file.id, userId)
            : await service.removeAccessFromFileShare(file.id, userId);
        } else if (getStorageType() === "family") {
          isFolder
            ? await service.removeUserFromFolderShare(file.id, userId)
            : await service.removeUserFromFileShare(file.id, userId);
        } else {
          await service.removeUserFromShare(file.id, userId);
        }
      } catch (error) {
        console.error("Error removing user:", error);
      }
    }
    const updatedUsers = selectedUsers.filter((u) => u.id !== userId);
    setSelectedUsers(updatedUsers);
    if (updatedUsers.length === 0) {
      setComment("");
    }
  };

  const handleShare = async () => {
    setIsLoading(true);
    try {
      const userIds = selectedUsers.map((u) => u.id);

      let encryptedKeys = {};
      if (file.is_encrypted && shareType === "private") {
        const storageType = getStorageType();
        console.log(
          `ShareDialog: File is encrypted, preparation for E2E sharing (${storageType})...`,
        );

        for (const user of selectedUsers) {
          if (user.e2e_enabled && user.public_key) {
            try {
              // Determine scope based on storage type
              let scope = "personal";
              if (storageType === "organization") scope = "organization";
              else if (storageType === "family") scope = "family";

              const encryptedKey =
                await e2eCrypto.encryptSessionKeyForRecipient(
                  scope,
                  user.public_key,
                );
              encryptedKeys[user.id] = encryptedKey;
            } catch (err) {
              console.error(`Error encrypting key for user ${user.id}:`, err);
            }
          }
        }
      }

      const service = getService();
      let result;

      // Handle E2E encryption key for public links
      let shareEncryptionKey = "";
      if (file.is_encrypted && shareType === "public") {
        shareEncryptionKey = await e2eCrypto.generateRawKey();
        console.log("Generated new E2E key for public share");
      }

      if (getStorageType() === "organization") {
        if (isFolder) {
          result = await service.shareFolder(
            file.id,
            shareType,
            userIds,
            [], // groups
            [], // orgs
            comment,
            sharePassword,
            passwordHint,
            shareEncryptionKey,
          );
        } else {
          result = await service.shareFile(
            file.id,
            shareType,
            userIds,
            [], // groups
            [], // orgs
            comment,
            sharePassword,
            passwordHint,
            shareEncryptionKey,
            encryptedKeys,
          );
        }
      } else if (getStorageType() === "family") {
        if (isFolder) {
          result = await service.shareFolder(
            file.id,
            userIds,
            shareType,
            true, // includeSubfolders
            sharePassword,
            passwordHint,
            shareEncryptionKey,
          );
        } else {
          result = await service.shareFile(
            file.id,
            userIds,
            shareType,
            sharePassword,
            passwordHint,
            shareEncryptionKey,
            encryptedKeys, // passed as recipientKeys in service
          );
        }
      } else {
        result = await service.shareFile(
          file.id,
          shareType,
          userIds,
          comment,
          sharePassword,
          passwordHint,
          shareEncryptionKey,
          encryptedKeys,
        );
      }
      
      const isSuccess = result && (result.success || result.id || result.uuid);
      
      if (isSuccess) {
        const shareData = result.share || result;
        setShareInfo(shareData);
        dispatch(
          showToast({
            message: "File shared successfully",
            type: "success",
          }),
        );
        setComment(shareData.comment || "");
        handleClose();
      } else {
        throw new Error(result?.message || "Failed to share file");
      }
    } catch (error) {
      console.error("Error sharing file:", error);
      dispatch(
        showToast({
          message: "Failed to share file",
          type: "error",
        }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateShareType = async (newType) => {
    setShareType(newType);
    if (shareInfo) {
      try {
        const service = getService();
        if (getStorageType() === "organization") {
          isFolder
            ? await service.updateFolderShare(file.id, newType)
            : await service.updateFileShare(file.id, newType);
        } else if (getStorageType() === "family") {
          isFolder
            ? await service.updateFolderShare(file.id, newType)
            : await service.updateFileShare(file.id, newType);
        } else {
          await service.updateShare(file.id, newType);
        }
        setShareInfo({ ...shareInfo, share_type: newType });
      } catch (error) {
        console.error("Error updating share type:", error);
      }
    }
  };

  // const handleCopyLink = async () => {
  //   if (!shareInfo) {
  //     // Create share first
  //     setIsLoading(true);
  //     try {
  //       const result = await fileService.shareFile(file.id, shareType, []);
  //       if (result.success) {
  //         setShareInfo(result.share);
  //         const shareUrl = `${window.location.origin}${result.share.share_url}`;
  //         await navigator.clipboard.writeText(shareUrl);
  //         setIsCopied(true);
  //         setTimeout(() => setIsCopied(false), 2000);
  //       }
  //     } catch (error) {
  //       console.error("Error creating share:", error);
  //     } finally {
  //       setIsLoading(false);
  //     }
  //   } else {
  //     const shareUrl = `${window.location.origin}${shareInfo.share_url}`;
  //     await navigator.clipboard.writeText(shareUrl);
  //     setIsCopied(true);
  //     setTimeout(() => setIsCopied(false), 2000);
  //   }
  // };

  const handleCopyLink = async () => {
    if (shareType === "private" && selectedUsers.length === 0) {
      dispatch(
        showToast({
          message: "Select at least one user for private sharing",
          type: "error",
        }),
      );
      return;
    }

    setIsLoading(true);

    try {
      const userIds =
        shareType === "private" ? selectedUsers.map((u) => u.id) : [];

      const storageType = getStorageType();
      const service = getService();
      let result;

      if (storageType === "organization") {
        if (isFolder) {
          result = await service.shareFolder(
            file.id,
            shareType, // shareType
            userIds,
            [], // groups
            [], // orgs
            comment,
            sharePassword,
            passwordHint,
            "", // shareEncryptionKey
          );
        } else {
          result = await service.shareFile(
            file.id,
            shareType,
            userIds,
            [], // groups
            [], // orgs
            comment,
            sharePassword,
            passwordHint,
            "", // shareEncryptionKey
          );
        }
      } else if (storageType === "family") {
        if (isFolder) {
          result = await service.shareFolder(
            file.id,
            userIds,
            shareType,
            true, // includeSubfolders
            sharePassword,
            passwordHint,
            "", // shareEncryptionKey
          );
        } else {
          result = await service.shareFile(
            file.id,
            userIds,
            shareType,
            sharePassword,
            passwordHint,
            "", // shareEncryptionKey
          );
        }
      } else {
        // Personal storage (fileService) expects shareType as 2nd param
        result = await service.shareFile(
          file.id,
          shareType,
          userIds,
          comment, // comment
          sharePassword,
          passwordHint,
        );
      }

      const isSuccess = result && (result.success || result.id || result.uuid);

      if (!isSuccess) {
        throw new Error(result?.message || "Failed to create share");
      }

      const shareData = result.share || result;
      setShareInfo(shareData);

      let shareUrl = `${window.location.origin}${shareData.share_url}`;

      // Append encryption key to fragment for public encrypted files
      if (
        file.is_encrypted &&
        shareType === "public" &&
        shareData.share_encryption_key
      ) {
        shareUrl += `#${shareData.share_encryption_key}`;
      }

      const copyToClipboard = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
          try {
            await navigator.clipboard.writeText(text);
            return true;
          } catch (err) {
            console.error("Clipboard API failed, trying fallback:", err);
            return fallbackCopyTextToClipboard(text);
          }
        } else {
          return fallbackCopyTextToClipboard(text);
        }
      };

      await copyToClipboard(shareUrl);

      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (error) {
      console.error("Error creating share:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to generate link",
          type: "error",
        }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveShare = async () => {
    if (shareInfo) {
      try {
        const service = getService();
        if (getStorageType() === "organization") {
          isFolder
            ? await service.removeFolderShare(file.id)
            : await service.removeFileShare(file.id);
        } else if (getStorageType() === "family") {
          isFolder
            ? await service.removeFolderShare(file.id)
            : await service.removeFileShare(file.id);
        } else {
          await service.removeShare(file.id);
        }
        setShareInfo(null);
        setSelectedUsers([]);
        onClose();
      } catch (error) {
        console.error("Error removing share:", error);
      }
    }
  };

  const handleClose = () => {
    setSearchQuery("");
    setSearchResults([]);
    setComment("");
    onClose();
  };

  if (!file) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose} modal={true}>
      <DialogContent
        className="sm:max-w-md bg-card border-none z-9999"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users size={20} />
            Share &ldquo;{file.name}&rdquo;
          </DialogTitle>
        </DialogHeader>

        {/* Tabs */}
        <div className="flex border-b border-gray-200 dark:border-gray-700">
          <button
            className={`flex-1 py-2 px-4 text-sm font-medium ${
              activeTab === "users"
                ? "border-b-2 border-blue-500 text-blue-500"
                : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
            onClick={() => setActiveTab("users")}
          >
            <UserPlus size={16} className="inline mr-2" />
            Share with people
          </button>
          <button
            className={`flex-1 py-2 px-4 text-sm font-medium ${
              activeTab === "link"
                ? "border-b-2 border-blue-500 text-blue-500"
                : "text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
            }`}
            onClick={() => setActiveTab("link")}
          >
            <Link2 size={16} className="inline mr-2" />
            Get link
          </button>
        </div>

        {activeTab === "users" && (
          <div className="space-y-4">
            {/* User search input */}
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <Input
                placeholder="Search by email or name..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="pl-10 bg-sidebar border-none"
              />
              {isSearching && (
                <Loader2
                  size={16}
                  className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-gray-400"
                />
              )}
            </div>

            {/* Search results dropdown */}
            {searchResults.length > 0 && (
              <div className="bg-sidebar rounded-lg border border-gray-200 dark:border-gray-700 max-h-40 overflow-y-auto">
                {searchResults.map((user) => (
                  <button
                    key={user.id}
                    className="w-full px-4 py-2 text-left hover:bg-secondary-background/40 cursor-pointer flex items-center gap-3"
                    onClick={() => handleSelectUser(user)}
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm">
                      {user?.first_name?.[0] || user?.email?.[0]?.toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {user?.full_name || user?.email}
                      </p>
                      <p className="text-xs text-gray-500">{user?.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Selected users */}
            {selectedUsers.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-gray-500">Sharing with:</p>
                <div className="flex flex-wrap gap-2">
                  {selectedUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center gap-2 bg-sidebar rounded-full px-3 py-1"
                      title={user.email}
                    >
                      <span className="text-sm">
                        {user?.full_name || user?.email}
                      </span>
                      <button
                        onClick={() => handleRemoveUser(user.id)}
                        className="text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                </div>
              </div>
            )}

            <div>
              <label htmlFor="comment" className="text-sm text-gray-500 mb-2">
                Add a comment
              </label>
              <textarea
                name="comment"
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment"
                className="w-full p-2 rounded-lg border border-border focus:outline-none focus-visible:ring-0"
              ></textarea>
            </div>

            {/* Password Settings */}
            <div className="border-t border-border pt-4 mt-2">
              <button
                type="button"
                onClick={() => setShowPasswordSettings(!showPasswordSettings)}
                className="flex items-center justify-between w-full text-sm font-medium text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-2"
              >
                <div className="flex items-center gap-2">
                  <Shield
                    size={16}
                    className={hasExistingPassword || sharePassword ? "text-blue-500" : ""}
                  />
                  <span>Password Protection {(hasExistingPassword || sharePassword) && "(Active)"}</span>
                </div>
                {showPasswordSettings ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </button>

              {showPasswordSettings && (
                <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div>
                    <Input
                      type="password"
                      placeholder="Enter share password"
                      value={sharePassword}
                      onChange={(e) => {
                    setSharePassword(e.target.value);
                    setIsPasswordModified(true);
                  }}
                      className="bg-sidebar border-none text-sm"
                    />
                  </div>
                  <div>
                    <Input
                      placeholder="Password hint (optional)"
                      value={passwordHint}
                      onChange={(e) => setPasswordHint(e.target.value)}
                      className="bg-sidebar border-none text-sm"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Share button */}
            <Button
              onClick={handleShare}
              disabled={isLoading || selectedUsers.length === 0}
              className="w-full bg-button cursor-pointer hover:bg-button/70"
            >
              {isLoading ? (
                <Loader2 size={16} className="animate-spin mr-2" />
              ) : (
                <Users size={16} className="mr-2" />
              )}
              {shareInfo ? "Update sharing" : "Share"}
            </Button>
          </div>
        )}

        {activeTab === "link" && (
          <div className="space-y-4">
            {/* Link access type */}
            <div className="space-y-2">
              <p className="text-sm font-medium">Who can access this link:</p>

              <button
                className={`w-full p-3 rounded-lg border flex items-center gap-3 transition-colors cursor-pointer ${
                  shareType === "public"
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border border-border hover:bg-secondary-background/40"
                }`}
                onClick={() => handleUpdateShareType("public")}
              >
                <Globe
                  size={20}
                  className={
                    shareType === "public" ? "text-blue-500" : "text-gray-400"
                  }
                />
                <div className="text-left">
                  <p className="font-medium">Anyone with the link</p>
                  <p className="text-xs text-gray-500">
                    Anyone on the internet can view and download
                  </p>
                </div>
              </button>

              <button
                className={`w-full p-3 rounded-lg border flex items-center gap-3 transition-colors cursor-pointer ${
                  shareType === "private"
                    ? "border-blue-500 bg-blue-50 dark:bg-blue-900/20"
                    : "border border-border hover:bg-secondary-background/40"
                }`}
                onClick={() => handleUpdateShareType("private")}
              >
                <Lock
                  size={20}
                  className={
                    shareType === "private" ? "text-blue-500" : "text-gray-400"
                  }
                />
                <div className="text-left">
                  <p className="font-medium">Restricted</p>
                  <p className="text-xs text-gray-500">
                    Only people you share with can access
                  </p>
                </div>
              </button>
              {shareType === "private" && (
                <div className="space-y-4 mt-5">
                  {/* User search input */}
                  <div className="relative">
                    <Search
                      size={16}
                      className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
                    />
                    <Input
                      placeholder="Search by email or name..."
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      className="pl-10 bg-sidebar border-none"
                    />
                    {isSearching && (
                      <Loader2
                        size={16}
                        className="absolute right-3 top-1/2 -translate-y-1/2 animate-spin text-gray-400"
                      />
                    )}
                  </div>

                  {/* Search results dropdown */}
                  {searchResults.length > 0 && (
                    <div className="bg-sidebar rounded-lg border border-gray-200 dark:border-gray-700 max-h-40 overflow-y-auto">
                      {searchResults.map((user) => (
                        <button
                          key={user.id}
                          className="w-full px-4 py-2 text-left hover:bg-secondary-background/40 cursor-pointer flex items-center gap-3"
                          onClick={() => handleSelectUser(user)}
                        >
                          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm">
                            {user?.first_name?.[0] ||
                              user?.email?.[0]?.toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {user?.full_name || user?.email}
                            </p>
                            <p className="text-xs text-gray-500">
                              {user?.email}
                            </p>
                          </div>
                        </button>
                      ))}
                    </div>
                  )}

                  {/* Selected users */}
                  {selectedUsers.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-sm text-gray-500">Sharing with:</p>
                      <div className="flex flex-wrap gap-2">
                        {selectedUsers.map((user) => (
                          <div
                            key={user.id}
                            className="flex items-center gap-2 bg-sidebar rounded-full px-3 py-1"
                            title={user.email}
                          >
                            <span className="text-sm">
                              {user?.full_name || user?.email}
                            </span>
                            <button
                              onClick={() => handleRemoveUser(user.id)}
                              className="text-gray-400 hover:text-red-500 cursor-pointer"
                            >
                              <X size={14} />
                            </button>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <div>
              <label htmlFor="comment" className="text-sm text-gray-500 mb-2">
                Add a comment
              </label>
              <textarea
                name="comment"
                id="comment"
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Add a comment"
                className="w-full p-2 rounded-lg border border-border focus:outline-none focus-visible:ring-0"
              ></textarea>
            </div>

            {/* Password Settings */}
            <div className="border-t border-border pt-4 mt-2">
              <button
                type="button"
                onClick={() => setShowPasswordSettings(!showPasswordSettings)}
                className="flex items-center justify-between w-full text-sm font-medium text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-2"
              >
                <div className="flex items-center gap-2">
                  <Shield
                    size={16}
                    className={hasExistingPassword || sharePassword ? "text-blue-500" : ""}
                  />
                  <span>Password Protection {(hasExistingPassword || sharePassword) && "(Active)"}</span>
                </div>
                {showPasswordSettings ? (
                  <ChevronUp size={16} />
                ) : (
                  <ChevronDown size={16} />
                )}
              </button>

              {showPasswordSettings && (
                <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200">
                  <div>
                    <Input
                      type="password"
                      placeholder="Enter share password"
                      value={sharePassword}
                      onChange={(e) => {
                    setSharePassword(e.target.value);
                    setIsPasswordModified(true);
                  }}
                      className="bg-sidebar border-none text-sm"
                    />
                  </div>
                  <div>
                    <Input
                      placeholder="Password hint (optional)"
                      value={passwordHint}
                      onChange={(e) => setPasswordHint(e.target.value)}
                      className="bg-sidebar border-none text-sm"
                    />
                  </div>
                </div>
              )}
            </div>

            {/* Copy link section */}
            <div className="flex gap-2">
              <Input
                readOnly
                value={
                  shareInfo
                    ? `${window.location.origin}${shareInfo.share_url}`
                    : "Click 'Copy link' to generate..."
                }
                className="bg-sidebar border-none text-sm"
              />
              <Button
                onClick={handleCopyLink}
                disabled={isLoading}
                variant="outline"
                className="shrink-0 cursor-pointer"
              >
                {isCopied ? (
                  <>
                    <Check size={16} className="mr-2 text-green-500" />
                    Copied!
                  </>
                ) : (
                  <>
                    <Copy size={16} className="mr-2" />
                    Copy link
                  </>
                )}
              </Button>
            </div>

            {/* Remove sharing */}
            {shareInfo && (
              <button
                onClick={handleRemoveShare}
                className="text-sm text-red-500 hover:text-red-600 cursor-pointer"
              >
                Remove sharing
              </button>
            )}
          </div>
        )}
      </DialogContent>
    </Dialog>
  );
}
