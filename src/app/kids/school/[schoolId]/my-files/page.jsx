"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsLayout, {
  KidsPageHeader,
  KidsGrid,
  KidsTabs,
} from "@/components/ui/kids/kids-layout";
import KidsButton from "@/components/ui/kids/kids-button";
import { KidsStatsCard, FileCard } from "@/components/ui/kids/kids-card";
import KidsModal, {
  KidsLoading,
  KidsEmptyState,
  KidsConfirmDialog,
} from "@/components/ui/kids/kids-modal";
import KidsInput, {
  KidsTextarea,
  KidsSelect,
} from "@/components/ui/kids/kids-input";
import {
  KidsSearchBar,
  KidsBadge,
  getCategoryColor,
} from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getStudentDashboard,
  getClassroomFiles,
  uploadFileToStorage,
  createClassroomFile,
  deleteClassroomFile,
  getFileDownloadUrl,
} from "@/lib/kidsService";
import FileInfoCard from "@/components/ui/file-info-card";
import FilePreviewDialog, {
  getFileTypeCategory,
  getFileIcon,
  isPreviewSupported,
} from "@/components/ui/file-preview-dialog";

export default function MyFilesPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [myRole, setMyRole] = useState(null);
  const [files, setFiles] = useState([]);
  const [classrooms, setClassrooms] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [selectedClassroom, setSelectedClassroom] = useState("");

  // Modal states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedFile, setSelectedFile] = useState(null);

  const [isFileInfoOpen, setIsFileInfoOpen] = useState(false);
  const [selectedFileInfo, setSelectedFileInfo] = useState(null);
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);
  const [previewUrl, setPreviewUrl] = useState(null);

  // Upload states
  const [uploadForm, setUploadForm] = useState({
    name: "",
    description: "",
    category: "other",
    classroom_id: "",
    selectedFile: null,
  });
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [error, setError] = useState("");

  useEffect(() => {
    if (schoolId) {
      loadData();
    }
  }, [schoolId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const schoolData = await getSchoolDetails(schoolId);

      setSchool(schoolData);
      setMember(schoolData.member);
      setMyRole(schoolData.my_role);

      // Load files based on role
      if (schoolData.my_role === "student") {
        const dashboardData = await getStudentDashboard(schoolId);
        setClassrooms(dashboardData.enrolled_classrooms || []);

        // Collect all files from enrolled classrooms
        const allFiles = [];
        for (const classroom of dashboardData.enrolled_classrooms || []) {
          try {
            const classroomFiles = await getClassroomFiles(
              schoolId,
              classroom.id,
            );
            allFiles.push(
              ...classroomFiles.map((f) => ({
                ...f,
                classroom_name: classroom.name,
                classroom_id: classroom.id,
              })),
            );
          } catch (e) {
            console.error(
              `Failed to load files for classroom ${classroom.id}:`,
              e,
            );
          }
        }
        setFiles(allFiles);
      } else {
        // Teacher view - load from taught classrooms
        const { getTeacherDashboard } = await import("@/lib/kidsService");
        const dashboardData = await getTeacherDashboard(schoolId);
        setClassrooms(dashboardData.taught_classrooms || []);

        const allFiles = [];
        for (const classroom of dashboardData.taught_classrooms || []) {
          try {
            const classroomFiles = await getClassroomFiles(
              schoolId,
              classroom.id,
            );
            allFiles.push(
              ...classroomFiles.map((f) => ({
                ...f,
                classroom_name: classroom.name,
                classroom_id: classroom.id,
              })),
            );
          } catch (e) {
            console.error(
              `Failed to load files for classroom ${classroom.id}:`,
              e,
            );
          }
        }
        setFiles(allFiles);
      }
    } catch (err) {
      console.error("Failed to load files:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files?.[0];
    if (file) {
      setUploadForm({
        ...uploadForm,
        selectedFile: file,
        name: file.name.split(".")[0],
      });
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.selectedFile || !uploadForm.classroom_id) {
      setError("Please select a file and classroom");
      return;
    }

    try {
      setUploading(true);
      setError("");
      setUploadProgress(0);

      // Upload file to storage
      const uploadedFile = await uploadFileToStorage(
        schoolId,
        uploadForm.selectedFile,
        (progress) => setUploadProgress(progress),
      );

      // Create file record
      await createClassroomFile(schoolId, uploadForm.classroom_id, {
        name: uploadForm.name || uploadForm.selectedFile.name,
        description: uploadForm.description,
        category: uploadForm.category,
        file_key: uploadedFile.key,
        file_url: uploadedFile.file_url,
        file_type: uploadForm.selectedFile.type,
        file_size: uploadForm.selectedFile.size,
      });

      setShowUploadModal(false);
      setUploadForm({
        name: "",
        description: "",
        category: "other",
        classroom_id: "",
        selectedFile: null,
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to upload file");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleDownload = async (file) => {
    try {
      const { url } = await getFileDownloadUrl(
        schoolId,
        file.classroom_id,
        file.id,
      );
      window.open(url, "_blank");
    } catch (err) {
      console.error("Failed to download file:", err);
    }
  };

  const generatePreviewUrl = async (file) => {
    if (file?.file_key) {
      try {
        let fileKey = file.file_key;
        if (file.file_key.includes("contabostorage.com")) {
          const urlParts = file.file_key.split("/seninbox/");
          if (urlParts.length > 1) {
            fileKey = urlParts[1];
          }
        }
        const signedUrl = await getSignedUrlBatched(fileKey);
        setPreviewUrl(signedUrl);
        return signedUrl;
      } catch (error) {
        console.error("Failed to generate preview URL:", error);
        setPreviewUrl(file.file_url);
        return file.file_url;
      }
    } else {
      const url = file?.file_url || null;
      setPreviewUrl(url);
      return url;
    }
  };

  const handlePreview = async (file) => {
    const fileCategory = getFileTypeCategory(file?.file_type, file?.name);
    const shouldPreview =
      fileCategory === "document" ||
      fileCategory === "image" ||
      fileCategory === "video" ||
      fileCategory === "unknown" ||
      (fileCategory === "pdf"); // In kids we can probably just preview PDFs directly

    if (shouldPreview) {
      setPreviewFile(file);
      setIsPreviewDialogOpen(true);
    } else {
      handleDownload(file);
    }
  };

  const handleDelete = async () => {
    if (!selectedFile) return;
    try {
      await deleteClassroomFile(
        schoolId,
        selectedFile.classroom_id,
        selectedFile.id,
      );
      setShowDeleteConfirm(false);
      setSelectedFile(null);
      loadData();
    } catch (err) {
      console.error("Failed to delete file:", err);
    }
  };

  const handleFileInfo = (file) => {
    setSelectedFileInfo(file);
    setIsFileInfoOpen(true);
  };

  // File categories
  const categories = {
    all: files,
    documents: files.filter(
      (f) =>
        f.file_type?.includes("pdf") ||
        f.file_type?.includes("word") ||
        f.file_type?.includes("document"),
    ),
    images: files.filter((f) => f.file_type?.includes("image")),
    videos: files.filter((f) => f.file_type?.includes("video")),
    other: files.filter(
      (f) =>
        !f.file_type?.includes("pdf") &&
        !f.file_type?.includes("word") &&
        !f.file_type?.includes("document") &&
        !f.file_type?.includes("image") &&
        !f.file_type?.includes("video"),
    ),
  };

  const filteredFiles = (categories[activeTab] || files).filter((file) => {
    const matchesSearch =
      file.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      file.classroom_name?.toLowerCase().includes(searchQuery.toLowerCase());
    const matchesClassroom =
      !selectedClassroom || file.classroom_id === selectedClassroom;
    return matchesSearch && matchesClassroom;
  });

  const tabs = [
    { id: "all", label: "All Files", icon: "📁", count: files.length },
    {
      id: "documents",
      label: "Documents",
      icon: "📄",
      count: categories.documents.length,
    },
    {
      id: "images",
      label: "Images",
      icon: "🖼️",
      count: categories.images.length,
    },
    {
      id: "videos",
      label: "Videos",
      icon: "🎬",
      count: categories.videos.length,
    },
    { id: "other", label: "Other", icon: "📦", count: categories.other.length },
  ];

  const classroomOptions = [
    { value: "", label: "All Classrooms" },
    ...classrooms.map((c) => ({ value: c.id, label: c.name })),
  ];

  const categoryOptions = [
    { value: "lecture", label: "📚 Lecture" },
    { value: "assignment", label: "📝 Assignment" },
    { value: "homework", label: "📋 Homework" },
    { value: "resource", label: "📖 Resource" },
    { value: "project", label: "🎯 Project" },
    { value: "other", label: "📦 Other" },
  ];

  // Calculate total size
  const totalSize = files.reduce((acc, f) => acc + (f.file_size || 0), 0);
  const formatSize = (bytes) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  if (loading) {
    return <KidsLoading message="Loading your files..." />;
  }

  const canUpload =
    myRole === "teacher" || classrooms.some((c) => c.allow_student_uploads);

  console.log(selectedFileInfo, "selectedFileInfo");

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "My Files" },
      ]}
    >
      <KidsPageHeader
        title="My Files"
        subtitle={
          myRole === "student" ? "🎒 Student Dashboard" : "👩‍🏫 Teacher Dashboard"
        }
        icon="📁"
        actions={
          canUpload && (
            <KidsButton
              variant="tertiary"
              onClick={() => setShowUploadModal(true)}
              icon="📤"
            >
              Upload File
            </KidsButton>
          )
        }
      >
        <p className="text-white/80">Access all your files across classrooms</p>
      </KidsPageHeader>

      {/* Stats */}
      <KidsGrid cols={4}>
        <KidsStatsCard
          title="Total Files"
          value={files.length}
          icon="📁"
          color="#7A48E6"
        />
        <KidsStatsCard
          title="Documents"
          value={categories.documents.length}
          icon="📄"
          color="#5B8CFF"
        />
        <KidsStatsCard
          title="Images"
          value={categories.images.length}
          icon="🖼️"
          color="#E8469C"
        />
        <KidsStatsCard
          title="Storage Used"
          value={formatSize(totalSize)}
          icon="💾"
          color="#EEC271"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 my-6">
        <KidsSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search files..."
          className=""
        />
        <KidsSelect
          value={selectedClassroom}
          onChange={(e) => setSelectedClassroom(e.target.value)}
          options={classroomOptions}
          icon="🏫"
          className="w-full lg:w-48"
        />
        {canUpload && (
          <KidsButton
            variant="primary"
            onClick={() => setShowUploadModal(true)}
            icon="📤"
          >
            Upload
          </KidsButton>
        )}
      </div>

      {/* Tabs */}
      <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Files Grid */}
      {filteredFiles.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {filteredFiles.map((file) => (
            <div
              key={file.id}
              className="bg-card rounded-2xl p-4 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer"
              onClick={() => handlePreview(file)}
            >
              <div className="flex items-start gap-4">
                <div
                  className="w-14 h-14 rounded-xl flex items-center justify-center text-2xl shrink-0"
                  style={{
                    backgroundColor: `${getCategoryColor(file.category)}15`,
                  }}
                >
                  {getFileIcon(file.file_type)}
                </div>
                <div className="flex-1 min-w-0">
                  <h4 className="font-semibold text-foreground truncate">
                    {file.name}
                  </h4>
                  <p className="text-sm text-foreground/60 truncate">
                    {file.classroom_name}
                  </p>
                  <div className="flex items-center gap-2 mt-2">
                    <KidsBadge variant="default" size="sm">
                      {file.category || "file"}
                    </KidsBadge>
                    <span className="text-xs text-foreground/40">
                      {file.file_size_display ||
                        formatSize(file.file_size || 0)}
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-1">
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleFileInfo(file);
                    }}
                    className="p-2 hover:bg-kids-primary/10 rounded-lg transition-colors cursor-pointer"
                    title="Info"
                  >
                    ℹ️
                  </button>
                  {myRole === "teacher" && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFile(file);
                        setShowDeleteConfirm(true);
                      }}
                      className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-lg transition-colors"
                      title="Delete"
                    >
                      🗑️
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <KidsEmptyState
          icon="📁"
          title="No Files Found"
          message={
            searchQuery || selectedClassroom
              ? "Try adjusting your search or filters"
              : "No files available yet"
          }
          action={
            canUpload &&
            !searchQuery &&
            !selectedClassroom && (
              <KidsButton
                variant="primary"
                onClick={() => setShowUploadModal(true)}
                icon="📤"
              >
                Upload File
              </KidsButton>
            )
          }
        />
      )}

      {/* Upload Modal */}
      <KidsModal
        isOpen={showUploadModal}
        onClose={() => {
          setShowUploadModal(false);
          setUploadForm({
            name: "",
            description: "",
            category: "other",
            classroom_id: "",
            selectedFile: null,
          });
          setError("");
        }}
        title="Upload File"
        icon="📤"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* File Drop Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className="border-2 border-dashed border-border rounded-2xl p-8 text-center cursor-pointer hover:border-kids-primary hover:bg-kids-primary/5 transition-all"
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
            />
            {uploadForm.selectedFile ? (
              <div className="flex items-center justify-center gap-3">
                <span className="text-4xl">
                  {getFileIcon(uploadForm.selectedFile.type)}
                </span>
                <div className="text-left">
                  <p className="font-semibold text-foreground">
                    {uploadForm.selectedFile.name}
                  </p>
                  <p className="text-sm text-foreground/60">
                    {formatSize(uploadForm.selectedFile.size)}
                  </p>
                </div>
              </div>
            ) : (
              <>
                <span className="text-5xl mb-4 block">📁</span>
                <p className="text-foreground font-medium">
                  Click to select a file
                </p>
                <p className="text-sm text-foreground/60">or drag and drop</p>
              </>
            )}
          </div>

          <KidsSelect
            label="Classroom"
            icon="🏫"
            value={uploadForm.classroom_id}
            onChange={(e) =>
              setUploadForm({ ...uploadForm, classroom_id: e.target.value })
            }
            options={[
              { value: "", label: "Select a classroom" },
              ...classrooms.map((c) => ({ value: c.id, label: c.name })),
            ]}
            required
          />

          <KidsInput
            label="File Name"
            icon="📝"
            value={uploadForm.name}
            onChange={(e) =>
              setUploadForm({ ...uploadForm, name: e.target.value })
            }
            placeholder="Enter file name"
          />

          <KidsSelect
            label="Category"
            icon="📂"
            value={uploadForm.category}
            onChange={(e) =>
              setUploadForm({ ...uploadForm, category: e.target.value })
            }
            options={categoryOptions}
          />

          <KidsTextarea
            label="Description (Optional)"
            value={uploadForm.description}
            onChange={(e) =>
              setUploadForm({ ...uploadForm, description: e.target.value })
            }
            placeholder="Add a description for this file"
            rows={2}
          />

          {uploading && (
            <div className="w-full bg-gray-200 dark:bg-gray-700 rounded-full h-3 overflow-hidden">
              <div
                className="h-full bg-kids-primary transition-all duration-300"
                style={{ width: `${uploadProgress}%` }}
              />
            </div>
          )}

          <div className="flex gap-3 pt-4">
            <KidsButton
              type="button"
              variant="ghost"
              onClick={() => setShowUploadModal(false)}
              className="flex-1"
              disabled={uploading}
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              loading={uploading}
              className="flex-1"
              icon="📤"
            >
              {uploading ? `Uploading ${uploadProgress}%` : "Upload"}
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      <KidsModal
        isOpen={isFileInfoOpen}
        onClose={() => {
          setIsFileInfoOpen(false);
          setSelectedFileInfo(null);
        }}
        title="File Information"
        icon="ℹ️"
      >
        {selectedFileInfo && (
          <div className="space-y-4">
            <div className="flex items-center gap-3">
              <span className="text-4xl">
                {getFileIcon(selectedFileInfo.file_type)}
              </span>
              <div>
                <h3 className="text-xl font-semibold text-black">
                  {selectedFileInfo.name}
                </h3>
                <p className="text-sm text-gray-500">
                  {formatSize(selectedFileInfo.size)}
                </p>
              </div>
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div>
                <p className="text-sm text-gray-500">Category</p>
                <p className="font-medium text-black">
                  {selectedFileInfo.category}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Classroom</p>
                <p className="font-medium text-black">
                  {selectedFileInfo.classroom_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Uploaded By</p>
                <p className="font-medium text-black">
                  {selectedFileInfo.uploaded_by_name}
                </p>
              </div>
              <div>
                <p className="text-sm text-gray-500">Uploaded On</p>
                <p className="font-medium text-black">
                  {new Date(selectedFileInfo.created_at).toLocaleDateString()}
                </p>
              </div>
            </div>

            {selectedFileInfo.description && (
              <div>
                <p className="text-sm text-gray-500 mb-2">Description</p>
                <p className="text-black">{selectedFileInfo.description}</p>
              </div>
            )}
          </div>
        )}
      </KidsModal>

      {/* Delete Confirmation */}
      <KidsConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedFile(null);
        }}
        onConfirm={handleDelete}
        title="Delete File?"
        message={`Are you sure you want to delete "${selectedFile?.name}"? This action cannot be undone.`}
        confirmText="Delete"
        variant="danger"
      />

      {previewFile && (
        <FilePreviewDialog
          isOpen={isPreviewDialogOpen}
          onClose={() => {
            setIsPreviewDialogOpen(false);
            setPreviewFile(null);
          }}
          file={previewFile}
          files={[previewFile]} // Wrap single file for navigation logic compatibility
          onNavigate={(newFile) => setPreviewFile(newFile)}
        />
      )}
    </KidsLayout>
  );
}
