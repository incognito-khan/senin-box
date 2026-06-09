"use client";

import React from "react";
import { cn } from "@/lib/utils";

// Search bar with fun styling
export function KidsSearchBar({
  value,
  onChange,
  placeholder = "Search...",
  className,
}) {
  return (
    <div className={cn("relative", className)}>
      <span className="absolute left-4 top-[50%] -translate-y-1/2 text-xl">
        🔍
      </span>
      <input
        type="text"
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        className="w-full pl-12 pr-4 py-3 rounded-xl border-2 border-border bg-background text-foreground placeholder:text-foreground/40 focus:border-kids-primary focus:ring-2 focus:ring-kids-primary/20 transition-all outline-none"
      />
    </div>
  );
}

// Badge component
export function KidsBadge({
  children,
  variant = "default",
  size = "md",
  className,
}) {
  const variants = {
    default: "bg-kids-primary/10 text-kids-primary",
    primary: "bg-kids-primary text-white",
    secondary: "bg-kids-secondary text-white",
    tertiary: "bg-kids-tertiary text-gray-800",
    success: "bg-green-100 text-green-600",
    warning: "bg-yellow-100 text-yellow-600",
    danger: "bg-red-100 text-red-600",
    info: "bg-blue-100 text-blue-600",
  };

  const sizes = {
    sm: "text-xs px-2 py-0.5",
    md: "text-sm px-2.5 py-1",
    lg: "text-base px-3 py-1.5",
  };

  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full font-medium",
        variants[variant],
        sizes[size],
        className,
      )}
    >
      {children}
    </span>
  );
}

// Progress bar
export function KidsProgress({
  value,
  max = 100,
  color = "#7A48E6",
  showLabel = true,
  size = "md",
}) {
  const percentage = Math.min(Math.max((value / max) * 100, 0), 100);

  const sizes = {
    sm: "h-2",
    md: "h-3",
    lg: "h-4",
  };

  return (
    <div className="w-full">
      <div
        className={cn(
          "w-full bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden",
          sizes[size],
        )}
      >
        <div
          className="h-full rounded-full transition-all duration-500 ease-out"
          style={{ width: `${percentage}%`, backgroundColor: color }}
        />
      </div>
      {showLabel && (
        <p className="text-xs text-foreground/60 mt-1 text-right">
          {Math.round(percentage)}%
        </p>
      )}
    </div>
  );
}

// Avatar group for showing multiple members
export function KidsAvatarGroup({ members, max = 4, size = "md" }) {
  const visible = members.slice(0, max);
  const remaining = members.length - max;

  const sizes = {
    sm: "w-8 h-8 text-sm -ml-2 first:ml-0",
    md: "w-10 h-10 text-base -ml-3 first:ml-0",
    lg: "w-12 h-12 text-lg -ml-4 first:ml-0",
  };

  return (
    <div className="flex items-center">
      {visible.map((member, index) => (
        <div
          key={member.id || index}
          className={cn(
            "rounded-full flex items-center justify-center border-2 border-white dark:border-gray-800",
            sizes[size],
          )}
          style={{
            backgroundColor: member.avatar_color || "#7A48E6",
            zIndex: max - index,
          }}
          title={member.full_name || member.name}
        >
          {member.avatar_emoji || "🎒"}
        </div>
      ))}
      {remaining > 0 && (
        <div
          className={cn(
            "rounded-full flex items-center justify-center bg-gray-200 dark:bg-gray-700 border-2 border-white dark:border-gray-800 text-foreground",
            sizes[size],
          )}
          style={{ zIndex: 0 }}
        >
          +{remaining}
        </div>
      )}
    </div>
  );
}

// File type icon helper
export function getFileIcon(type) {
  if (type?.includes("pdf")) return "📕";
  if (type?.includes("image")) return "🖼️";
  if (type?.includes("video")) return "🎬";
  if (type?.includes("audio")) return "🎵";
  if (type?.includes("word") || type?.includes("document")) return "📝";
  if (type?.includes("excel") || type?.includes("spreadsheet")) return "📊";
  if (type?.includes("powerpoint") || type?.includes("presentation"))
    return "📽️";
  if (type?.includes("zip") || type?.includes("archive")) return "📦";
  return "📄";
}

// Category color helper
export function getCategoryColor(category) {
  const colors = {
    lecture: "#7A48E6",
    assignment: "#E8469C",
    homework: "#EEC271",
    resource: "#6C63FF",
    project: "#5B8CFF",
    announcement: "#10B981",
    other: "#9CA3AF",
  };
  return colors[category] || colors.other;
}

