"use client";

import React from "react";
import { cn } from "@/lib/utils";
import { Loader2 } from "lucide-react";

// Fun modal/dialog component for kids
export default function KidsModal({
  isOpen,
  onClose,
  title,
  icon,
  children,
  size = "md",
  showClose = true,
}) {
  if (!isOpen) return null;

  const sizes = {
    sm: "max-w-md",
    md: "max-w-lg",
    lg: "max-w-2xl",
    xl: "max-w-4xl",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      {/* Backdrop */}
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      {/* Modal */}
      <div
        className={cn(
          "relative bg-white rounded-3xl shadow-2xl w-full animate-in zoom-in-95 fade-in duration-200",
          sizes[size],
        )}
      >
        {/* Header */}
        <div className="p-6 pb-4 border-b border-gray-100">
          <div className="flex items-center gap-4">
            {icon && (
              <div className="w-14 h-14 bg-kids-primary/10 rounded-2xl flex items-center justify-center text-3xl">
                {icon}
              </div>
            )}
            <h2 className="text-2xl font-bold text-gray-800">{title}</h2>
          </div>
          {showClose && (
            <button
              onClick={onClose}
              className="absolute top-4 right-4 w-10 h-10 rounded-xl bg-gray-100 hover:bg-gray-200 text-gray-500 flex items-center justify-center transition-colors text-xl"
            >
              ✕
            </button>
          )}
        </div>

        {/* Content */}
        <div className="p-6 max-h-[70vh] overflow-y-auto">{children}</div>
      </div>
    </div>
  );
}

// Confirmation dialog
export function KidsConfirmDialog({
  isOpen,
  onClose,
  onConfirm,
  title,
  message,
  confirmText = "Confirm",
  cancelText = "Cancel",
  variant = "primary",
  loading = false,
}) {
  if (!isOpen) return null;

  const variantStyles = {
    primary: "bg-kids-primary hover:bg-kids-primary/90",
    danger: "bg-red-500 hover:bg-red-600",
    success: "bg-green-500 hover:bg-green-600",
  };

  const icons = {
    primary: "❓",
    danger: "⚠️",
    success: "✅",
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-black/40 backdrop-blur-sm"
        onClick={onClose}
      />

      <div className="relative bg-white rounded-3xl shadow-2xl w-full max-w-md animate-in zoom-in-95 fade-in duration-200">
        <div className="p-8 text-center">
          <div className="w-20 h-20 mx-auto mb-6 rounded-full bg-gray-100 flex items-center justify-center text-5xl">
            {icons[variant]}
          </div>
          <h2 className="text-2xl font-bold text-gray-800 mb-2">{title}</h2>
          <p className="text-gray-500 mb-8">{message}</p>

          <div className="flex gap-4">
            <button
              onClick={onClose}
              disabled={loading}
              className="flex-1 px-6 py-3 rounded-xl border-2 border-gray-200 text-gray-700 font-semibold hover:bg-gray-50 transition-colors"
            >
              {cancelText}
            </button>
            <button
              onClick={onConfirm}
              disabled={loading}
              className={cn(
                "flex-1 px-6 py-3 rounded-xl text-white font-semibold transition-colors",
                variantStyles[variant],
                loading && "opacity-50 cursor-not-allowed",
              )}
            >
              {loading ? (
                <span className="flex items-center justify-center gap-2">
                  <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
                    <circle
                      className="opacity-25"
                      cx="12"
                      cy="12"
                      r="10"
                      stroke="currentColor"
                      strokeWidth="4"
                      fill="none"
                    />
                    <path
                      className="opacity-75"
                      fill="currentColor"
                      d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"
                    />
                  </svg>
                  Loading...
                </span>
              ) : (
                confirmText
              )}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

// Toast notifications
export function KidsToast({ message, type = "info", onClose }) {
  const types = {
    info: { bg: "bg-kids-primary", icon: "ℹ️" },
    success: { bg: "bg-green-500", icon: "✅" },
    error: { bg: "bg-red-500", icon: "❌" },
    warning: { bg: "bg-kids-tertiary text-gray-800", icon: "⚠️" },
  };

  const config = types[type];

  return (
    <div
      className={cn(
        "fixed z-[99999] bottom-6 right-6 px-6 py-4 rounded-2xl text-white shadow-xl",
        "animate-in slide-in-from-bottom-5 duration-300 flex items-center gap-3",
        config.bg,
      )}
    >
      <span className="text-2xl">{config.icon}</span>
      <span className="font-medium">{message}</span>
      {onClose && (
        <button onClick={onClose} className="ml-2 hover:opacity-80">
          ✕
        </button>
      )}
    </div>
  );
}

// Loading overlay
export function KidsLoading({ message = "Loading..." }) {
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-white/80 backdrop-blur-sm">
      {/* <div className="flex flex-col items-center gap-2 text-center">
        {/* <div className="w-20 h-20 mx-auto mb-4 relative">
          <div className="absolute inset-0 border-4 border-kids-primary/20 rounded-full" />
          <div className="absolute inset-0 border-4 border-kids-primary rounded-full animate-spin border-t-transparent" />
          <div className="absolute inset-0 flex items-center justify-center text-3xl animate-bounce">
            📚
          </div>
        </div>
        <Loader2 className="animate-spin" size={20} />
        <p className="text-gray-600 font-medium">{message}</p>
      </div> */}
      <div className="px-4 py-6 w-full flex items-center justify-center">
        <div className="flex items-center gap-2">
          <Loader2 className="animate-spin" size={20} />
          <span>{message}</span>
        </div>
      </div>
    </div>
  );
}

// Empty state component
export function KidsEmptyState({ icon = "📭", title, message, action }) {
  return (
    <div className="flex flex-col items-center justify-center py-16 px-8">
      <div className="w-32 h-32 rounded-full bg-gray-100 flex items-center justify-center text-6xl mb-6">
        {icon}
      </div>
      <h3 className="text-2xl font-bold text-foreground mb-2 text-center">
        {title}
      </h3>
      <p className="text-foreground/60 text-center max-w-md mb-6">{message}</p>
      {action}
    </div>
  );
}
