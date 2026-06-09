"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { fetchStorageStats } from "@/store/slices/authSlice";
import { organizationService } from "@/lib/organizationService";
import { familyService } from "@/lib/familyService";
import { authService } from "@/lib/authService";
import {
  Video,
  Image,
  FileText,
  File,
  Zap,
  ChevronRight,
  RefreshCw,
  Trash2,
} from "lucide-react";
import { formatBytes } from "@/lib/utils";

// ─── Helpers ──────────────────────────────────────────────────────────────────

function classifyFiles(files = []) {
  const categories = { videos: 0, photos: 0, documents: 0, others: 0 };
  files.forEach((f) => {
    const type = (f.file_type || f.type || "").toLowerCase();
    if (type.startsWith("video/")) categories.videos += f.file_size || 0;
    else if (type.startsWith("image/")) categories.photos += f.file_size || 0;
    else if (
      type.startsWith("application/pdf") ||
      type.startsWith("application/msword") ||
      type.startsWith("text/") ||
      type.includes("document") ||
      type.includes("spreadsheet") ||
      type.includes("presentation")
    )
      categories.documents += f.file_size || 0;
    else categories.others += f.file_size || 0;
  });
  return categories;
}

// ─── Circular Progress ────────────────────────────────────────────────────────
function CircularProgress({
  percent = 0,
  segments,
  size = 140,
  strokeWidth = 10,
  color = "#0d9488",
}) {
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const halfCircumference = circumference / 2;

  // If segments not provided, use a single segment
  const activeSegments = segments || [{ percent, color }];

  let currentOffset = 0;

  return (
    <svg
      width={size}
      height={size / 2 + strokeWidth}
      viewBox={`0 0 ${size} ${size / 2 + strokeWidth}`}
    >
      {/* Track */}
      <circle
        cx={size / 2}
        cy={size / 2}
        r={radius}
        fill="none"
        stroke="#e5e7eb"
        strokeWidth={strokeWidth}
        strokeDasharray={`${halfCircumference} ${halfCircumference}`}
        strokeDashoffset={0}
        strokeLinecap="round"
        transform={`rotate(180 ${size / 2} ${size / 2})`}
      />
      {/* Progress Segments */}
      {activeSegments.map((seg, idx) => {
        const segPercent = Math.min(
          Math.max(seg.percent, 0),
          100 - currentOffset,
        );
        if (segPercent <= 0) return null;

        const segmentArc = (segPercent / 100) * halfCircumference;
        const offsetArc = (currentOffset / 100) * halfCircumference;

        currentOffset += segPercent;

        return (
          <circle
            key={idx}
            cx={size / 2}
            cy={size / 2}
            r={radius}
            fill="none"
            stroke={seg.color}
            strokeWidth={strokeWidth}
            strokeDasharray={`${segmentArc} ${circumference}`}
            strokeDashoffset={-offsetArc}
            strokeLinecap="round"
            transform={`rotate(180 ${size / 2} ${size / 2})`}
            style={{
              transition:
                "stroke-dasharray 0.8s ease, stroke-dashoffset 0.8s ease",
            }}
          />
        );
      })}
    </svg>
  );
}

