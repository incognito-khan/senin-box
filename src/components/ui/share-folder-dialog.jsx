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
} from "lucide-react";
import { fileService } from "@/lib/fileService";
import { folderService } from "@/lib/folderService";
import { showToast } from "@/store/slices/toastSlice";
import { useAppDispatch } from "@/store/hooks";

export default function FolderShareDialog({ isOpen, onClose, folder }) {
  // console.log(folder, "folder from share dialog");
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
  const dispatch = useAppDispatch();

  // Load existing share info when dialog opens
  useEffect(() => {
    if (isOpen && folder?.id) {
      loadShareInfo();
    }
  }, [isOpen, folder?.id]);

  const loadShareInfo = async () => {
    try {
      console.log("load share info works...");
      if (folder) {
        const result = await folderService.getFolderShareInfo(folder.id);
        console.log(result, "result from load share info");
        if (result.success && result.share) {
          setShareInfo(result.share);
          setShareType(result.share.share_type);
          setSelectedUsers(result.share.shared_with || []);
          setComment(result.share.comment || "");
        } else {
          setShareInfo(null);
          setShareType("private");
          setSelectedUsers([]);
        }
      }
    } catch (error) {
      // Silently handle share info loading errors
    }
  };

  useEffect(() => {
    console.log(shareInfo, "share info");
    console.log(shareType, "share type");
  }, []);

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

  const handleSelectUser = (user) => {
    setSelectedUsers([...selectedUsers, user]);
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleRemoveUser = async (userId) => {
    // If already shared, remove from backend
    if (shareInfo) {
      try {
        await folderService.removeUserFromFolderShare(folder.id, userId);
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
      const result = await folderService.shareFolder(
        folder.id,
        shareType,
        userIds,
        comment,
      );
      if (result.success) {
        setShareInfo(result.share);
        setComment(result.share.comment);
        dispatch(
          showToast({
            message: "Folder shared successfully",
            type: "success",
          }),
        );
        handleClose();
      }
    } catch (error) {
      console.error("Error sharing file:", error);
      alert("Failed to share file");
    } finally {
      setIsLoading(false);
    }
  };

  const handleUpdateShareType = async (newType) => {
    setShareType(newType);
    if (shareInfo) {
      try {
        await folderService.updateFolderShare(folder.id, newType);
        setShareInfo({ ...shareInfo, share_type: newType });
      } catch (error) {
        console.error("Error updating share type:", error);
      }
    }
  };

  const handleCopyLink = async () => {
    if (shareType === "private" && selectedUsers.length === 0) {
      alert("Select at least one user for private sharing");
      return;
    }

    setIsLoading(true);

    try {
      const userIds =
        shareType === "private" ? selectedUsers.map((u) => u.id) : [];

      const result = await folderService.shareFolder(
        folder.id,
        shareType,
        userIds,
        comment,
      );

      if (!result.success) {
        throw new Error(result.message || "Failed to create share");
      }

      setShareInfo(result.share);

      const shareUrl = `${window.location.origin}${result.share.share_url}`;
      await navigator.clipboard.writeText(shareUrl);

      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
    } catch (error) {
      console.error("Error creating share:", error);
      alert(error.message || "Failed to generate link");
    } finally {
      setIsLoading(false);
    }
  };

  const handleRemoveShare = async () => {
    if (shareInfo) {
      try {
        await folderService.removeFolderShare(folder.id);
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

  if (!folder) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md bg-card border-none">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Users size={20} />
            Share &ldquo;{folder.name}&rdquo;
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
