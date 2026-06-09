"use client";

import React, { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Folder } from "lucide-react";
import CommentViewCard from "./comment-view-card";

export default function FolderInfoCard({ isOpen, onClose, folder }) {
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
              <Folder size={20} />
              Details &ldquo;{folder.name}&rdquo;
            </DialogTitle>
          </DialogHeader>

          <div className="flex flex-col gap-5 mt-6">
            <div className="flex items-center justify-between">
              <h3>File Name</h3>
              <h3>{folder.name}</h3>
            </div>
            <div className="flex items-center justify-between">
              <h3>File Count</h3>
              <h3>{folder.file_count ?? 0}</h3>
            </div>
            <div className="flex items-center justify-between">
              <h3>Folder Count</h3>
              <h3>{folder.subfolder_count ?? 0}</h3>
            </div>
            <div className="flex items-center justify-between">
              <h3>Owner</h3>
              <h3>
                {folder.created_by_name ||
                  (folder.shared_by ? folder.shared_by.full_name : "ME")}
              </h3>
            </div>
            {folder.shared_by ? (
              <>
                <div className="flex items-center justify-between">
                  <h3>Shared At</h3>
                  <h3>{formatDate(folder.share_info?.shared_at)}</h3>
                </div>
                <div className="flex items-center justify-between">
                  <h3>Shared Type</h3>
                  <h3>
                    {folder.share_info?.share_type === "private"
                      ? "PRIVATE"
                      : "PUBLIC"}
                  </h3>
                </div>
              </>
            ) : null}
            {folder.comment && (
              <div className="flex items-center justify-between">
                <h3>Comment</h3>
                <h3>
                  {folder.comment.length > MAX_CHARS ? (
                    <>
                      {folder.comment.slice(0, MAX_CHARS)}...
                      <span
                        className="ml-1 text-teal-500 cursor-pointer hover:underline"
                        onClick={() => setIsCommentViewOpen(true)}
                      >
                        View
                      </span>
                    </>
                  ) : (
                    folder.comment
                  )}
                </h3>
              </div>
            )}
            <div className="flex items-center justify-between">
              <h3>Created At</h3>
              <h3>{formatDate(folder.created_at)}</h3>
            </div>
            <div className="flex items-center justify-between">
              <h3>Last Updated At</h3>
              <h3>{formatDate(folder.updated_at)}</h3>
            </div>
          </div>
        </DialogContent>
      </Dialog>
      <CommentViewCard
        isOpen={isCommentViewOpen}
        onClose={() => setIsCommentViewOpen(false)}
        comment={folder.comment}
        name={folder.name}
      />
    </>
  );
}
