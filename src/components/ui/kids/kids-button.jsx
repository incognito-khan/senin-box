"use client";

import React from "react";
import { cn } from "@/lib/utils";

// Fun, kid-friendly button with bouncy animation
export default function KidsButton({
  children,
  variant = "primary",
  size = "default",
  className,
  icon,
  disabled,
  loading,
  ...props
}) {
  const variants = {
    primary:
      "bg-kids-primary text-white hover:bg-kids-primary/90 shadow-lg shadow-kids-primary/30",
    secondary:
      "bg-kids-secondary text-white hover:bg-kids-secondary/90 shadow-lg shadow-kids-secondary/30",
    tertiary:
      "bg-kids-tertiary text-gray-800 hover:bg-kids-tertiary/90 shadow-lg shadow-kids-tertiary/30",
    outline:
      "border-2 border-kids-primary text-kids-primary hover:bg-kids-primary/10",
    ghost: "text-kids-primary hover:bg-kids-primary/10",
    success:
      "bg-green-500 text-white hover:bg-green-600 shadow-lg shadow-green-500/30",
    danger:
      "bg-red-500 text-white hover:bg-red-600 shadow-lg shadow-red-500/30",
  };

  const sizes = {
    sm: "px-3 py-1.5 text-sm rounded-lg",
    default: "px-5 py-2.5 text-base rounded-xl",
    lg: "px-7 py-3.5 text-lg rounded-2xl",
    icon: "p-2.5 rounded-xl",
  };

  return (
    <button
      className={cn(
        "inline-flex items-center justify-center gap-2 font-semibold transition-all duration-200",
        "hover:scale-105 active:scale-95",
        "disabled:opacity-50 disabled:cursor-not-allowed disabled:hover:scale-100",
        variants[variant],
        sizes[size],
        className,
      )}
      disabled={disabled || loading}
      {...props}
    >
      {loading ? (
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
      ) : //  : icon ? (
      //   <span className="text-xl">{icon}</span>
      // )
      null}
      {children}
    </button>
  );
}
