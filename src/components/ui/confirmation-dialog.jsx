"use client";

import { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export function ConfirmationDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  confirmVariant = "danger", // "danger" | "primary"
  isLoading = false,
}) {
  // Handle escape key
  useEffect(() => {
    const handleEscape = (e) => {
      if (e.key === "Escape" && isOpen && !isLoading) {
        onClose();
      }
    };

    if (isOpen) {
      document.addEventListener("keydown", handleEscape);
      document.body.style.overflow = "hidden";
    }

    return () => {
      document.removeEventListener("keydown", handleEscape);
      document.body.style.overflow = "";
    };
  }, [isOpen, onClose, isLoading]);

  if (!isOpen) return null;

  const handleBackdropClick = (e) => {
    if (e.target === e.currentTarget && !isLoading) {
      onClose();
    }
  };

  return (
    // <Dialog
    //   // className="fixed inset-0 z-50 flex items-center justify-center"
    //   open={isOpen}
    //   onOpenChange={onClose}
    // >
    //   {/* Backdrop */}
    //   {/* <div className="absolute inset-0 bg-black/50 backdrop-blur-sm" /> */}

    //   {/* Dialog - styled like upload popup */}
    //   <div className="relative z-10 w-full max-w-sm mx-4">
    //     <div className="bg-white dark:bg-gray-800 rounded-xl shadow-2xl border border-gray-200 dark:border-gray-700 overflow-hidden">
    //       {/* Header */}
    //       <div className="px-6 py-4 border-b border-gray-200 dark:border-gray-700">
    //         <h3 className="text-lg font-semibold text-gray-900 dark:text-white">
    //           {title}
    //         </h3>
    //       </div>

    //       {/* Content */}
    //       <div className="px-6 py-4">
    //         <p className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">
    //           {message}
    //         </p>
    //       </div>

    //       {/* Footer */}
    //       <div className="px-6 py-4 border-t border-gray-200 dark:border-gray-700 flex justify-end gap-3">
    //         <button
    //           onClick={onClose}
    //           disabled={isLoading}
    //           className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
    //         >
    //           {cancelText}
    //         </button>
    //         <button
    //           onClick={onConfirm}
    //           disabled={isLoading}
    //           className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center gap-2 ${
    //             confirmVariant === "danger"
    //               ? "bg-red-600 hover:bg-red-700"
    //               : "bg-blue-600 hover:bg-blue-700"
    //           }`}
    //         >
    //           {isLoading && (
    //             <svg
    //               className="animate-spin h-4 w-4"
    //               xmlns="http://www.w3.org/2000/svg"
    //               fill="none"
    //               viewBox="0 0 24 24"
    //             >
    //               <circle
    //                 className="opacity-25"
    //                 cx="12"
    //                 cy="12"
    //                 r="10"
    //                 stroke="currentColor"
    //                 strokeWidth="4"
    //               ></circle>
    //               <path
    //                 className="opacity-75"
    //                 fill="currentColor"
    //                 d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
    //               ></path>
    //             </svg>
    //           )}
    //           {confirmText}
    //         </button>
    //       </div>
    //     </div>
    //   </div>
    // </Dialog>
    <Dialog
      open={isOpen}
      onOpenChange={onClose}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <DialogContent className="sm:max-w-md bg-card border-none">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            {title}
          </DialogTitle>
        </DialogHeader>
        <div>{message}</div>
        <DialogFooter className="flex flex-col sm:flex-row justify-end gap-3 sm:gap-3">
          <button
            onClick={onClose}
            disabled={isLoading}
            className="px-4 py-2 text-sm font-medium text-gray-700 dark:text-gray-300 bg-gray-100 dark:bg-gray-700 hover:bg-gray-200 dark:hover:bg-gray-600 rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer order-2 sm:order-1"
          >
            {cancelText}
          </button>
          <button
            onClick={onConfirm}
            disabled={isLoading}
            className={`px-4 py-2 text-sm font-medium text-white rounded-lg transition-colors disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2 cursor-pointer order-1 sm:order-2 w-full sm:w-auto ${confirmVariant === "danger"
                ? "bg-red-600 hover:bg-red-700"
                : "bg-blue-600 hover:bg-blue-700"
              }`}
          >
            {isLoading && (
              <svg
                className="animate-spin h-4 w-4"
                xmlns="http://www.w3.org/2000/svg"
                fill="none"
                viewBox="0 0 24 24"
              >
                <circle
                  className="opacity-25"
                  cx="12"
                  cy="12"
                  r="10"
                  stroke="currentColor"
                  strokeWidth="4"
                ></circle>
                <path
                  className="opacity-75"
                  fill="currentColor"
                  d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                ></path>
              </svg>
            )}
            {confirmText}
          </button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
