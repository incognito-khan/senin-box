"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsLayout, {
  KidsPageHeader,
  KidsSection,
  KidsGrid,
  KidsTabs,
} from "@/components/ui/kids/kids-layout";
import KidsButton from "@/components/ui/kids/kids-button";
import KidsModal, {
  KidsLoading,
  KidsConfirmDialog,
} from "@/components/ui/kids/kids-modal";
import KidsInput, { KidsSelect } from "@/components/ui/kids/kids-input";
import {
  KidsSearchBar,
  KidsBadge,
  KidsTable,
  KidsPagination,
  getFileIcon,
  getCategoryColor,
} from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getSchoolFiles,
  deleteSchoolFile,
  downloadSchoolFile,
  getClassrooms,
} from "@/lib/kidsService";

function KidsStatsCard({ icon, value, label, color = "primary" }) {
  const colors = {
    primary: "bg-kids-primary",
    secondary: "bg-kids-secondary",
    tertiary: "bg-kids-tertiary",
    green: "bg-green-500",
    yellow: "bg-yellow-500",
    red: "bg-red-500",
    blue: "bg-blue-500",
  };

  return (
    <div className="bg-card rounded-2xl p-4 lg:p-6 flex items-center gap-4">
      <div
        className={`w-12 h-12 lg:w-14 lg:h-14 ${colors[color]} rounded-2xl flex items-center justify-center text-2xl lg:text-3xl text-white shadow-lg`}
      >
        {icon}
      </div>
      <div>
        <p className="text-2xl lg:text-3xl font-bold text-foreground">
          {value}
        </p>
        <p className="text-sm text-foreground/60">{label}</p>
      </div>
    </div>
  );
}

