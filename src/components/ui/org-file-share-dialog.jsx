"use client";

import React, { useState, useEffect } from "react";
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
import { Users as HiOutlineUserGroup } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";

import { fileService } from "@/lib/fileService";
import { organizationService } from "@/lib/organizationService";
import { Shield, ChevronDown, ChevronUp } from "lucide-react";

export default function OrgFileShareDialog({
  isOpen,
  onClose,
  file,
  fetchShareInfo,
}) {
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [selectedGroups, setSelectedGroups] = useState([]);
  const [selectedOrganizations, setSelectedOrganizations] = useState([]);
  const [shareInfo, setShareInfo] = useState(null);
  const [shareType, setShareType] = useState("private");
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
  const [activeTab, setActiveTab] = useState("users"); // "users" or "link"
  const [groups, setGroups] = useState([]);
  const [comment, setComment] = useState("");
  const [sharePassword, setSharePassword] = useState("");
  const [passwordHint, setPasswordHint] = useState("");
  const [hasExistingPassword, setHasExistingPassword] = useState(false);
  const [isPasswordModified, setIsPasswordModified] = useState(false);
  const [showPasswordSettings, setShowPasswordSettings] = useState(false);
  const dispatch = useAppDispatch();

  const fallbackCopyTextToClipboard = (text) => {
    try {
      const textArea = document.createElement("textarea");
      textArea.value = text;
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

  const loadShareInfo = async () => {
    try {
      const result = await organizationService.getFileShareInfo(file.id);
      if (result.success && result.share) {
        setShareInfo(result.share);
        setShareType(result.share.share_type);
        setSelectedUsers(result.share.shared_with || []);
        setSelectedGroups(result.share.shared_with_groups || []);
        setSelectedOrganizations(result.share.shared_with_organizations || []);
        setComment(result.share.comment);
        setPasswordHint(result.share.password_hint || "");
        setHasExistingPassword(result.share.has_password || false);
        setSharePassword("");
        setIsPasswordModified(false);
      } else {
        setShareInfo(null);
        setShareType("private");
        setSelectedUsers([]);
        setSelectedGroups([]);
        setSelectedOrganizations([]);
        setComment("");
        setPasswordHint("");
        setHasExistingPassword(false);
        setSharePassword("");
        setIsPasswordModified(false);
      }

      // Also load all groups for quick selection
      const groupsResult = await organizationService.getGroups();
      if (groupsResult.success) {
        setGroups(groupsResult.groups);
      }
    } catch (error) {
      // Silently handle share info loading errors
    }
  };

  // Debounced user and group search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        try {
          // Search members
          const memberResult =
            await organizationService.searchMembers(searchQuery);

          let combinedResults = [];
          if (memberResult.success) {
            const filteredUsers = memberResult.users
              .filter((u) => !selectedUsers.find((su) => su.id === u.id))
              .map((u) => ({ ...u, type: "user" }));
            combinedResults = [...filteredUsers];
          }

          // Search groups locally
          const filteredGroups = groups
            .filter(
              (g) =>
                g.name.toLowerCase().includes(searchQuery.toLowerCase()) &&
                !selectedGroups.find((sg) => sg.id === g.id),
            )
            .map((g) => ({ ...g, type: "group" }));

          setSearchResults([...combinedResults, ...filteredGroups]);
        } catch (error) {
          console.error("Error searching:", error);
        } finally {
          setIsSearching(false);
        }
      } else {
        setSearchResults([]);
      }
    }, 300);

    return () => clearTimeout(timer);
  }, [searchQuery, selectedUsers, selectedGroups, groups]);

  const handleSelectItem = (item) => {
    if (item.type === "user") {
      setSelectedUsers([...selectedUsers, item]);
    } else {
      setSelectedGroups([...selectedGroups, item]);
    }
    setSearchQuery("");
    setSearchResults([]);
  };

  const handleRemoveUser = async (userId) => {
    const result = await organizationService.removeAccessFromFileShare(
      file.id,
      userId,
      null,
    );

    const updatedUsers = setSelectedUsers(
      selectedUsers.filter((u) => u.id !== userId),
    );
    if (updatedUsers?.length === 0 && selectedGroups?.length === 0) {
      setComment("");
    }
    dispatch(
      showToast({ message: "User removed from share", type: "success" }),
    );
    handleClose();
  };

  const handleRemoveGroup = async (groupId) => {
    const result = await organizationService.removeAccessFromFileShare(
      file.id,
      null,
      groupId,
    );
    const updatedGroups = setSelectedGroups(
      selectedGroups.filter((g) => g.id !== groupId),
    );
    if (updatedGroups?.length === 0 && selectedUsers?.length === 0) {
      setComment("");
    }
    dispatch(
      showToast({ message: "Group removed from share", type: "success" }),
    );
    handleClose();
  };

  const handleRemoveOrganization = async (orgId) => {
    const result = await organizationService.removeAccessFromFileShare(
      file.id,
      null,
      null,
      orgId,
    );
    setSelectedOrganizations(
      selectedOrganizations.filter((g) => g.id !== orgId),
    );
    dispatch(
      showToast({
        message: "Organization removed from share",
        type: "success",
      }),
    );
    fetchShareInfo();
    handleClose();
  };

  const handleShare = async () => {
    setIsLoading(true);
    try {
      const userIds = selectedUsers.map((u) => u.id);
      const groupIds = selectedGroups.map((g) => g.id);
      const result = await organizationService.shareFile(
        file.id,
        shareType,
        userIds,
        groupIds,
        null, // organization_ids
        comment,
        isPasswordModified ? sharePassword : undefined,
        passwordHint,
      );

      const isSuccess = result && (result.success || result.id || result.uuid);

      if (isSuccess) {
        const shareData = result.share || result;
        setShareInfo(shareData);
        setComment(shareData.comment || "");
        onClose();
        dispatch(
          showToast({ message: "File shared successfully", type: "success" }),
        );
      } else {
        throw new Error(result?.message || "Failed to share file");
      }
    } catch (error) {
      console.error("Error sharing file:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to share file",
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
        await organizationService.updateFileShare(
          file.id,
          newType,
          isPasswordModified ? sharePassword : undefined,
          passwordHint,
        );
        setShareInfo({ ...shareInfo, share_type: newType });
      } catch (error) {
        console.error("Error updating share type:", error);
      }
    }
  };

  const handleCopyLink = async () => {
    if (shareType === "private" && selectedUsers.length === 0 && selectedGroups.length === 0 && selectedOrganizations.length === 0) {
      dispatch(
        showToast({
          message: "Select at least one user, group, or organization for private sharing",
          type: "error",
        }),
      );
      return;
    }

    let shareUrl = "";

    try {
      setIsLoading(true);
      const userIds =
        shareType === "private" ? selectedUsers.map((u) => u.id) : [];
      const groupIds =
        shareType === "private" ? selectedGroups.map((g) => g.id) : [];
      const organizationIds =
        shareType === "private" ? selectedOrganizations.map((org) => org.id) : [];

      const result = await organizationService.shareFile(
        file.id,
        shareType,
        userIds,
        groupIds,
        organizationIds,
        comment,
        isPasswordModified ? sharePassword : undefined,
        passwordHint,
      );

      const isSuccess = result && (result.success || result.id || result.uuid);

      if (!isSuccess) {
        throw new Error(result?.message || "Failed to create or update share");
      }

      const shareData = result.share || result;
      setShareInfo(shareData);
      shareUrl = `${window.location.origin}${shareData.share_url}`;

      if (file.is_encrypted && shareType === "public" && shareData.share_encryption_key) {
        if (!shareUrl.includes('#')) {
          shareUrl += `#${shareData.share_encryption_key}`;
        }
      }

      const copyToClipboard = async (text) => {
        if (navigator.clipboard && window.isSecureContext) {
          try {
            await navigator.clipboard.writeText(text);
            return true;
          } catch (err) {
            return fallbackCopyTextToClipboard(text);
          }
        } else {
          return fallbackCopyTextToClipboard(text);
        }
      };

      await copyToClipboard(shareUrl);

      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 2000);
      dispatch(
        showToast({
          message: "Link copied to clipboard",
          type: "success",
        }),
      );
    } catch (error) {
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
        await organizationService.removeFileShare(file.id);
        setShareInfo(null);
        setSelectedUsers([]);
        setSelectedGroups([]);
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
                {searchResults.map((item) => (
                  <button
                    key={item.type + item.id}
                    className="w-full px-4 py-2 text-left hover:bg-secondary-background/40 cursor-pointer flex items-center gap-3"
                    onClick={() => handleSelectItem(item)}
                  >
                    <div
                      className={`w-8 h-8 rounded-full flex items-center justify-center text-white text-sm ${item.type === "group" ? "bg-teal-500" : "bg-blue-500"}`}
                    >
                      {item.type === "group" ? (
                        <HiOutlineUserGroup size={16} />
                      ) : (
                        item.first_name?.[0] || item.email[0].toUpperCase()
                      )}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {item.type === "group"
                          ? item.name
                          : item.full_name || item.email}
                      </p>
                      <p className="text-xs text-gray-500">
                        {item.type === "group"
                          ? `${item.member_count} members`
                          : item.email}
                      </p>
                    </div>
                  </button>
                ))}
              </div>
            )}

            {/* Selected users and groups */}
            {(selectedUsers.length > 0 ||
              selectedGroups.length > 0 ||
              selectedOrganizations.length > 0) && (
              <div className="space-y-3">
                <p className="text-sm text-gray-500">Sharing with:</p>
                <div className="flex flex-wrap gap-2">
                  {selectedGroups.map((group) => (
                    <div
                      key={group.id}
                      className="flex items-center gap-2 bg-teal-50 text-teal-700 rounded-full px-3 py-1 border border-teal-100"
                    >
                      <HiOutlineUserGroup size={14} />
                      <span className="text-sm">{group.name}</span>
                      <button
                        onClick={() => handleRemoveGroup(group.id)}
                        className="text-teal-400 hover:text-red-500 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  {selectedUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center gap-2 bg-sidebar rounded-full px-3 py-1 border border-border"
                      title={user.email}
                    >
                      <span className="text-sm">
                        {user.full_name || user.email}
                      </span>
                      <button
                        onClick={() => handleRemoveUser(user.id)}
                        className="text-gray-400 hover:text-red-500 cursor-pointer"
                      >
                        <X size={14} />
                      </button>
                    </div>
                  ))}
                  {selectedOrganizations.map((org) => (
                    <div
                      key={org.id}
                      className="flex items-center gap-2 bg-sidebar rounded-full px-3 py-1 border border-border"
                      title={org.name}
                    >
                      <span className="text-sm">{org.name}</span>
                      <button
                        onClick={() => handleRemoveOrganization(org.id)}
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
              disabled={
                isLoading ||
                (selectedUsers.length === 0 && selectedGroups.length === 0)
              }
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
                          onClick={() => handleSelectItem(user)}
                        >
                          <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-sm">
                            {user.first_name?.[0] ||
                              user.email[0].toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {user.full_name || user.email}
                            </p>
                            <p className="text-xs text-gray-500">
                              {user.email}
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
                              {user.full_name || user.email}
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

            {/* Copy link section */}
            <div className="flex gap-2">
              <Input
                readOnly
                value={
                  shareInfo
                    ? `${window.location.origin}${shareInfo.share_url}`
                    : "Click 'Copy link' to generate..."
                }
                className="bg-sidebar border-none text-sm min-w-0"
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
                className="text-red-500 text-sm hover:underline"
              >
              </button>
            )}
          </div>
        )}
        {/* Password Settings */}
        <div className="border-t border-border pt-4 mt-2">
          <button
            type="button"
            onClick={() => setShowPasswordSettings(!showPasswordSettings)}
            className="flex items-center justify-between w-full text-sm font-medium text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-2 focus:outline-none focus-visible:ring-0"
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
                  className="bg-sidebar border-none text-sm focus-visible:ring-0"
                />
              </div>
              <div>
                <Input
                  placeholder="Password hint (optional)"
                  value={passwordHint}
                  onChange={(e) => setPasswordHint(e.target.value)}
                  className="bg-sidebar border-none text-sm focus-visible:ring-0"
                />
              </div>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