// Status badge with appropriate styling
export function KidsStatusBadge({ status }) {
  const statuses = {
    active: { label: "Active", variant: "success", icon: "✓" },
    pending: { label: "Pending", variant: "warning", icon: "⏳" },
    submitted: { label: "Submitted", variant: "info", icon: "📤" },
    graded: { label: "Graded", variant: "success", icon: "✅" },
    late: { label: "Late", variant: "danger", icon: "⚠️" },
    overdue: { label: "Overdue", variant: "danger", icon: "❌" },
    archived: { label: "Archived", variant: "default", icon: "📦" },
  };

  const config = statuses[status] || {
    label: status,
    variant: "default",
    icon: "•",
  };

  return (
    <KidsBadge variant={config.variant}>
      <span>{config.icon}</span>
      {config.label}
    </KidsBadge>
  );
}

// Dropdown menu
export function KidsDropdown({ trigger, items, align = "right" }) {
  const [isOpen, setIsOpen] = React.useState(false);
  const dropdownRef = React.useRef(null);

  React.useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };

    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  return (
    <div className="relative" ref={dropdownRef}>
      <div onClick={() => setIsOpen(!isOpen)}>{trigger}</div>
      {isOpen && (
        <div
          className={cn(
            "absolute top-full mt-2 bg-background border border-border rounded-xl shadow-xl z-50 min-w-[200px] py-2 animate-in fade-in zoom-in-95",
            align === "right" ? "right-0" : "left-0",
          )}
        >
          {items.map((item, index) => (
            <React.Fragment key={index}>
              {item.divider ? (
                <div className="my-2 border-t border-border" />
              ) : (
                <button
                  onClick={() => {
                    setIsOpen(false);
                    item.onClick?.();
                  }}
                  disabled={item.disabled}
                  className={cn(
                    "w-full flex items-center gap-3 px-4 py-2.5 text-left transition-colors",
                    "hover:bg-kids-primary/10",
                    item.danger &&
                      "text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20",
                    item.disabled && "opacity-50 cursor-not-allowed",
                  )}
                >
                  {item.icon && <span className="text-lg">{item.icon}</span>}
                  <span className="font-medium">{item.label}</span>
                </button>
              )}
            </React.Fragment>
          ))}
        </div>
      )}
    </div>
  );
}

// Tooltip
export function KidsTooltip({ children, content, position = "top" }) {
  const [show, setShow] = React.useState(false);

  const positions = {
    top: "bottom-full left-1/2 -translate-x-1/2 mb-2",
    bottom: "top-full left-1/2 -translate-x-1/2 mt-2",
    left: "right-full top-1/2 -translate-y-1/2 mr-2",
    right: "left-full top-1/2 -translate-y-1/2 ml-2",
  };

  return (
    <div
      className="relative inline-block"
      onMouseEnter={() => setShow(true)}
      onMouseLeave={() => setShow(false)}
    >
      {children}
      {show && (
        <div
          className={cn(
            "absolute z-50 px-3 py-2 text-sm bg-gray-900 text-white rounded-lg whitespace-nowrap animate-in fade-in",
            positions[position],
          )}
        >
          {content}
          <div
            className={cn(
              "absolute w-2 h-2 bg-gray-900 rotate-45",
              position === "top" && "top-full left-1/2 -translate-x-1/2 -mt-1",
              position === "bottom" &&
                "bottom-full left-1/2 -translate-x-1/2 -mb-1",
              position === "left" && "left-full top-1/2 -translate-y-1/2 -ml-1",
              position === "right" &&
                "right-full top-1/2 -translate-y-1/2 -mr-1",
            )}
          />
        </div>
      )}
    </div>
  );
}

// Skeleton loader
export function KidsSkeleton({ className, variant = "text" }) {
  const variants = {
    text: "h-4 rounded",
    title: "h-8 rounded-lg",
    avatar: "w-12 h-12 rounded-full",
    card: "h-40 rounded-2xl",
    button: "h-10 w-24 rounded-xl",
  };

  return (
    <div
      className={cn(
        "animate-pulse bg-gray-200 dark:bg-gray-700",
        variants[variant],
        className,
      )}
    />
  );
}