export default function SchoolFilesPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [files, setFiles] = useState([]);
  const [classrooms, setClassrooms] = useState([]);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [classroomFilter, setClassroomFilter] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 20;

  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (schoolId) {
      loadData();
    }
  }, [schoolId]);

  useEffect(() => {
    if (school) {
      loadFiles();
    }
  }, [activeTab, searchQuery, classroomFilter, currentPage]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [schoolData, classroomsData] = await Promise.all([
        getSchoolDetails(schoolId),
        getClassrooms(schoolId),
      ]);

      console.log(classroomsData, "classroomsData");

      if (schoolData?.my_role !== "principal") {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      setSchool(schoolData);
      setMember(schoolData.my_role);
      setClassrooms(classroomsData.results || classroomsData || []);
    } catch (err) {
      console.error("Failed to load data:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const loadFiles = async () => {
    try {
      const data = await getSchoolFiles(schoolId, {
        file_type: activeTab !== "all" ? activeTab : undefined,
        classroom_id: classroomFilter || undefined,
        search: searchQuery,
        page: currentPage,
        page_size: pageSize,
      });
      console.log(data, "data");
      setFiles(data.results || data || []);
      setTotalPages(Math.ceil((data.count || data.length || 0) / pageSize));
    } catch (err) {
      console.error("Failed to load files:", err);
    }
  };

  const handleDownload = async (file) => {
    try {
      await downloadSchoolFile(schoolId, file.id);
    } catch (err) {
      setError("Failed to download file");
    }
  };

  const handleDelete = async () => {
    if (!showDeleteConfirm) return;
    try {
      setSaving(true);
      await deleteSchoolFile(schoolId, showDeleteConfirm.id);
      setSuccess("File deleted successfully");
      setShowDeleteConfirm(null);
      loadFiles();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete file");
    } finally {
      setSaving(false);
    }
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "0 B";
    const k = 1024;
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(1)) + " " + sizes[i];
  };

  const getFileExtension = (filename) => {
    return filename?.split(".").pop()?.toUpperCase() || "FILE";
  };

  const stats = {
    total: files.length,
    documents: files.filter((f) => f.file_type === "document").length,
    images: files.filter((f) => f.file_type === "image").length,
    totalSize: files.reduce((sum, f) => sum + (f.file_size || 0), 0),
  };

  const tabs = [
    { id: "all", label: "All Files" },
    { id: "document", label: "📄 Documents" },
    { id: "image", label: "🖼️ Images" },
    { id: "video", label: "🎬 Videos" },
    { id: "audio", label: "🎵 Audio" },
  ];

  const columns = [
    {
      key: "name",
      label: "File",
      render: (file) => (
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-xl shadow-sm"
            style={{ backgroundColor: getCategoryColor(file.file_type) + "20" }}
          >
            {getFileIcon(file.file_type)}
          </div>
          <div>
            <p className="font-medium text-foreground truncate max-w-xs">
              {file.name || file.original_filename}
            </p>
            <p className="text-xs text-foreground/60">
              {getFileExtension(file.original_filename)} •{" "}
              {formatFileSize(file.file_size)}
            </p>
          </div>
        </div>
      ),
    },
    {
      key: "classroom",
      label: "Classroom",
      render: (file) => (
        <KidsBadge variant="default" size="sm">
          {file.classroom_emoji || "📚"} {file.classroom_name || "N/A"}
        </KidsBadge>
      ),
    },
    {
      key: "uploader",
      label: "Uploaded By",
      render: (file) => (
        <div className="flex items-center gap-2">
          <span
            className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
            style={{ backgroundColor: file.uploader_color || "#7A48E6" }}
          >
            {file.uploader_emoji || "👤"}
          </span>
          <span className="text-foreground/80">{file.uploader_name}</span>
        </div>
      ),
    },
    {
      key: "uploaded_at",
      label: "Uploaded",
      render: (file) => (
        <span className="text-foreground/60">
          {new Date(file.uploaded_at || file.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "downloads",
      label: "Downloads",
      render: (file) => (
        <span className="text-foreground/60">{file.download_count || 0}</span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (file) => (
        <div className="flex gap-2">
          <KidsButton
            variant="ghost"
            size="sm"
            onClick={() => handleDownload(file)}
            icon="📥"
          >
            Download
          </KidsButton>
          <KidsButton
            variant="ghost"
            size="sm"
            onClick={() => setShowDeleteConfirm(file)}
            className="text-red-500 hover:text-red-600"
            icon="🗑️"
          />
        </div>
      ),
    },
  ];

  if (loading) {
    return <KidsLoading message="Loading files..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "All Files" },
      ]}
    >
      <KidsPageHeader
        title="School Files"
        subtitle="All files across classrooms"
        icon="📁"
      >
        <p className="text-white/80">
          View and manage all files uploaded across all classrooms
        </p>
      </KidsPageHeader>

      {/* Success/Error Messages */}
      {success && (
        <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl flex items-center gap-2">
          <span>✅</span> {success}
          <button onClick={() => setSuccess("")} className="ml-auto">
            ✕
          </button>
        </div>
      )}
      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl flex items-center gap-2">
          <span>⚠️</span> {error}
          <button onClick={() => setError("")} className="ml-auto">
            ✕
          </button>
        </div>
      )}

      {/* Stats */}
      <KidsGrid cols={4} className="mb-6">
        <KidsStatsCard
          icon="📁"
          value={stats.total}
          label="Total Files"
          color="primary"
        />
        <KidsStatsCard
          icon="📄"
          value={stats.documents}
          label="Documents"
          color="blue"
        />
        <KidsStatsCard
          icon="🖼️"
          value={stats.images}
          label="Images"
          color="green"
        />
        <KidsStatsCard
          icon="💾"
          value={formatFileSize(stats.totalSize)}
          label="Total Size"
          color="yellow"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="bg-card rounded-2xl lg:rounded-3xl p-4 lg:p-6 mb-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <KidsSearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search files..."
            />
          </div>
          <div className="flex gap-4">
            <KidsSelect
              value={classroomFilter}
              onChange={(e) => setClassroomFilter(e.target.value)}
              options={[
                { value: "", label: "All Classrooms" },
                ...classrooms.map((c) => ({
                  value: c.id,
                  label: `${c.emoji || "📚"} ${c.name}`,
                })),
              ]}
              className="min-w-[200px]"
            />
          </div>
        </div>
        <div className="mt-4">
          <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>
      </div>

      {/* Files Table */}
      <div className="bg-card rounded-2xl lg:rounded-3xl p-4 lg:p-6">
        {files.length === 0 ? (
          <div className="text-center py-12">
            <span className="text-6xl">📭</span>
            <h3 className="text-xl font-bold text-foreground mt-4 mb-2">
              No files found
            </h3>
            <p className="text-foreground/60">
              Files uploaded by teachers will appear here
            </p>
          </div>
        ) : (
          <>
            <KidsTable
              columns={columns}
              data={files}
              emptyMessage="No files found"
            />
            {totalPages > 1 && (
              <div className="mt-4">
                <KidsPagination
                  currentPage={currentPage}
                  totalPages={totalPages}
                  onPageChange={setCurrentPage}
                />
              </div>
            )}
          </>
        )}
      </div>

      {/* File Type Distribution */}
      <KidsSection title="File Distribution" icon="📊" className="mt-6">
        <div className="bg-card rounded-2xl p-6">
          <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
            {[
              { type: "document", icon: "📄", label: "Documents" },
              { type: "image", icon: "🖼️", label: "Images" },
              { type: "video", icon: "🎬", label: "Videos" },
              { type: "audio", icon: "🎵", label: "Audio" },
              { type: "other", icon: "📦", label: "Other" },
            ].map((item) => {
              const count = files.filter(
                (f) => f.file_type === item.type,
              ).length;
              const percentage =
                files.length > 0 ? Math.round((count / files.length) * 100) : 0;
              return (
                <div
                  key={item.type}
                  className="text-center p-4 bg-background rounded-xl"
                >
                  <span className="text-3xl">{item.icon}</span>
                  <p className="text-2xl font-bold text-foreground mt-2">
                    {count}
                  </p>
                  <p className="text-sm text-foreground/60">{item.label}</p>
                  <div className="mt-2 h-2 bg-gray-200 dark:bg-gray-700 rounded-full overflow-hidden">
                    <div
                      className="h-full bg-kids-primary transition-all"
                      style={{ width: `${percentage}%` }}
                    />
                  </div>
                  <p className="text-xs text-foreground/50 mt-1">
                    {percentage}%
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </KidsSection>

      {/* Delete Confirmation */}
      <KidsConfirmDialog
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Delete File?"
        message={`Are you sure you want to delete "${showDeleteConfirm?.name || showDeleteConfirm?.original_filename}"? This action cannot be undone.`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        variant="danger"
        loading={saving}
      />
    </KidsLayout>
  );
}
