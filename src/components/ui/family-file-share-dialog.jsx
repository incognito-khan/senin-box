"use client";

import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  X,
  Search,
  Users,
  Loader2,
  UserPlus,
  Link2,
  Copy,
  Check,
  Globe,
  Lock,
  Shield,
  ChevronDown,
  ChevronUp,
} from "lucide-react";
import { familyService } from "@/lib/familyService";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { e2eCrypto } from "@/lib/e2eCrypto";

export default function FamilyFileShareDialog({
  isOpen,
  onClose,
  file,
  fetchShareInfo,
}) {
  const [activeTab, setActiveTab] = useState("users");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [shareInfo, setShareInfo] = useState(null);
  const [shareType, setShareType] = useState("private");
  const [isLoading, setIsLoading] = useState(false);
  const [isSearching, setIsSearching] = useState(false);
  const [isCopied, setIsCopied] = useState(false);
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
    if (isOpen && file?.id) {
      loadShareInfo();
    }
  }, [isOpen, file?.id]);

  const loadShareInfo = async () => {
    try {
      if (file) {
        const result = await familyService.getFileShareInfo(file.id);
        if (result.success && result.share) {
          setShareInfo(result.share);
          setShareType(result.share.share_type);
          setSelectedUsers(result.share.shared_with_users || []);
        } else {
          setShareInfo(null);
          setShareType("private");
          setSelectedUsers([]);
        }
      }
    } catch (error) {
      console.error("Error loading share info:", error);
    }
  };

  // Debounced user search
  useEffect(() => {
    const timer = setTimeout(async () => {
      if (searchQuery.length >= 2) {
        setIsSearching(true);
        try {
          const results = await familyService.searchMembers(searchQuery);
          const filteredResults = results.filter(
            (u) => !selectedUsers.find((su) => su.id === u.id),
          );
          setSearchResults(filteredResults);
        } catch (error) {
          console.error("Error searching members:", error);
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
    if (shareInfo) {
      try {
        await familyService.removeUserFromFileShare(file.id, userId);
        dispatch(
          showToast({ message: "Member removed from share", type: "success" }),
        );
        loadShareInfo();
      } catch (error) {
        console.error("Error removing user:", error);
        dispatch(
          showToast({ message: "Failed to remove member", type: "error" }),
        );
      }
    } else {
      setSelectedUsers(selectedUsers.filter((u) => u.id !== userId));
    }
  };

  const handleStopSharing = async () => {
    setIsLoading(true);
    try {
      await familyService.removeFileShare(file.id);
      dispatch(showToast({ message: "File sharing stopped", type: "success" }));
      if (fetchShareInfo) fetchShareInfo();
      handleClose();
    } catch (error) {
      console.error("Error stopping share:", error);
      dispatch(showToast({ message: "Failed to stop sharing", type: "error" }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleShare = async () => {
    setIsLoading(true);
    try {
      const userIds = selectedUsers.map((u) => u.id);
      await familyService.shareFile(
        file.id,
        userIds,
        shareType,
        sharePassword,
        passwordHint,
      );

      dispatch(
        showToast({
          message: "File share updated successfully",
          type: "success",
        }),
      );
      if (fetchShareInfo) fetchShareInfo();
      handleClose();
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
    setIsLoading(true);
    try {
      await familyService.updateFileShare(
        file.id,
        newType,
        sharePassword,
        passwordHint,
      );
      setShareType(newType);
      loadShareInfo();
      dispatch(
        showToast({ message: "Share settings updated", type: "success" }),
      );
    } catch (error) {
      console.error("Error updating share type:", error);
      dispatch(
        showToast({
          message: "Failed to update share settings",
          type: "error",
        }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleCopyLink = async () => {
    setIsLoading(true);
    try {
      const userIds = selectedUsers.map((u) => u.id);
      
      let shareEncryptionKey = "";
      if (file.is_encrypted && shareType === "public") {
        shareEncryptionKey = await e2eCrypto.generateRawKey();
      }

      const result = await familyService.shareFile(
        file.id,
        userIds,
        shareType,
        sharePassword,
        passwordHint,
        shareEncryptionKey,
        {} // recipientKeys/encryptedKeys
      );

      const isSuccess = result && (result.success || result.id || result.uuid);

      if (isSuccess) {
        const shareData = result.share || result;
        setShareInfo(shareData);
        let shareUrl = `${window.location.origin}${shareData.share_url}`;

        if (file.is_encrypted && shareType === "public" && shareData.share_encryption_key) {
          if (!shareUrl.includes("#")) {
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
        dispatch(showToast({ message: "Link copied to clipboard", type: "success" }));
      }
    } catch (error) {
      console.error("Error copying link:", error);
      dispatch(showToast({ message: "Failed to generate link", type: "error" }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleClose = () => {
    setSearchQuery("");
    setSearchResults([]);
    setActiveTab("users");
    onClose();
  };

  if (!file) return null;

  return (
    <Dialog open={isOpen} onOpenChange={handleClose}>
      <DialogContent className="sm:max-w-md bg-card border-none">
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

        {activeTab === "users" ? (
          <div className="space-y-4 pt-4">
            <div className="relative">
              <Search
                size={16}
                className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400"
              />
              <Input
                placeholder="Search family members..."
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

            {searchResults.length > 0 && (
              <div className="bg-sidebar rounded-lg border border-border max-h-40 overflow-y-auto">
                {searchResults.map((user) => (
                  <button
                    key={user.id}
                    className="w-full px-4 py-2 text-left hover:bg-secondary/50 cursor-pointer flex items-center gap-3"
                    onClick={() => handleSelectUser(user)}
                  >
                    <div className="w-8 h-8 rounded-full bg-blue-500 flex items-center justify-center text-white text-xs">
                      {user.first_name?.[0] || user.email[0].toUpperCase()}
                    </div>
                    <div>
                      <p className="text-sm font-medium">
                        {user.full_name || user.email}
                      </p>
                      <p className="text-xs text-gray-500">{user.email}</p>
                    </div>
                  </button>
                ))}
              </div>
            )}
            {selectedUsers.length > 0 && (
              <div className="space-y-2">
                <p className="text-sm text-gray-500">Selected members:</p>
                <div className="flex flex-wrap gap-2">
                  {selectedUsers.map((user) => (
                    <div
                      key={user.id}
                      className="flex items-center gap-2 bg-sidebar rounded-full px-3 py-1 border border-border"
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

            <div className="flex gap-2">
              {shareInfo && (
                <Button
                  variant="outline"
                  onClick={handleStopSharing}
                  disabled={isLoading}
                  className="flex-1 bg-transparent border-red-500/50 text-red-500 hover:bg-red-500/10"
                >
                  Stop sharing
                </Button>
              )}
              <Button
                onClick={handleShare}
                disabled={
                  isLoading || (!shareInfo && selectedUsers.length === 0)
                }
                className={`${shareInfo ? "flex-1" : "w-full"} bg-button hover:bg-button/90 text-white`}
              >
                {isLoading ? (
                  <Loader2 size={16} className="animate-spin mr-2" />
                ) : (
                  <UserPlus size={16} className="mr-2" />
                )}
                {shareInfo ? "Update sharing" : "Share file"}
              </Button>
            </div>
          </div>
        ) : (
          <div className="space-y-4 pt-4">
            <div className="flex items-center justify-between p-4 bg-sidebar rounded-lg border border-border">
              <div className="flex items-center gap-3">
                <div
                  className={`p-2 rounded-full ${shareType === "public" ? "bg-green-100 text-green-600" : "bg-gray-100 text-gray-600 dark:bg-gray-800"}`}
                >
                  {shareType === "public" ? (
                    <Globe size={20} />
                  ) : (
                    <Lock size={20} />
                  )}
                </div>
                <div>
                  <p className="text-sm font-medium">Link Access</p>
                  <p className="text-xs text-gray-500">
                    {shareType === "public"
                      ? "Anyone with the link can view"
                      : "Only shared members can view"}
                  </p>
                </div>
              </div>
              <select
                value={shareType}
                onChange={(e) => handleUpdateShareType(e.target.value)}
                disabled={isLoading}
                className="bg-transparent text-sm font-medium focus:outline-none cursor-pointer"
              >
                <option value="private">Private</option>
                <option value="public">Anyone with link</option>
              </select>
            </div>

            {shareType === "public" && shareInfo?.share_key && (
              <div className="flex gap-2 items-center w-full min-w-0">
                <Input
                  readOnly
                  value={`${window.location.origin}${shareInfo.share_url}`}
                  className="flex-1 bg-sidebar border-border text-sm min-w-0 text-gray-500 italic"
                />
                <Button
                  onClick={handleCopyLink}
                  variant="outline"
                  size="sm"
                  className="shrink-0"
                >
                  {isCopied ? (
                    <Check size={16} className="text-green-500" />
                  ) : (
                    <Copy size={16} />
                  )}
                </Button>
              </div>
            )}

            {shareType === "public" && !shareInfo && (
              <p className="text-xs text-amber-500 text-center animate-pulse">
                Generating public link...
              </p>
            )}

            {shareType === "private" && (
              <p className="text-xs text-gray-500 text-center">
                Access is restricted to specific family members.
              </p>
            )}
          </div>
        )}
        {/* Password Settings */}
        <div className="border-t border-border pt-4 mt-2">
          <button
            type="button"
            onClick={() => setShowPasswordSettings(!showPasswordSettings)}
            className="flex items-center justify-between w-full text-sm font-medium text-gray-500 hover:text-gray-700 dark:hover:text-gray-300 mb-2 focus:outline-none focus-visible:ring-0 px-4"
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
            <div className="space-y-3 animate-in fade-in slide-in-from-top-2 duration-200 px-4 pb-4">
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
