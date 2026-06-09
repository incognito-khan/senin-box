"use client";

import React from "react";
import { cn } from "@/lib/utils";

// Colorful card component for kids
export default function KidsCard({
  children,
  className,
  color = "#7A48E6",
  hoverable = true,
  onClick,
  icon,
  ...props
}) {
  return (
    <div
      className={cn(
        "bg-background rounded-3xl p-6 shadow-lg transition-all duration-300",
        hoverable && "hover:shadow-xl hover:-translate-y-1 cursor-pointer",
        onClick && "cursor-pointer",
        className,
      )}
      style={{
        borderLeft: `6px solid ${color}`,
      }}
      onClick={onClick}
      {...props}
    >
      {icon && (
        <div
          className="w-14 h-14 rounded-2xl flex items-center justify-center text-3xl mb-4"
          style={{ backgroundColor: `${color}20` }}
        >
          {icon}
        </div>
      )}
      {children}
    </div>
  );
}

// Stats card for dashboards
export function KidsStatsCard({
  title,
  value,
  icon,
  color = "#7A48E6",
  trend,
}) {
  return (
    <div
      className="bg-card rounded-3xl p-6 shadow-lg hover:shadow-xl transition-all duration-300"
      style={{ borderTop: `4px solid ${color}` }}
    >
      <div className="flex items-start justify-between">
        <div>
          <p className="text-foreground text-sm font-medium">{title}</p>
          <p className="text-4xl font-bold mt-2" style={{ color }}>
            {value}
          </p>
          {trend && (
            <p
              className={cn(
                "text-sm mt-1 font-medium",
                trend > 0 ? "text-green-500" : "text-red-500",
              )}
            >
              {trend > 0 ? "↑" : "↓"} {Math.abs(trend)}%
            </p>
          )}
        </div>
        {/* <div
          className="w-16 h-16 rounded-2xl flex items-center justify-center text-4xl"
          style={{ backgroundColor: `${color}15` }}
        >
          {icon}
        </div> */}
      </div>
    </div>
  );
}

// Classroom card component
export function ClassroomCard({ classroom, onClick }) {
  const colors = ["#7A48E6", "#E8469C", "#EEC271", "#6C63FF", "#5B8CFF"];
  // eslint-disable-next-line react-hooks/purity
  const color =
    // eslint-disable-next-line react-hooks/purity
    classroom.color || colors[Math.floor(Math.random() * colors.length)];

  return (
    <div
      className="bg-card rounded-3xl overflow-hidden shadow-lg hover:shadow-xl transition-all duration-300 cursor-pointer hover:-translate-y-1"
      onClick={onClick}
    >
      <div
        className="h-32 flex items-center justify-center text-6xl"
        style={{ backgroundColor: color }}
      >
        {classroom.icon || "📚"}
      </div>
      <div className="p-5">
        <h3 className="font-bold text-lg text-foreground truncate">
          {classroom.name}
        </h3>
        <p className="text-gray-500 text-sm mt-1">
          {classroom.subject || "General"}
        </p>
        <div className="flex items-center justify-between mt-4">
          <div className="flex items-center gap-1 text-sm text-foreground/60">
            {/* <span>👨‍🎓</span> */}
            <span>{classroom.total_students || 0} students</span>
          </div>
          <div className="flex items-center gap-1 text-sm text-foreground/60">
            {/* <span>📄</span> */}
            <span>{classroom.total_files || 0} files</span>
          </div>
        </div>
      </div>
    </div>
  );
}

