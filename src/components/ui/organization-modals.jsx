"use client";

import React, { memo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Button } from "@/components/ui/button";
import { formatBytes } from "@/lib/utils";
import DuplicateNameDialog from "@/components/ui/duplicate-name-dialog";

const OrganizationModalsComponent = ({
  organization,
  members,
  isStorageOverviewOpen,
  setIsStorageOverviewOpen,
  duplicateFileDialogOpen,
  setDuplicateFileDialogOpen,
  duplicateQueue,
  setDuplicateQueue,
  startBackgroundUpload,
  largeFileDialogOpen,
  setLargeFileDialogOpen,
  largeFileInfo,
  handleLargeFileCancel,
  handleLargeFileContinue,
  pendingLargeFileUpload
}) => {
  if (!organization) return null;

  return (
    <>
      {/* Detailed Storage Overview Dialog */}
      <Dialog
        open={isStorageOverviewOpen}
        onOpenChange={setIsStorageOverviewOpen}
      >
        <DialogContent className="sm:max-w-2xl bg-card">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold">
              Organization Insights
            </DialogTitle>
          </DialogHeader>

          <div className="py-6 space-y-6">
            {/* Top Stats Cards */}
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
              <div className="p-4 bg-teal-50 rounded-xl border border-teal-100">
                <p className="text-xs text-teal-600 dark:text-teal-400 font-semibold uppercase tracking-wider mb-1">
                  Total Folders
                </p>
                <h3 className="text-2xl font-bold text-teal-900">
                  {organization.folder_count || 0}
                </h3>
              </div>
              <div className="p-4 bg-blue-50 rounded-xl border border-blue-100">
                <p className="text-xs text-blue-600 dark:text-blue-400 font-semibold uppercase tracking-wider mb-1">
                  Total Files
                </p>
                <h3 className="text-2xl font-bold text-blue-900">
                  {organization.file_count || 0}
                </h3>
              </div>
              <div className="p-4 bg-purple-50 rounded-xl border border-purple-100">
                <p className="text-xs text-purple-600 dark:text-purple-400 font-semibold uppercase tracking-wider mb-1">
                  Team Members
                </p>
                <h3 className="text-2xl font-bold text-purple-900">
                  {organization.member_count || 0}
                </h3>
              </div>
            </div>

            {/* Storage Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between items-end">
                <h4 className="font-semibold text-foreground">Storage Usage</h4>
                <p className="text-sm font-medium text-gray-500">
                  {formatBytes(organization.total_storage_used)} of{" "}
                  {formatBytes(organization.storage_limit)}
                </p>
              </div>
              <div className="h-4 w-full bg-gray-100 rounded-full overflow-hidden border border-gray-200 dark:border-gray-700">
                <div
                  className={`h-full transition-all duration-500 ${
                    organization.total_storage_used /
                      organization.storage_limit >
                    0.9
                      ? "bg-red-500"
                      : organization.total_storage_used /
                            organization.storage_limit >
                          0.7
                        ? "bg-amber-500"
                        : "bg-teal-500"
                  }`}
                  style={{
                    width: `${Math.min(100, (organization.total_storage_used / organization.storage_limit) * 100)}%`,
                  }}
                />
              </div>
              <p className="text-xs text-gray-400 text-right italic">
                {Math.round(
                  (organization.total_storage_used /
                    organization.storage_limit) *
                    100,
                )}
                % capacity reached
              </p>
            </div>

            {/* Member Storage List */}
            <div className="space-y-3">
              <h4 className="font-semibold text-foreground">
                Member Contribution
              </h4>
              <div className="max-h-60 overflow-y-auto pr-2 custom-scrollbar">
                {members
                  .sort((a, b) => b.storage_used - a.storage_used)
                  .map((member) => (
                    <div
                      key={member.id}
                      className="flex items-center justify-between p-3 hover:bg-secondary-foreground/10 border-b border-gray-100 dark:border-gray-800 last:border-none transition-colors"
                    >
                      <div className="flex items-center gap-3">
                        <div className="w-8 h-8 rounded-full bg-teal-100 flex items-center justify-center text-teal-600 text-sm font-bold">
                          {member.user_name?.charAt(0) ||
                            member.user_email?.charAt(0)}
                        </div>
                        <div className="flex flex-col">
                          <span className="text-sm font-medium text-foreground">
                            {member.user_name}
                          </span>
                          <span className="text-[10px] text-gray-400 truncate max-w-[150px]">
                            {member.user_email}
                          </span>
                        </div>
                      </div>
                      <div className="flex flex-col items-end">
                        <span className="text-sm font-semibold text-teal-600 dark:text-teal-400">
                          {formatBytes(member.storage_used)}
                        </span>
                      </div>
                    </div>
                  ))}
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button
              className="w-full bg-primary hover:bg-primary/90 text-white"
              onClick={() => setIsStorageOverviewOpen(false)}
            >
              Close Insights
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <DuplicateNameDialog
        isOpen={duplicateFileDialogOpen}
        onClose={() => {
          setDuplicateFileDialogOpen(false);
          if (duplicateQueue.length > 0) {
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        onConfirm={(newName) => {
          setDuplicateFileDialogOpen(false);
          if (duplicateQueue.length > 0) {
            const currentItem = duplicateQueue[0];
            const newFile = new File([currentItem.file], newName, {
              type: currentItem.file.type,
            });
            startBackgroundUpload(newFile, currentItem.folderId);
            setDuplicateQueue((prev) => prev.slice(1));
          }
        }}
        currentName={duplicateQueue.length > 0 ? duplicateQueue[0].name : ""}
      />

      <AlertDialog
        open={largeFileDialogOpen}
        onOpenChange={(open) => {
          if (!open && pendingLargeFileUpload) {
            handleLargeFileCancel();
          } else {
            setLargeFileDialogOpen(open);
          }
        }}
      >
        <AlertDialogContent className="rounded-3xl p-8">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-2xl font-bold">
              Large File Upload
            </AlertDialogTitle>
            <AlertDialogDescription className="text-base text-muted-foreground">
              {largeFileInfo && (
                <div className="space-y-2">
                  <div>
                    <strong>File:</strong> {largeFileInfo.fileName}
                  </div>
                  <div>
                    <strong>Size:</strong> {largeFileInfo.fileSizeGB} GB
                  </div>
                  <div>{largeFileInfo.message}</div>
                </div>
              )}
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter className="mt-8 flex gap-4">
            <AlertDialogCancel
              className="rounded-full px-8"
              onClick={handleLargeFileCancel}
            >
              Cancel Upload
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={handleLargeFileContinue}
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-full px-10"
            >
              Continue Upload
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export const OrganizationModals = memo(OrganizationModalsComponent);
