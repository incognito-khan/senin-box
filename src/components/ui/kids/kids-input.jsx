"use client";

import React from "react";
import { cn } from "@/lib/utils";

// Fun input component for kids
export default function KidsInput({ label, icon, error, className, ...props }) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-semibold text-black mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        {/* {icon && (
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl text-black">
            {icon}
          </span>
        )} */}
        <input
          className={cn(
            "w-full px-5 py-3 rounded-xl border-2 border-border",
            "focus:border-kids-primary focus:ring-2 focus:ring-kids-primary/20",
            "transition-all duration-200 outline-none",
            "placeholder:text-gray-400 text-black",
            // icon && "pl-12",
            error && "border-red-400 focus:border-red-500 focus:ring-red-200",
            className,
          )}
          {...props}
        />
      </div>
      {error && (
        <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
          <span>⚠️</span> {error}
        </p>
      )}
    </div>
  );
}

// Textarea component
export function KidsTextarea({ label, error, className, rows = 4, ...props }) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-semibold text-black mb-2">
          {label}
        </label>
      )}
      <textarea
        rows={rows}
        className={cn(
          "w-full px-5 py-3 rounded-xl border-2 border-gray-200",
          "focus:border-kids-primary focus:ring-2 focus:ring-kids-primary/20",
          "transition-all duration-200 outline-none resize-none",
          "placeholder:text-gray-400 text-black",
          error && "border-red-400 focus:border-red-500 focus:ring-red-200",
          className,
        )}
        {...props}
      />
      {error && (
        <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
          <span>⚠️</span> {error}
        </p>
      )}
    </div>
  );
}

// Select component
export function KidsSelect({
  label,
  icon,
  error,
  options = [],
  placeholder = "Select an option",
  className,
  ...props
}) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          {label}
        </label>
      )}
      <div className="relative">
        {/* {icon && (
          <span className="absolute left-4 top-1/2 -translate-y-1/2 text-xl pointer-events-none">
            {icon}
          </span>
        )} */}
        <select
          className={cn(
            "w-full px-5 py-3 rounded-xl border-2 border-gray-200 appearance-none",
            "focus:border-kids-primary focus:ring-2 focus:ring-kids-primary/20",
            "transition-all duration-200 outline-none bg-white text-black",
            // icon && "pl-12",
            error && "border-red-400 focus:border-red-500 focus:ring-red-200",
            className,
          )}
          {...props}
        >
          <option value="">{placeholder}</option>
          {options.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
        <span className="absolute right-4 top-1/2 -translate-y-1/2 text-gray-400 pointer-events-none">
          ▼
        </span>
      </div>
      {error && (
        <p className="mt-1 text-sm text-red-500 flex items-center gap-1">
          <span>⚠️</span> {error}
        </p>
      )}
    </div>
  );
}

// Checkbox component
export function KidsCheckbox({
  label,
  checked,
  onChange,
  className,
  ...props
}) {
  return (
    <label className={cn("flex items-center gap-3 cursor-pointer", className)}>
      <div className="relative">
        <input
          type="checkbox"
          checked={checked}
          onChange={onChange}
          className="sr-only"
          {...props}
        />
        <div
          className={cn(
            "w-6 h-6 rounded-lg border-2 transition-all duration-200 flex items-center justify-center",
            checked
              ? "bg-kids-primary border-kids-primary"
              : "border-gray-300 bg-white",
          )}
        >
          {checked && <span className="text-white text-sm">✓</span>}
        </div>
      </div>
      {label && <span className="text-gray-700 font-medium">{label}</span>}
    </label>
  );
}

// Color picker for customization
export function KidsColorPicker({
  label,
  value,
  onChange,
  colors = [
    "#7A48E6",
    "#E8469C",
    "#EEC271",
    "#6C63FF",
    "#5B8CFF",
    "#10B981",
    "#F59E0B",
    "#EF4444",
  ],
}) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          {label}
        </label>
      )}
      <div className="flex gap-2 flex-wrap">
        {colors.map((color) => (
          <button
            key={color}
            type="button"
            onClick={() => onChange(color)}
            className={cn(
              "w-10 h-10 rounded-xl transition-all duration-200",
              value === color
                ? "ring-4 ring-offset-2 ring-gray-300 scale-110"
                : "hover:scale-105",
            )}
            style={{ backgroundColor: color }}
          />
        ))}
      </div>
    </div>
  );
}

// Emoji picker for customization
export function KidsEmojiPicker({
  label,
  value,
  onChange,
  emojis = [
    "📚",
    "✏️",
    "🎨",
    "🔬",
    "🌍",
    "🎵",
    "⚽",
    "🧮",
    "💻",
    "📖",
    "🎭",
    "🏆",
  ],
}) {
  return (
    <div className="w-full">
      {label && (
        <label className="block text-sm font-semibold text-gray-700 mb-2">
          {label}
        </label>
      )}
      <div className="flex gap-2 flex-wrap">
        {emojis.map((emoji) => (
          <button
            key={emoji}
            type="button"
            onClick={() => onChange(emoji)}
            className={cn(
              "w-12 h-12 rounded-xl text-2xl flex items-center justify-center transition-all duration-200",
              value === emoji
                ? "bg-kids-primary/20 ring-2 ring-kids-primary scale-110"
                : "bg-gray-100 hover:bg-gray-200 hover:scale-105",
            )}
          >
            {emoji}
          </button>
        ))}
      </div>
    </div>
  );
}