// File card for classroom files
export function FileCard({
  file,
  onClick,
  onDownload,
  onPreview,
  onEdit,
  onDelete,
  onSubmit,
  canEdit = false,
  canDelete = false,
  ...props
}) {
  const getFileIcon = (type) => {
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
  };

  const getCategoryColor = (category) => {
    const colors = {
      lecture: "#7A48E6",
      assignment: "#E8469C",
      homework: "#EEC271",
      resource: "#6C63FF",
      project: "#5B8CFF",
      other: "#9CA3AF",
    };
    return colors[category] || colors.other;
  };

  return (
    <div
      className="bg-white rounded-2xl p-4 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer flex items-center gap-4 group"
      onClick={() => onPreview(file)}
    >
      <div
        className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl"
        style={{ backgroundColor: `${getCategoryColor(file.category)}15` }}
      >
        {getFileIcon(file.file_type)}
      </div>
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-gray-800 truncate">{file.name}</h4>
        <div className="flex items-center gap-2 mt-1">
          <span
            className="text-xs px-2 py-0.5 rounded-full text-white"
            style={{ backgroundColor: getCategoryColor(file.category) }}
          >
            {file.category || "file"}
          </span>
          <span className="text-xs text-gray-400">
            {file.file_size_display}
          </span>
        </div>
      </div>
      <div className="flex items-center gap-1">
        {onEdit && canEdit && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(file);
            }}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
            title="Edit File"
          >
            ✏️
          </button>
        )}
        {onDelete && canDelete && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDelete(file);
            }}
            className="p-2 hover:bg-red-50 rounded-xl transition-colors text-red-500"
            title="Delete File"
          >
            🗑️
          </button>
        )}
        {onDownload && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onDownload(file);
            }}
            className="p-2 hover:bg-gray-100 rounded-xl transition-colors"
            title="Download"
          >
            ⬇️
          </button>
        )}
        {onSubmit && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onSubmit(file);
            }}
            className="p-2 hover:bg-purple-100 text-purple-600 rounded-xl transition-colors"
            title="Submit Assignment"
          >
            🚀
          </button>
        )}
      </div>
    </div>
  );
}

// Member avatar component
export function MemberAvatar({ member, size = "md" }) {
  const sizes = {
    sm: "w-8 h-8 text-sm",
    md: "w-12 h-12 text-lg",
    lg: "w-16 h-16 text-2xl",
  };

  return (
    <div
      className={cn(
        "rounded-full flex items-center justify-center",
        sizes[size],
      )}
      style={{ backgroundColor: member.avatar_color || "#7A48E6" }}
    >
      {member.avatar_emoji || "🎒"}
    </div>
  );
}

// Member card
export function MemberCard({
  member,
  role,
  onRemove,
  onEdit,
  className,
  onClick,
}) {
  const roleColors = {
    principal: "#7A48E6",
    teacher: "#E8469C",
    student: "#5B8CFF",
  };

  const roleIcons = {
    principal: "👑",
    teacher: "👩‍🏫",
    student: "🎒",
  };

  const displayRole = member.role || role;
  const fullName =
    member.full_name ||
    (member.student_name && member.student_name) ||
    (member.user?.first_name
      ? `${member.user.first_name} ${member.user.last_name}`
      : "Unknown Member");

  return (
    <div
      className={cn(
        "bg-card rounded-2xl p-4 shadow-md hover:shadow-lg transition-all duration-200 flex items-center gap-4",
        className,
      )}
      onClick={onClick}
    >
      <MemberAvatar member={member} size="md" />
      <div className="flex-1 min-w-0">
        <h4 className="font-semibold text-foreground truncate">{fullName}</h4>
        <div className="flex flex-wrap items-center gap-2 mt-1">
          {/* <span
            className="text-[10px] px-2 py-0.5 rounded-full text-foreground flex items-center gap-1 font-bold uppercase tracking-wider"
            style={{ backgroundColor: roleColors[displayRole] }}
          >
            {roleIcons[displayRole]} {displayRole}
          </span> */}
          {member.grade && (
            <span className="text-xs text-gray-400 font-medium">
              Grade: {member.grade}
            </span>
          )}
          {member.student_id && (
            <span className="text-xs text-gray-400 font-medium">
              ID: {member.student_id}
            </span>
          )}
        </div>
      </div>
      <div className="flex gap-1">
        {onEdit && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onEdit(member);
            }}
            className="p-2 hover:bg-gray-100 dark:hover:bg-gray-700 rounded-xl transition-colors"
            title="Edit Profile"
          >
            ✏️
          </button>
        )}
        {onRemove && (
          <button
            onClick={(e) => {
              e.stopPropagation();
              onRemove(member);
            }}
            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors text-red-500"
            title="Remove from Class"
          >
            🗑️
          </button>
        )}
      </div>
    </div>
  );
}
