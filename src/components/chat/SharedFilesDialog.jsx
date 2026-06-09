"use client";

import React, { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Search,
  ExternalLink,
  Trash2,
  Video,
  Play,
  Folder,
} from "lucide-react";
import ContaboImage from "./ContaboImage";
import { deleteMessage } from "@/store/slices/chatSlice";
import { fileService } from "@/lib/fileService";
import { organizationService } from "@/lib/organizationService";
import { showToast } from "@/store/slices/toastSlice";
import FilePreviewDialog, {
  getFileTypeCategory,
  isPreviewSupported,
} from "@/components/ui/file-preview-dialog";

function SharedFilesDialog({ open, onOpenChange, conversationId }) {
  const [files, setFiles] = useState([]);
  const [filteredFiles, setFilteredFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [deletingFileId, setDeletingFileId] = useState(null);
  const [previewFile, setPreviewFile] = useState(null);
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);

  // Get current user and dispatch
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();

  // Get messages from Redux store
  const messages = useAppSelector(
    (state) => state.chat.messages[conversationId]?.messages || [],
  );

  useEffect(() => {
    if (open && conversationId) {
      loadSharedFiles();
    }
  }, [open, conversationId, messages]);

  useEffect(() => {
    // Filter files based on search query
    if (searchQuery.trim()) {
      const filtered = files.filter((file) =>
        file.name.toLowerCase().includes(searchQuery.toLowerCase()),
      );
      setFilteredFiles(filtered);
    } else {
      setFilteredFiles(files);
    }
  }, [files, searchQuery]);

  const loadSharedFiles = () => {
    setIsLoading(true);

    // Extract files from messages
    const sharedFiles = [];

    messages.forEach((message) => {
      if (message.message_type === "file" && message.attachment_name) {
        const fileType = getFileTypeCategory(null, message.attachment_name);
        sharedFiles.push({
          id: message.id,
          name: message.attachment_name,
          type: fileType === "video" ? "video" : "file",
          file_type: fileType, // Store the category for easier lookup
          size: message.attachment_size,
          url: message.attachment_url,
          key: message.attachment_key,
          sender: message.sender,
          created_at: message.created_at,
        });
      }

      // Folder attachments
      if (message.message_type === "folder" && message.attachment_name) {
        sharedFiles.push({
          id: message.id,
          name: message.attachment_name,
          type: "folder",
          size: message.attachment_size,
          url: message.attachment_url,
          key: message.attachment_key,
          sender: message.sender,
          created_at: message.created_at,
        });
      }

      // Image attachments
      if (
        message.message_type === "image" &&
        (message.attachment_url || message.attachment_key)
      ) {
        sharedFiles.push({
          id: message.id,
          name: message.attachment_name || "Shared Image",
          type: "image",
          size: message.attachment_size,
          url: message.attachment_url,
          key: message.attachment_key,
          sender: message.sender,
          created_at: message.created_at,
        });
      }

      // GIF attachments
      if (message.message_type === "gif" && message.attachment_url) {
        sharedFiles.push({
          id: message.id,
          name: message.attachment_name || "Shared GIF",
          type: "gif",
          url: message.attachment_url,
          sender: message.sender,
          created_at: message.created_at,
        });
      }
    });

    // Sort by creation date (newest first)
    sharedFiles.sort((a, b) => new Date(b.created_at) - new Date(a.created_at));

    setFiles(sharedFiles);
    setIsLoading(false);
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    const sizes = ["Bytes", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return Math.round((bytes / Math.pow(1024, i)) * 100) / 100 + " " + sizes[i];
  };

  const getFileIcon = (type) => {
    switch (type) {
      case "folder":
        return <Folder className="w-5 h-5 text-yellow-500" />;
      case "image":
        return <Image className="w-5 h-5 text-blue-500" />;
      case "video":
        return <Video className="w-5 h-5 text-red-500" />;
      case "gif":
        return <Image className="w-5 h-5 text-purple-500" />;
      default:
        return <FileText className="w-5 h-5 text-gray-500" />;
    }
  };

  const handleDownload = (file) => {
    if (file.url) {
      window.open(file.url, "_blank");
    }
  };

  const handleDeleteFile = async (file) => {
    if (!user) return;

    // Check if the current user is the sender of the message
    if (file.sender?.id !== user.id) {
      dispatch(
        showToast({
          message: "You can only delete files you shared",
          type: "error",
        }),
      );
      return;
    }

    setDeletingFileId(file.id);

    try {
      // Delete the file from storage (if it's a personal file)
      if (file.type === "file" || file.type === "image") {
        // Try to delete from personal files first
        try {
          await fileService.deleteFile(file.id);
        } catch (personalFileError) {
          // If it's not a personal file, try organization file
          try {
            await organizationService.deleteFile(file.id);
          } catch (orgFileError) {
            console.warn("Could not delete file from storage:", orgFileError);
          }
        }
      }

      // Delete the message from chat
      await dispatch(
        deleteMessage({ messageId: file.id, mode: "everyone" }),
      ).unwrap();

      // Remove from local files list
      setFiles((prevFiles) => prevFiles.filter((f) => f.id !== file.id));
      setFilteredFiles((prevFiles) =>
        prevFiles.filter((f) => f.id !== file.id),
      );

      dispatch(
        showToast({
          message: "File deleted from chat and storage",
          type: "success",
        }),
      );
    } catch (error) {
      console.error("Failed to delete file:", error);
      dispatch(
        showToast({
          message: "Failed to delete file",
          type: "error",
        }),
      );
    } finally {
      setDeletingFileId(null);
    }
  };

  const isFileOwnedByCurrentUser = (file) => {
    return user && file.sender?.id === user.id;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl w-[95vw] sm:w-full max-h-[90vh] md:max-h-[80vh] overflow-hidden p-4 md:p-6">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2 text-base md:text-lg">
            <Folder className="w-4 h-4 md:w-5 md:h-5 text-yellow-500" />
            Shared Files
          </DialogTitle>
        </DialogHeader>

        {/* Search */}
        <div className="relative mt-2">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search files..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 md:h-10 text-sm md:text-base"
          />
        </div>

        {/* Files List */}
        <div className="flex-1 overflow-y-auto max-h-96">
          {isLoading ? (
            <div className="flex items-center justify-center py-8">
              <div className="w-6 h-6 border-2 border-button/30 border-t-button rounded-full animate-spin" />
            </div>
          ) : filteredFiles.length === 0 ? (
            <div className="text-center py-8 text-muted-foreground">
              {searchQuery
                ? "No files found matching your search"
                : "No shared files in this conversation"}
            </div>
          ) : (
            <div className="space-y-2">
              {filteredFiles.map((file) => (
                <div
                  key={file.id}
                  className="flex items-center gap-3 p-3 rounded-lg border border-border/50 hover:bg-secondary/50 transition-colors"
                >
                  {getFileIcon(file.type)}

                  <div className="flex-1 min-w-0">
                    <p className="font-medium truncate">{file.name}</p>
                    <p className="text-sm text-muted-foreground">
                      Shared by{" "}
                      {file.sender?.first_name ||
                        file.sender?.email ||
                        "Unknown"}{" "}
                      • {formatFileSize(file.size)}
                    </p>
                  </div>

                  {file.type === "image" && file.key && (
                    <div className="w-12 h-12 rounded overflow-hidden shrink-0">
                      <ContaboImage
                        src={file.key}
                        alt={file.name}
                        className="w-full h-full object-cover"
                      />
                    </div>
                  )}

                  <div className="flex gap-1 shrink-0">
                    {isPreviewSupported(
                      getFileTypeCategory(null, file.name),
                    ) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => {
                          setPreviewFile(file);
                          setIsPreviewDialogOpen(true);
                        }}
                        className="w-8 h-8 text-button"
                      >
                        {file.type === "video" ? (
                          <Play className="w-4 h-4" />
                        ) : (
                          <ExternalLink className="w-4 h-4" />
                        )}
                      </Button>
                    )}

                    <Button
                      variant="ghost"
                      size="icon"
                      onClick={() => handleDownload(file)}
                      className="w-8 h-8"
                    >
                      <Download className="w-4 h-4" />
                    </Button>

                    {isFileOwnedByCurrentUser(file) && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => handleDeleteFile(file)}
                        disabled={deletingFileId === file.id}
                        className="w-8 h-8 text-red-500 hover:text-red-700 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {previewFile && (
          <FilePreviewDialog
            isOpen={isPreviewDialogOpen}
            onClose={() => {
              setIsPreviewDialogOpen(false);
              setPreviewFile(null);
            }}
            file={previewFile}
            files={filteredFiles.filter((f) =>
              isPreviewSupported(getFileTypeCategory(null, f.name)),
            )}
            onNavigate={(newFile) => setPreviewFile(newFile)}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

export default SharedFilesDialog;
