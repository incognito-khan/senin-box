"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { File } from "lucide-react";
import CommentViewCard from "./comment-view-card";

export default function FileInfoCard({
  isOpen,
  onClose,
  file,
  isOrgFile = false,
  isFamilyFile = false,
}) {
  const [isCommentViewOpen, setIsCommentViewOpen] = useState(false);

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    const now = new Date();
    const diffTime = Math.abs(now - date);
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 1) return "Today";
    if (diffDays === 2) return "Yesterday";
    if (diffDays <= 7) return `${diffDays - 1} days ago`;
    return date.toLocaleDateString();
  };

  const getReadableFileType = (mimeType) => {
    if (!mimeType) return "Unknown";

    if (mimeType.startsWith("image/")) return "Image";
    if (mimeType.startsWith("video/")) return "Video";
    if (mimeType.startsWith("audio/")) return "Audio";

    if (mimeType === "application/x-msdownload") {
      return "Executable File";
    }

    if (mimeType === "application/pdf" || mimeType.startsWith("text/")) {
      return "Text";
    }

    if (
      mimeType === "application/zip" ||
      mimeType === "application/x-zip-compressed" ||
      mimeType === "application/x-rar-compressed" ||
      mimeType === "application/x-7z-compressed"
    ) {
      return "Archive";
    }

    if (
      mimeType === "application/msword" ||
      mimeType ===
        "application/vnd.openxmlformats-officedocument.wordprocessingml.document"
    ) {
      return "Document";
    }

    if (
      mimeType === "application/vnd.ms-excel" ||
      mimeType ===
        "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
    ) {
      return "Spreadsheet";
    }

    if (
      mimeType === "application/vnd.ms-powerpoint" ||
      mimeType ===
        "application/vnd.openxmlformats-officedocument.presentationml.presentation"
    ) {
      return "Presentation";
    }

    return "File";
  };

  const MAX_CHARS = 30;

  return (
    <>
      <Dialog
        open={isOpen}
        onOpenChange={onClose}
        onClick={(e) => e.stopPropagation()}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <DialogContent className="sm:max-w-md bg-card border-none">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <File size={20} />
              Details &ldquo;{file.name}&rdquo;
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-5 mt-6">
            <div className="flex items-center justify-between">
              <h3>File Name</h3>
              <h3>{file.name}</h3>
            </div>
            <div className="flex items-center justify-between">
              <h3>File Size</h3>
              <h3>{file.file_size_display}</h3>
            </div>
            <div className="flex items-center justify-between">
              <h3>File Type</h3>
              <h3>{getReadableFileType(file.file_type)}</h3>
            </div>
            {isOrgFile || isFamilyFile ? (
              <div className="flex items-center justify-between">
                <h3>Uploaded By</h3>
                <h3>{file?.uploaded_by_name}</h3>
              </div>
            ) : (
              <div className="flex items-center justify-between">
                <h3>Owner</h3>
                <h3>
                  {file.is_shared === false ? "ME" : file.shared_by?.full_name}
                </h3>
              </div>
            )}

            {file.is_shared !== false && !isOrgFile && (
              <div className="flex items-center justify-between">
                <h3>Shared At</h3>
                <h3>{formatDate(file.share_info?.shared_at)}</h3>
              </div>
            )}
            {file.comment && (
              <div className="flex items-center justify-between">
                <h3>Comment</h3>
                <h3>
                  {file.comment.length > MAX_CHARS ? (
                    <>
                      {file.comment.slice(0, MAX_CHARS)}...
                      <span
                        className="ml-1 text-teal-500 cursor-pointer hover:underline"
                        onClick={() => setIsCommentViewOpen(true)}
                      >
                        View
                      </span>
                    </>
                  ) : (
                    file.comment
                  )}
                </h3>
              </div>
            )}
            <div className="flex items-center justify-between">
              <h3>Created At</h3>
              <h3>{formatDate(file.created_at)}</h3>
            </div>
            <div className="flex items-center justify-between">
              <h3>Last Updated At</h3>
              <h3>{formatDate(file.updated_at)}</h3>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <CommentViewCard
        isOpen={isCommentViewOpen}
        onClose={() => setIsCommentViewOpen(false)}
        comment={file.comment}
        name={file.name}
      />
    </>
  );
}