// Table component
export function KidsTable({
  columns,
  data,
  onRowClick,
  emptyMessage = "No data found",
}) {
  if (!data || data.length === 0) {
    return (
      <div className="bg-card rounded-2xl p-8 text-center">
        <span className="text-4xl mb-4 block">📭</span>
        <p className="text-foreground/60">{emptyMessage}</p>
      </div>
    );
  }

  return (
    <div className="bg-card rounded-2xl overflow-hidden border border-border">
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead className="bg-card border-b border-border">
            <tr>
              {columns.map((col) => (
                <th
                  key={col.key}
                  className={cn(
                    "px-4 py-3 text-left text-sm font-semibold text-foreground/70",
                    col.className,
                  )}
                  style={{ width: col.width }}
                >
                  {col.icon && <span className="mr-2">{col.icon}</span>}
                  {col.label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {data.map((row, index) => (
              <tr
                key={row.id || index}
                onClick={() => onRowClick?.(row)}
                className={cn(
                  "hover:bg-kids-primary/5 transition-colors",
                  onRowClick && "cursor-pointer",
                )}
              >
                {columns.map((col) => (
                  <td
                    key={col.key}
                    className={cn("px-4 py-3", col.cellClassName)}
                  >
                    {col.render ? col.render(row[col.key], row) : row[col.key]}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

// Pagination component
export function KidsPagination({ currentPage, totalPages, onPageChange }) {
  const pages = [];
  const maxVisible = 5;

  let start = Math.max(1, currentPage - Math.floor(maxVisible / 2));
  let end = Math.min(totalPages, start + maxVisible - 1);

  if (end - start < maxVisible - 1) {
    start = Math.max(1, end - maxVisible + 1);
  }

  for (let i = start; i <= end; i++) {
    pages.push(i);
  }

  return (
    <div className="flex items-center justify-center gap-2 mt-6">
      <button
        onClick={() => onPageChange(currentPage - 1)}
        disabled={currentPage === 1}
        className="px-3 py-2 rounded-xl bg-card text-foreground disabled:opacity-50 disabled:cursor-not-allowed hover:bg-kids-primary/10 transition-colors"
      >
        ←
      </button>

      {start > 1 && (
        <>
          <button
            onClick={() => onPageChange(1)}
            className="w-10 h-10 rounded-xl bg-card text-foreground hover:bg-kids-primary/10 transition-colors"
          >
            1
          </button>
          {start > 2 && <span className="text-foreground/40">...</span>}
        </>
      )}

      {pages.map((page) => (
        <button
          key={page}
          onClick={() => onPageChange(page)}
          className={cn(
            "w-10 h-10 rounded-xl font-medium transition-colors",
            page === currentPage
              ? "bg-kids-primary text-white"
              : "bg-card text-foreground hover:bg-kids-primary/10",
          )}
        >
          {page}
        </button>
      ))}

      {end < totalPages && (
        <>
          {end < totalPages - 1 && (
            <span className="text-foreground/40">...</span>
          )}
          <button
            onClick={() => onPageChange(totalPages)}
            className="w-10 h-10 rounded-xl bg-card text-foreground hover:bg-kids-primary/10 transition-colors"
          >
            {totalPages}
          </button>
        </>
      )}

      <button
        onClick={() => onPageChange(currentPage + 1)}
        disabled={currentPage === totalPages}
        className="px-3 py-2 rounded-xl bg-card text-foreground disabled:opacity-50 disabled:cursor-not-allowed hover:bg-kids-primary/10 transition-colors"
      >
        →
      </button>
    </div>
  );
}

// Alert/Info box
export function KidsAlert({
  title,
  children,
  variant = "info",
  icon,
  onClose,
}) {
  const variants = {
    info: "bg-blue-50 dark:bg-blue-900/20 border-blue-200 dark:border-blue-800 text-blue-800 dark:text-blue-200",
    success:
      "bg-green-50 dark:bg-green-900/20 border-green-200 dark:border-green-800 text-green-800 dark:text-green-200",
    warning:
      "bg-yellow-50 dark:bg-yellow-900/20 border-yellow-200 dark:border-yellow-800 text-yellow-800 dark:text-yellow-200",
    danger:
      "bg-red-50 dark:bg-red-900/20 border-red-200 dark:border-red-800 text-red-800 dark:text-red-200",
  };

  const icons = {
    info: "ℹ️",
    success: "✅",
    warning: "⚠️",
    danger: "❌",
  };

  return (
    <div className={cn("rounded-2xl border-2 p-4", variants[variant])}>
      <div className="flex items-start gap-3">
        <span className="text-2xl">{icon || icons[variant]}</span>
        <div className="flex-1">
          {title && <h4 className="font-semibold mb-1">{title}</h4>}
          <div className="text-sm opacity-90">{children}</div>
        </div>
        {onClose && (
          <button
            onClick={onClose}
            className="w-8 h-8 rounded-lg hover:bg-black/10 flex items-center justify-center transition-colors"
          >
            ✕
          </button>
        )}
      </div>
    </div>
  );
}