// ─── Main Component ───────────────────────────────────────────────────────────
export default function StorageSummarySidebar({ isOpen, onClose }) {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const activeContext = useAppSelector((state) => state.ui.activeContext);
  const activeOrganization = useAppSelector((state) => state.organization.activeOrganization);
  
  // Storage data from Redux
  const personalUsed = useAppSelector((state) => state.auth.storage) || 0;
  const personalLimit = useAppSelector((state) => state.auth.storageLimit) || 1;
  const storageBreakdown = useAppSelector((state) => state.auth.storageBreakdown);
  const storageAllocation = useAppSelector((state) => state.auth.storageAllocation);
  const isLoading = useAppSelector((state) => state.auth.isLoading);
  
  const personalFiles = useAppSelector((state) => state.files.files) || [];
  const trashedFiles = useAppSelector((state) => state.files.trashedFiles) || [];

  const [workspaceData, setWorkspaceData] = useState(null);

  const fetchWorkspaceData = useCallback(
    async (force = false) => {
      // Only fetch if open, or if force is true
      if (!force && !isOpen) return;
      
      dispatch(fetchStorageStats({ force }));

      try {
        // Also fetch contextual data if needed (for file list classification)
        if (activeContext === "organization") {
          const orgPromise = activeOrganization 
            ? Promise.resolve({ success: true, organization: activeOrganization })
            : organizationService.getOrganization();

          const [orgResult, filesResult] = await Promise.all([
            orgPromise,
            organizationService.getFiles(null, 1, 20).catch(() => ({ success: false })),
          ]);

          if (orgResult.success) {
            setWorkspaceData((prev) => ({
              ...prev,
              name: orgResult.organization.name,
              files: filesResult.success ? filesResult.files : [],
            }));
          }
        } else if (activeContext === "family") {
          const [familyResult, filesResult] = await Promise.all([
            familyService.getUserFamily().catch(() => ({})),
            familyService.getFiles().catch(() => ([])),
          ]);
          if (familyResult.family) {
            setWorkspaceData((prev) => ({
              ...prev,
              name: familyResult.family.name,
              files: Array.isArray(filesResult) ? filesResult : [],
            }));
          }
        }
      } catch (e) {
        console.error("StorageSummarySidebar contextual fetch error:", e);
      }
    },
    [activeContext, isOpen, dispatch, activeOrganization],
  );

  useEffect(() => {
    fetchWorkspaceData();
  }, [isOpen, activeContext, fetchWorkspaceData]);

  useEffect(() => {
    const handleUpload = () => {
      fetchWorkspaceData(true); // Force fetch on upload
    };
    window.addEventListener("fileUploaded", handleUpload);
    return () => window.removeEventListener("fileUploaded", handleUpload);
  }, [fetchWorkspaceData]);

  // Determine current display data
  const isPersonal = activeContext === "home" || activeContext === "settings";

  // Force aggregate view for consistent visualization across all workspaces
  const isAggregate = true;

  const used = storageBreakdown?.storage_breakdown?.total || personalUsed || 0;
  const limit = storageAllocation?.total_quota || personalLimit || 1;

  const files = isPersonal ? personalFiles : workspaceData?.files || [];
  const workspaceName = isPersonal
    ? "Personal"
    : workspaceData?.name ||
      (activeContext === "organization" ? "Organization" : "Family");
  const percentUsed = limit > 0 ? Math.min((used / limit) * 100, 100) : 0;

  // Use server breakdown if available (for file type breakdown)
  const fileBreakdownData =
    isPersonal && storageBreakdown?.file_type_breakdown
      ? {
          videos: storageBreakdown.file_type_breakdown.video_size || 0,
          photos: storageBreakdown.file_type_breakdown.image_size || 0,
          documents: storageBreakdown.file_type_breakdown.document_size || 0,
          others: storageBreakdown.file_type_breakdown.other_size || 0,
        }
      : classifyFiles(files);

  // Calculate trash size
  const trashedSize = trashedFiles.reduce(
    (sum, f) => sum + (f.file_size || 0),
    0,
  );

  const fileBreakdownItems = [
    {
      label: "Videos",
      icon: Video,
      bytes: fileBreakdownData.videos,
      color: "#8b5cf6",
    },
    {
      label: "Photos",
      icon: Image,
      bytes: fileBreakdownData.photos,
      color: "#f59e0b",
    },
    {
      label: "Documents",
      icon: FileText,
      bytes: fileBreakdownData.documents,
      color: "#3b82f6",
    },
    {
      label: "Other Files",
      icon: File,
      bytes: fileBreakdownData.others,
      color: "#6b7280",
    },
    { label: "Trash", icon: Trash2, bytes: trashedSize, color: "#ef4444" },
  ];

  // Workspace-level breakdown for the circular graph and Legend (requested)
  const workspaceBreakdownItems = isAggregate
    ? [
        {
          label: "Personal",
          bytes:
            (storageBreakdown?.storage_breakdown?.personal || 0) +
            (storageBreakdown?.storage_breakdown?.backup || 0),
          limit: storageAllocation?.personal_limit || 0,
          color: "#0d9488",
        },
        {
          label: "Organization",
          bytes: storageBreakdown?.storage_breakdown?.organization || 0,
          limit: (storageAllocation?.organizations || []).reduce(
            (sum, o) => sum + (o.storage_limit || 0),
            0,
          ),
          color: "#1e40af",
        },
        {
          label: "Family",
          bytes: storageBreakdown?.storage_breakdown?.family || 0,
          limit: storageAllocation?.family
            ? storageAllocation.family.storage_limit
            : 0,
          color: "#0ea5e9",
        },
      ]
    : [];

  // Distribute the segments relative to the total limit
  const segments = isAggregate
    ? workspaceBreakdownItems.map((item) => ({
        percent: limit > 0 ? (item.bytes / limit) * 100 : 0,
        color: item.color,
      }))
    : fileBreakdownItems.map((item) => ({
        percent: limit > 0 ? (item.bytes / limit) * 100 : 0,
        color: item.color,
      }));

  return (
    <>
      {/* Mobile Backdrop */}
      {isOpen && (
        <div
          className="fixed inset-0 bg-black/30 z-40 xl:hidden"
          onClick={onClose}
        />
      )}

      {/* Sidebar Panel */}
      <aside
        className={`
          fixed top-0 right-0 h-full z-50 bg-background shadow-2xl border-l border-border
          transition-all duration-300 flex flex-col justify-between
          w-72
          ${isOpen ? "translate-x-0" : "translate-x-full"}
        `}
      >
        <div className="h-full flex flex-col overflow-y-auto scrollbar-hide">
          <div>
            {/* Header */}
            <div className="flex items-center justify-between px-5 pt-6 pb-4">
              <div>
                <h3 className="text-sm font-bold text-foreground uppercase tracking-wider">
                  Storage
                </h3>
                <p className="text-[10px] text-teal-600 font-medium capitalize mt-0.5">
                  {workspaceName} workspace
                </p>
              </div>
              <div className="flex gap-1 items-center">
                <button
                  onClick={() => fetchWorkspaceData(true)}
                  className="p-1.5 hover:bg-gray-100 rounded-full text-gray-400 transition-colors cursor-pointer"
                  title="Refresh"
                >
                  <RefreshCw
                    size={14}
                    className={isLoading ? "animate-spin" : ""}
                  />
                </button>
                <button
                  onClick={onClose}
                  className="p-1.5 hover:bg-gray-100 rounded-lg text-gray-500 transition-colors cursor-pointer"
                  title="Collapse"
                >
                  <ChevronRight size={20} />
                </button>
              </div>
            </div>

            {/* Circular Storage Indicator */}
            <div className="flex flex-col items-center pb-6 pt-2 px-5">
              <div className="relative mt-2 text-center w-[140px] h-[76px]">
                <CircularProgress
                  segments={segments}
                  size={140}
                  strokeWidth={12}
                />
                <div className="absolute inset-x-0 bottom-0 flex flex-col items-center justify-end pb-1">
                  <span className="text-2xl font-bold text-foreground leading-none">
                    {Math.round(percentUsed)}%
                  </span>
                  <span className="text-[10px] text-foreground/60 font-medium mt-1">
                    Used
                  </span>
                </div>
              </div>

              {/* Usage Summary */}
              <div className="text-center mt-3">
                <p className="text-sm font-semibold text-gray-700">
                  {formatBytes(used)}{" "}
                  <span className="text-gray-400 font-normal">of</span>{" "}
                  {formatBytes(limit)}
                </p>
                <p className="text-xs text-gray-400 mt-0.5">
                  {formatBytes(Math.max(0, limit - used))} available
                </p>
              </div>

              {/* Workspace Legend */}
              {isAggregate && (
                <div className="mt-5 w-full bg-secondary/10 p-4 rounded-2xl border border-border/50 backdrop-blur-sm">
                  <div className="flex flex-col gap-3">
                    {workspaceBreakdownItems
                      .filter(
                        (item) => item.bytes > 0 || item.label === "Personal",
                      )
                      .map((item) => (
                        <div
                          key={item.label}
                          className="flex items-center justify-between"
                        >
                          <div className="flex items-center gap-2">
                            <div
                              className="w-2.5 h-2.5 rounded-full"
                              style={{ backgroundColor: item.color }}
                            />
                            <span className="text-xs font-semibold text-foreground/80">
                              {item.label}
                            </span>
                          </div>
                          <div className="text-right whitespace-nowrap">
                            <span className="text-[11px] font-mono font-bold text-teal-600">
                              {formatBytes(item.bytes)}
                            </span>
                            {item.limit > 0 && (
                              <span className="text-[10px] text-foreground/40 font-semibold ml-1">
                                / {formatBytes(item.limit)}
                              </span>
                            )}
                          </div>
                        </div>
                      ))}
                  </div>
                </div>
              )}
            </div>

            {/* File Type Breakdown */}
            <div className="px-5 pb-5">
              <h4 className="text-[10px] font-bold text-foreground/60 uppercase tracking-widest mb-3">
                {isAggregate ? "Breakdown by Type" : "Used Storage Breakdown"}
              </h4>
              <div className="space-y-3">
                {fileBreakdownItems.map(
                  ({ label, icon: Icon, bytes, color }) => {
                    const pct =
                      used > 0 ? Math.min((bytes / used) * 100, 100) : 0;
                    return (
                      <div key={label}>
                        <div className="flex items-center justify-between mb-1">
                          <div className="flex items-center gap-2">
                            <div
                              className="w-7 h-7 rounded-lg flex items-center justify-center"
                              style={{ backgroundColor: `${color}18` }}
                            >
                              <Icon size={14} style={{ color }} />
                            </div>
                            <span className="text-xs font-medium text-foreground">
                              {label}
                            </span>
                          </div>
                          <span className="text-xs text-foreground/60 font-medium">
                            {formatBytes(bytes)}
                          </span>
                        </div>
                        <div className="w-full h-1.5 bg-gray-100 rounded-full overflow-hidden">
                          <div
                            className="h-full rounded-full transition-all duration-700"
                            style={{ width: `${pct}%`, backgroundColor: color }}
                          />
                        </div>
                      </div>
                    );
                  },
                )}
              </div>
            </div>
          </div>

          {/* Divider */}
          <div className="mx-5 border-t border-border" />

          {/* Upgrade Storage Section */}
          <div className="p-5">
            <div className="rounded-2xl p-4 bg-linear-to-br from-teal-500 to-teal-700 text-white relative overflow-hidden">
              {/* Decorative circles */}
              <div className="absolute -top-4 -right-4 w-20 h-20 bg-white/10 rounded-full" />
              <div className="absolute -bottom-6 -left-4 w-24 h-24 bg-white/10 rounded-full" />

              <Zap size={20} className="mb-2 relative z-10" />
              <h4 className="text-sm font-bold mb-1 relative z-10">
                Need More Space?
              </h4>
              <p className="text-[11px] text-teal-100 mb-3 leading-relaxed relative z-10">
                Upgrade your plan to unlock more storage and premium features.
              </p>
              <button
                onClick={() => router.push("/dashboard/pricing")}
                className="w-full bg-white text-teal-700 text-xs font-bold py-2 px-4 rounded-xl hover:bg-teal-50 transition-colors flex items-center justify-center gap-1.5 relative z-10"
              >
                Upgrade Now
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        </div>
      </aside>
    </>
  );
}
