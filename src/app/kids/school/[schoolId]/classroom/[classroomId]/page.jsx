"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useRef } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsLayout from "@/components/ui/kids/kids-layout";
import KidsButton from "@/components/ui/kids/kids-button";
import KidsCard, {
  KidsStatsCard,
  FileCard,
  MemberCard,
  MemberAvatar,
} from "@/components/ui/kids/kids-card";
import KidsModal, {
  KidsLoading,
  KidsEmptyState,
  KidsConfirmDialog,
  KidsToast,
} from "@/components/ui/kids/kids-modal";
import KidsInput, {
  KidsTextarea,
  KidsSelect,
  KidsCheckbox,
  KidsColorPicker,
  KidsEmojiPicker,
} from "@/components/ui/kids/kids-input";
import {
  getSchoolDetails,
  getClassroomDetails,
  getClassroomFiles,
  getClassroomFolders,
  createClassroomFolder,
  uploadFileToStorage,
  createClassroomFile,
  deleteClassroomFile,
  getClassroomEnrollments,
  createAnnouncement,
  getAnnouncements,
  updateAnnouncement,
  deleteAnnouncement,
  updateFile,
  submitAssignment,
  getStudentSubmissions,
  generateJoinCode,
  kidsLogout,
  isKidsAuthenticated,
  getStoredKidsUser,
  getSchoolMembers,
  enrollStudents,
  removeStudentFromClassroom,
  updateMemberProfile,
} from "@/lib/kidsService";
import ThemeToggle from "@/components/theme/theme-toggle";
import Image from "next/image";
import FilePreviewDialog, {
  getFileTypeCategory,
} from "@/components/ui/file-preview-dialog";

export default function ClassroomPage() {
  const router = useRouter();
  const params = useParams();
  const { schoolId, classroomId } = params;
  const fileInputRef = useRef(null);

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [classroom, setClassroom] = useState(null);
  const [member, setMember] = useState(null);
  const [myRole, setMyRole] = useState(null);
  const [activeTab, setActiveTab] = useState("files");

  // Data states
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [currentFolder, setCurrentFolder] = useState(null);
  const [enrollments, setEnrollments] = useState([]);
  const [announcements, setAnnouncements] = useState([]);
  const [submissions, setSubmissions] = useState([]);

  // Modal states
  const [showUploadModal, setShowUploadModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showFolderModal, setShowFolderModal] = useState(false);
  const [showAnnouncementModal, setShowAnnouncementModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [showJoinCodeModal, setShowJoinCodeModal] = useState(false);
  const [showSubmitModal, setShowSubmitModal] = useState(false);
  const [showEnrollModal, setShowEnrollModal] = useState(false);
  const [showStudentEditModal, setShowStudentEditModal] = useState(false);
  const [showStudentRemoveConfirm, setShowStudentRemoveConfirm] =
    useState(false);

  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  // Form states
  const [uploadForm, setUploadForm] = useState({
    name: "",
    description: "",
    category: "lecture",
    is_required: false,
    due_date: "",
    selectedFile: null,
  });
  const [editForm, setEditForm] = useState({
    id: null,
    name: "",
    description: "",
    category: "lecture",
    is_required: false,
    due_date: "",
  });
  const [folderForm, setFolderForm] = useState({ name: "", description: "" });
  const [announcementForm, setAnnouncementForm] = useState({
    title: "",
    content: "",
    is_important: false,
  });
  const [submitForm, setSubmitForm] = useState({
    file_id: null,
    description: "",
    selectedFile: null,
    name: "",
  });

  const [allSchoolStudents, setAllSchoolStudents] = useState([]);
  const [enrollSelection, setEnrollSelection] = useState([]);
  const [studentToEdit, setStudentToEdit] = useState(null);
  const [studentEditForm, setStudentEditForm] = useState({
    grade: "",
    student_id: "",
    avatar_color: "",
    avatar_emoji: "",
  });
  const [studentToRemove, setStudentToRemove] = useState(null);

  // UI states
  const [uploading, setUploading] = useState(false);
  const [uploadProgress, setUploadProgress] = useState(0);
  const [deleting, setDeleting] = useState(null);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [joinCode, setJoinCode] = useState("");
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [announcementToDelete, setAnnouncementToDelete] = useState(null);
  const [showAnnouncementDeleteConfirm, setShowAnnouncementDeleteConfirm] =
    useState(false);

  const [previewUrl, setPreviewUrl] = useState(null);
  const [isPreviewDialogOpen, setIsPreviewDialogOpen] = useState(false);
  const [previewFile, setPreviewFile] = useState(null);

  const [selectedStudentPreview, setSelectedStudentPreview] = useState(null);
  const [isStudentPreview, setIsStudentPreview] = useState(false);

  useEffect(() => {
    if (schoolId && classroomId) {
      loadData();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId, classroomId]);

  useEffect(() => {
    const checkAuthAndLoad = async () => {
      const authenticated = isKidsAuthenticated();
      setIsAuthenticated(authenticated);

      if (authenticated) {
        setUser(getStoredKidsUser());
      } else {
        // Redirect unauthenticated users to the landing page
        router.push("/kids");
      }
    };

    checkAuthAndLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [schoolData, classroomData] = await Promise.all([
        getSchoolDetails(schoolId),
        getClassroomDetails(schoolId, classroomId),
      ]);

      setSchool(schoolData);
      setClassroom(classroomData);
      setMyRole(schoolData.my_role);
      setMember(schoolData.member);

      // Load additional data
      await Promise.all([
        loadFiles(),
        loadEnrollments(),
        loadAnnouncements(),
        loadSubmissions(),
      ]);
    } catch (err) {
      console.error("Failed to load classroom:", err);
      router.push(`/kids/school/${schoolId}`);
    } finally {
      setLoading(false);
    }
  };

  const generatePreviewUrl = async (file) => {
    if (file?.file_key) {
      try {
        let fileKey = file.file_key;

        // If it's a full URL, extract the file key (same logic as profile picture)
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
      (fileCategory === "pdf" && user?.pdf_open === "preview");

    if (shouldPreview) {
      setPreviewFile(file);
      setIsPreviewDialogOpen(true);
    } else if (fileCategory === "pdf") {
      const previewUrl = await generatePreviewUrl(file);
      if (previewUrl) {
        window.open(previewUrl, "_blank");
      }
    }
  };

  const handleStudentPreview = (student) => {
    setSelectedStudentPreview(student);
    setIsStudentPreview(true);
  };

  const loadFiles = async (folderId = null) => {
    try {
      const [foldersData, filesData] = await Promise.all([
        getClassroomFolders(schoolId, classroomId, folderId),
        getClassroomFiles(schoolId, classroomId, folderId),
      ]);
      setFolders(foldersData);
      setFiles(filesData);
      setCurrentFolder(folderId);
    } catch (err) {
      console.error("Failed to load files:", err);
    }
  };

  const loadEnrollments = async () => {
    try {
      const data = await getClassroomEnrollments(schoolId, classroomId);
      console.log("Enrollments:", data);
      setEnrollments(data);
    } catch (err) {
      console.error("Failed to load enrollments:", err);
    }
  };

  const loadAnnouncements = async () => {
    try {
      const data = await getAnnouncements(schoolId, classroomId);
      setAnnouncements(data);
    } catch (err) {
      console.error("Failed to load announcements:", err);
    }
  };

  const loadSubmissions = async () => {
    try {
      const data = await getStudentSubmissions(schoolId, classroomId);
      setSubmissions(data);
    } catch (err) {
      console.error("Failed to load submissions:", err);
    }
  };

  const handleFileSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setUploadForm((prev) => ({
        ...prev,
        selectedFile: file,
        name: prev.name || file.name,
      }));
    }
  };

  const handleUpload = async (e) => {
    e.preventDefault();
    if (!uploadForm.selectedFile) {
      setError("Please select a file to upload");
      return;
    }

    try {
      setUploading(true);
      setUploadProgress(0);
      setError("");

      // Upload file to storage
      const uploadedFile = await uploadFileToStorage(
        schoolId,
        uploadForm.selectedFile,
        (progress) => setUploadProgress(progress),
      );
      console.log("File uploaded successfully! Key:", uploadedFile);

      // Create file record
      await createClassroomFile(schoolId, classroomId, {
        name: uploadForm.name,
        description: uploadForm.description,
        category: uploadForm.category,
        file_key: uploadedFile?.key,
        file_url: uploadedFile?.file_url,
        file_size: uploadForm.selectedFile.size,
        file_type: uploadForm.selectedFile.type,
        is_required: uploadForm.is_required,
        due_date: uploadForm.due_date || null,
        folder_id: currentFolder,
      });

      setShowUploadModal(false);
      setClassroom({
        ...classroom,
        total_files: classroom.total_files + 1,
      });
      setUploadForm({
        name: "",
        description: "",
        category: "lecture",
        is_required: false,
        due_date: "",
        selectedFile: null,
      });
      loadFiles(currentFolder);
      setToast({ message: "File uploaded successfully! 🎉", type: "success" });
    } catch (err) {
      setError(err.response?.data?.error || "Failed to upload file");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const handleCreateFolder = async (e) => {
    e.preventDefault();
    if (!folderForm.name.trim()) {
      setError("Folder name is required");
      return;
    }

    try {
      console.log("Creating folder with parent_folder:", currentFolder);
      await createClassroomFolder(schoolId, classroomId, {
        name: folderForm.name,
        description: folderForm.description,
        parent_folder: currentFolder,
      });
      setShowFolderModal(false);
      setFolderForm({ name: "", description: "" });
      loadFiles(currentFolder);
      setToast({ message: "Folder created! 📁", type: "success" });
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create folder");
    }
  };

  const handleDeleteFile = async (file) => {
    try {
      const fileId = typeof file === "object" ? file.id : file;
      setDeleting(fileId);
      await deleteClassroomFile(schoolId, classroomId, fileId);
      loadFiles(currentFolder);
      setToast({ message: "File deleted", type: "success" });
    } catch (err) {
      setToast({ message: "Failed to delete file", type: "error" });
    } finally {
      setDeleting(null);
      setShowDeleteConfirm(false);
    }
  };

  const handleEditFile = (file) => {
    // Format date to YYYY-MM-DD for input type="date"
    let formattedDate = "";
    if (file.due_date) {
      formattedDate = file.due_date.split("T")[0];
    }

    setEditForm({
      id: file.id,
      name: file.name,
      description: file.description || "",
      category: file.category || "lecture",
      is_required: file.is_required || false,
      due_date: formattedDate,
    });
    setShowEditModal(true);
  };

  const handleUpdateFile = async (e) => {
    e.preventDefault();
    if (!editForm.id) return;

    try {
      setUploading(true);
      await updateFile(schoolId, classroomId, editForm.id, {
        name: editForm.name,
        description: editForm.description,
        category: editForm.category,
        is_visible_to_students: true, // Backend expects this field
        due_date: editForm.due_date || null,
        is_required: editForm.is_required,
      });
      setShowEditModal(false);
      loadFiles(currentFolder);
      setToast({ message: "File updated successfully! ✨", type: "success" });
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update file");
    } finally {
      setUploading(false);
    }
  };

  const handleEditAnnouncement = (announcement) => {
    setEditingAnnouncement(announcement);
    setAnnouncementForm({
      title: announcement.title,
      content: announcement.content,
      is_important: announcement.is_important,
    });
    setShowAnnouncementModal(true);
  };

  const handleCreateOrUpdateAnnouncement = async (e) => {
    e.preventDefault();
    setError("");
    if (!announcementForm.title.trim() || !announcementForm.content.trim()) {
      setError("Title and content are required");
      return;
    }

    try {
      if (editingAnnouncement) {
        await updateAnnouncement(
          schoolId,
          classroomId,
          editingAnnouncement.id,
          announcementForm,
        );
        setToast({ message: "Announcement updated! ✨", type: "success" });
      } else {
        await createAnnouncement(schoolId, classroomId, announcementForm);
        setToast({ message: "Announcement posted! 📢", type: "success" });
      }
      setShowAnnouncementModal(false);
      setEditingAnnouncement(null);
      setAnnouncementForm({ title: "", content: "", is_important: false });
      loadAnnouncements();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save announcement");
    }
  };

  const handleDeleteAnnouncement = async () => {
    if (!announcementToDelete) return;
    try {
      await deleteAnnouncement(schoolId, classroomId, announcementToDelete.id);
      loadAnnouncements();
      setToast({ message: "Announcement deleted", type: "success" });
    } catch (err) {
      setToast({ message: "Failed to delete announcement", type: "error" });
    } finally {
      setAnnouncementToDelete(null);
      setShowAnnouncementDeleteConfirm(false);
    }
  };

  const handleGenerateJoinCode = async () => {
    try {
      const response = await generateJoinCode(schoolId, classroomId);
      setJoinCode(response.join_code);
      setShowJoinCodeModal(true);
    } catch (err) {
      setToast({ message: "Failed to generate join code", type: "error" });
    }
  };

  const handleLogout = async () => {
    await kidsLogout();
    router.push("/kids/auth/login");
  };

  const loadAllSchoolStudents = async () => {
    try {
      const data = await getSchoolMembers(schoolId);
      // Filter out students already in classroom
      const enrolledIds = enrollments.map((e) => e.student || e.student_id);
      const availableStudents = data.students.filter(
        (s) => !enrolledIds.includes(s.id),
      );
      setAllSchoolStudents(availableStudents);
    } catch (err) {
      console.error("Failed to load school students:", err);
    }
  };

  const handleEnrollStudents = async () => {
    if (enrollSelection.length === 0) return;
    try {
      setUploading(true);
      await enrollStudents(schoolId, classroomId, enrollSelection);
      setShowEnrollModal(false);
      setEnrollSelection([]);
      await loadEnrollments();
      setToast({
        message: "Students enrolled successfully! 🎓",
        type: "success",
      });
    } catch (err) {
      setError(err.response?.data?.error || "Failed to enroll students");
    } finally {
      setUploading(false);
    }
  };

  const handleRemoveStudent = async () => {
    if (!studentToRemove) return;
    try {
      setUploading(true);
      const memberId =
        typeof studentToRemove.student === "object"
          ? studentToRemove.student.id
          : studentToRemove.student;

      await removeStudentFromClassroom(schoolId, classroomId, memberId);
      setShowStudentRemoveConfirm(false);
      setStudentToRemove(null);
      await loadEnrollments();
      setToast({ message: "Student removed from classroom", type: "success" });
    } catch (err) {
      setToast({ message: "Failed to remove student", type: "error" });
    } finally {
      setUploading(false);
    }
  };

  const handleEditStudentProfile = async (e) => {
    e.preventDefault();
    if (!studentToEdit) return;
    try {
      setUploading(true);
      // studentToEdit.student could be an ID or an object
      const memberId =
        typeof studentToEdit.student === "object"
          ? studentToEdit.student.id
          : studentToEdit.student;

      await updateMemberProfile(schoolId, studentEditForm, memberId);
      setShowStudentEditModal(false);
      setStudentToEdit(null);
      await loadEnrollments();
      setToast({ message: "Student profile updated! ✨", type: "success" });
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update profile");
    } finally {
      setUploading(false);
    }
  };

  const handleOpenEditStudent = (enrollment) => {
    setUploading(false);
    setError(null);
    setStudentToEdit(enrollment);
    setStudentEditForm({
      grade: enrollment.grade || "",
      student_id: enrollment.student_id || "",
      avatar_color: enrollment.avatar_color || "#7A48E6",
      avatar_emoji: enrollment.avatar_emoji || "🎒",
    });
    setShowStudentEditModal(true);
  };

  const handleSubmitAssignment = async (e) => {
    e.preventDefault();
    if (!submitForm.selectedFile || !submitForm.file_id) {
      setError("Please select a file to submit");
      return;
    }

    try {
      setUploading(true);
      setError("");

      const uploadedFile = await uploadFileToStorage(
        schoolId,
        submitForm.selectedFile,
        (progress) => setUploadProgress(progress),
      );

      await submitAssignment(schoolId, classroomId, submitForm.file_id, {
        name: submitForm.name || submitForm.selectedFile.name,
        file_url: uploadedFile.file_url,
        file_key: uploadedFile.key,
        file_size: submitForm.selectedFile.size,
        file_type: submitForm.selectedFile.type,
        notes: submitForm.description,
      });

      setShowSubmitModal(false);
      setSubmitForm({
        file_id: null,
        description: "",
        selectedFile: null,
        name: "",
      });
      loadSubmissions();
      setToast({
        message: "Assignment submitted successfully! 🎉",
        type: "success",
      });
    } catch (err) {
      console.error(err);
      setError(err.response?.data?.error || "Failed to submit assignment");
    } finally {
      setUploading(false);
      setUploadProgress(0);
    }
  };

  const canUpload =
    myRole === "principal" ||
    myRole === "teacher" ||
    (myRole === "student" && classroom?.allow_student_uploads);

  if (loading) {
    return <KidsLoading message="Loading classroom..." />;
  }

  console.log(classroom, "classroom");

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: classroom?.name },
      ]}
    >
      {/* Classroom Header */}
      <div
        className="rounded-3xl p-8 mb-8 text-white relative overflow-hidden"
        style={{ backgroundColor: classroom?.color || "#7A48E6" }}
      >
        <button
          onClick={() => router.push(`/kids/school/${schoolId}`)}
          className="absolute top-4 left-4 p-2 bg-white/20 rounded-full hover:bg-white/30 transition-colors"
        >
          ← Back
        </button>
        <div className="relative z-10 text-center">
          {/* <span className="text-6xl mb-4 block">{classroom?.icon || "📚"}</span> */}
          <h1 className="text-4xl font-bold mb-2">{classroom?.name}</h1>
          <p className="text-lg opacity-90">
            {classroom?.subject && `${classroom.subject} • `}
            {classroom?.grade && `${classroom.grade} • `}
            Teacher: {classroom?.teacher_name}
          </p>
          <div className="flex justify-center gap-4 mt-4">
            <span className="px-4 py-2 bg-white/20 rounded-full text-sm">
              {classroom?.total_students || 0} Students
            </span>
            <span className="px-4 py-2 bg-white/20 rounded-full text-sm">
              {classroom?.total_files || 0} Files
            </span>
          </div>
        </div>
      </div>

      {/* Tabs */}
      <div className="flex gap-2 mb-6 bg-card rounded-2xl p-2 shadow-sm">
        {[
          { id: "files", label: "Files", icon: "📁" },
          { id: "announcements", label: "Announcements", icon: "📢" },
          { id: "students", label: "Students", icon: "👥" },
          ...(myRole !== "student"
            ? [{ id: "submissions", label: "Submissions", icon: "📝" }]
            : []),
        ].map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex-1 py-3 px-6 rounded-xl font-semibold transition-all ${
              activeTab === tab.id
                ? "bg-kids-primary text-white shadow-lg"
                : "hover:bg-kids-primary hover:text-white"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {/* Files Tab */}
      {activeTab === "files" && (
        <div>
          {/* Actions */}
          <div className="flex flex-wrap gap-4 mb-6">
            {canUpload && (
              <>
                <KidsButton
                  variant="primary"
                  onClick={() => setShowUploadModal(true)}
                  icon="📤"
                >
                  Upload File
                </KidsButton>
                {(myRole === "principal" || myRole === "teacher") && (
                  <KidsButton
                    variant="secondary"
                    onClick={() => setShowFolderModal(true)}
                    icon="📁"
                  >
                    New Folder
                  </KidsButton>
                )}
              </>
            )}
          </div>

          {/* Breadcrumb */}
          {currentFolder && (
            <div className="flex items-center gap-2 mb-4">
              <button
                onClick={() => loadFiles(null)}
                className="text-kids-primary hover:underline cursor-pointer"
              >
                📁 Files
              </button>
              <span>/</span>
              <span className="text-foreground/60">Current Folder</span>
            </div>
          )}

          {/* Folders */}
          {folders.length > 0 && (
            <div className="mb-6">
              <h3 className="text-lg font-semibold text-foreground mb-3">
                📁 Folders
              </h3>
              <div className="grid grid-cols-2 md:grid-cols-4 lg:grid-cols-6 gap-4">
                {folders.map((folder) => (
                  <button
                    key={folder.id}
                    onClick={() => loadFiles(folder.id)}
                    className="p-4 bg-card rounded-2xl border-2 border-border cursor-pointer hover:border-kids-primary hover:shadow-lg transition-all text-center"
                  >
                    <span className="text-4xl block mb-2">📁</span>
                    <p className="font-semibold text-foreground truncate">
                      {folder.name}
                    </p>
                    <p className="text-xs text-foreground/60">
                      {folder.file_count || 0} files
                    </p>
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Files */}
          {files.length > 0 ? (
            <div>
              <h3 className="text-lg font-semibold text-foreground mb-3">
                📄 Files
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {files.map((file) => (
                  <FileCard
                    key={file.id}
                    file={file}
                    canEdit={
                      myRole === "principal" || file.uploaded_by === user?.id
                    }
                    canDelete={
                      myRole === "principal" || file.uploaded_by === user?.id
                    }
                    onPreview={handlePreview}
                    onEdit={handleEditFile}
                    onDelete={(file) => {
                      setDeleting(file.id);
                      setShowDeleteConfirm(true);
                    }}
                    onSubmit={
                      myRole === "student" && file.category === "assignment"
                        ? () => {
                            setSubmitForm({
                              ...submitForm,
                              file_id: file.id,
                            });
                            setShowSubmitModal(true);
                          }
                        : null
                    }
                  />
                ))}
              </div>
            </div>
          ) : (
            <KidsEmptyState
              icon="📁"
              title="No Files Yet"
              message={
                canUpload
                  ? "Upload your first file to get started!"
                  : "Your teacher hasn't uploaded any files yet."
              }
              action={
                canUpload && (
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
        </div>
      )}

      {/* Announcements Tab */}
      {activeTab === "announcements" && (
        <div>
          {(myRole === "principal" || myRole === "teacher") && (
            <div className="mb-6">
              <KidsButton
                variant="primary"
                onClick={() => setShowAnnouncementModal(true)}
                icon="📢"
              >
                Post Announcement
              </KidsButton>
            </div>
          )}

          {announcements.length > 0 ? (
            <div className="space-y-4">
              {announcements.map((announcement) => (
                <div
                  key={announcement.id}
                  className={`bg-card rounded-2xl p-6 ${
                    announcement.is_important
                      ? "border-2 border-border hover:border-kids-secondary transition-all duration-300 ease-in-out"
                      : ""
                  }`}
                >
                  <div className="flex items-start gap-4">
                    <span className="text-3xl">
                      {announcement.is_important ? "🚨" : "📢"}
                    </span>
                    <div className="flex-1">
                      <div className="flex items-center justify-between mb-2">
                        <h3 className="text-xl font-bold text-foreground">
                          {announcement.title}
                        </h3>
                        <div className="flex items-center gap-2">
                          {announcement.can_manage && (
                            <div className="flex gap-1 mr-2">
                              <button
                                onClick={() =>
                                  handleEditAnnouncement(announcement)
                                }
                                className="p-2 hover:bg-kids-primary/10 rounded-lg text-kids-primary transition-colors"
                                title="Edit"
                              >
                                ✏️
                              </button>
                              <button
                                onClick={() => {
                                  setAnnouncementToDelete(announcement);
                                  setShowAnnouncementDeleteConfirm(true);
                                }}
                                className="p-2 hover:bg-red-500/10 rounded-lg text-red-500 transition-colors"
                                title="Delete"
                              >
                                🗑️
                              </button>
                            </div>
                          )}
                          {announcement.is_important && (
                            <span className="px-3 py-1 bg-kids-secondary/10 text-kids-secondary rounded-full text-xs font-semibold">
                              Important
                            </span>
                          )}
                        </div>
                      </div>
                      <p className="text-foreground/60">
                        {announcement.content}
                      </p>
                      <p className="text-sm text-foreground/60 mt-3">
                        Posted by {announcement.author_name} •{" "}
                        {new Date(announcement.created_at).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <KidsEmptyState
              icon="📢"
              title="No Announcements"
              message="There are no announcements yet."
              action={
                (myRole === "principal" || myRole === "teacher") && (
                  <KidsButton
                    variant="primary"
                    onClick={() => setShowAnnouncementModal(true)}
                    icon="📢"
                  >
                    Post Announcement
                  </KidsButton>
                )
              }
            />
          )}
        </div>
      )}

      {/* Students Tab */}
      {activeTab === "students" && (
        <div>
          {(myRole === "principal" || myRole === "teacher") && (
            <div className="flex gap-4 mb-6">
              <KidsButton
                variant="primary"
                onClick={() => {
                  loadAllSchoolStudents();
                  setShowEnrollModal(true);
                }}
                icon="➕"
              >
                Enroll Students
              </KidsButton>
              <KidsButton
                variant="secondary"
                onClick={handleGenerateJoinCode}
                icon="🔗"
              >
                Get Join Code
              </KidsButton>
            </div>
          )}

          {enrollments.length > 0 ? (
            <div className="bg-card rounded-2xl p-6">
              <h3 className="text-lg font-semibold text-foreground mb-4">
                👥 Enrolled Students ({enrollments.length})
              </h3>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                {enrollments.map((enrollment) => (
                  <MemberCard
                    key={enrollment.id}
                    member={enrollment}
                    onEdit={
                      myRole === "principal" || myRole === "teacher"
                        ? () => handleOpenEditStudent(enrollment)
                        : null
                    }
                    onRemove={
                      myRole === "principal" || myRole === "teacher"
                        ? () => {
                            setStudentToRemove(enrollment);
                            setShowStudentRemoveConfirm(true);
                          }
                        : null
                    }
                    className="cursor-pointer"
                    onClick={() => handleStudentPreview(enrollment)}
                  />
                ))}
              </div>
            </div>
          ) : (
            <KidsEmptyState
              icon="👥"
              title="No Students Yet"
              message="Share the classroom join code to invite students."
              action={
                (myRole === "principal" || myRole === "teacher") && (
                  <KidsButton
                    variant="primary"
                    onClick={handleGenerateJoinCode}
                    icon="🔗"
                  >
                    Get Join Code
                  </KidsButton>
                )
              }
            />
          )}
        </div>
      )}

      {/* Submissions Tab */}
      {activeTab === "submissions" && myRole !== "student" && (
        <div>
          {submissions.length > 0 ? (
            <div className="space-y-4">
              {submissions.map((submission) => (
                <div
                  key={submission.id}
                  onClick={() => handlePreview(submission)}
                  className="bg-white rounded-2xl p-6 flex items-center justify-between cursor-pointer hover:shadow-lg transition-all"
                >
                  <div className="flex items-center gap-4">
                    <span className="text-3xl">📝</span>
                    <div>
                      <p className="font-semibold text-gray-800">
                        {submission.name}
                      </p>
                      <p className="text-sm text-gray-500">
                        Submitted by {submission.student_name} •{" "}
                        {new Date(submission.submitted_at).toLocaleDateString()}
                      </p>
                      {submission.notes && (
                        <p className="text-sm text-gray-600 mt-1">
                          {submission.notes}
                        </p>
                      )}
                    </div>
                  </div>
                  <div className="flex items-center gap-4">
                    <span
                      className={`px-3 py-1 rounded-full text-sm font-semibold capitalize ${
                        submission.status === "submitted"
                          ? "bg-yellow-100 text-yellow-700"
                          : submission.status === "reviewed"
                            ? "bg-green-100 text-green-700"
                            : "bg-red-100 text-red-700"
                      }`}
                    >
                      {submission.status}
                    </span>
                    {submission.grade && (
                      <span className="text-2xl font-bold text-kids-primary">
                        {submission.grade}
                      </span>
                    )}
                  </div>
                </div>
              ))}
            </div>
          ) : (
            <KidsEmptyState
              icon="📝"
              title="No Submissions Yet"
              message="Students haven't submitted any assignments yet."
            />
          )}
        </div>
      )}

      {/* Upload File Modal */}
      <KidsModal
        isOpen={showUploadModal}
        onClose={() => setShowUploadModal(false)}
        title="Upload File"
        icon="📤"
        size="lg"
      >
        <form onSubmit={handleUpload} className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* File Drop Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-3 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
              uploadForm.selectedFile
                ? "border-green-400 bg-green-50"
                : "border-gray-300 hover:border-kids-primary hover:bg-purple-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={handleFileSelect}
              className="hidden"
            />
            {uploadForm.selectedFile ? (
              <div>
                <span className="text-5xl block mb-2">✅</span>
                <p className="font-semibold text-gray-700">
                  {uploadForm.selectedFile.name}
                </p>
                <p className="text-sm text-gray-500">
                  {(uploadForm.selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            ) : (
              <div>
                <span className="text-5xl block mb-2">📁</span>
                <p className="font-semibold text-gray-700">
                  Click to select a file
                </p>
                <p className="text-sm text-gray-500">or drag and drop</p>
              </div>
            )}
          </div>

          {/* Upload Progress */}
          {uploading && (
            <div className="bg-kids-primary/10 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-kids-primary">
                  Uploading...
                </span>
                <span className="text-sm font-semibold text-kids-primary">
                  {uploadProgress}%
                </span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-kids-primary transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <KidsInput
            label="File Name"
            icon="📄"
            value={uploadForm.name}
            onChange={(e) =>
              setUploadForm({ ...uploadForm, name: e.target.value })
            }
            placeholder="Enter file name"
          />

          <KidsTextarea
            label="Description"
            value={uploadForm.description}
            onChange={(e) =>
              setUploadForm({ ...uploadForm, description: e.target.value })
            }
            placeholder="What is this file about?"
          />

          <KidsSelect
            label="Category"
            icon="🏷️"
            value={uploadForm.category}
            onChange={(e) =>
              setUploadForm({ ...uploadForm, category: e.target.value })
            }
            options={[
              { value: "lecture", label: "📚 Lecture Material" },
              { value: "assignment", label: "📋 Assignment" },
              { value: "homework", label: "📝 Homework" },
              { value: "notes", label: "📒 Notes" },
              { value: "video", label: "🎬 Video" },
              { value: "other", label: "📎 Other" },
            ]}
          />

          {uploadForm.category === "assignment" && (
            <>
              <KidsInput
                label="Due Date"
                type="date"
                icon="📅"
                value={uploadForm.due_date}
                onChange={(e) =>
                  setUploadForm({ ...uploadForm, due_date: e.target.value })
                }
              />
              <KidsCheckbox
                label="Required Assignment"
                checked={uploadForm.is_required}
                onChange={(e) =>
                  setUploadForm({
                    ...uploadForm,
                    is_required: e.target.checked,
                  })
                }
              />
            </>
          )}

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowUploadModal(false)}
              disabled={uploading}
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              className="flex-1"
              loading={uploading}
            >
              Upload File
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Edit File Modal */}
      <KidsModal
        isOpen={showEditModal}
        onClose={() => setShowEditModal(false)}
        title="Edit File Details"
        icon="✏️"
        size="lg"
      >
        <form onSubmit={handleUpdateFile} className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          <KidsInput
            label="File Name"
            icon="📄"
            value={editForm.name}
            onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
            placeholder="Enter file name"
          />

          <KidsTextarea
            label="Description"
            value={editForm.description}
            onChange={(e) =>
              setEditForm({ ...editForm, description: e.target.value })
            }
            placeholder="What is this file about?"
          />

          <KidsSelect
            label="Category"
            icon="🏷️"
            value={editForm.category}
            onChange={(e) =>
              setEditForm({ ...editForm, category: e.target.value })
            }
            options={[
              { value: "lecture", label: "📚 Lecture Material" },
              { value: "assignment", label: "📋 Assignment" },
              { value: "homework", label: "📝 Homework" },
              { value: "notes", label: "📒 Notes" },
              { value: "video", label: "🎬 Video" },
              { value: "other", label: "📎 Other" },
            ]}
          />

          {editForm.category === "assignment" && (
            <>
              <KidsInput
                label="Due Date"
                type="date"
                icon="📅"
                value={editForm.due_date}
                onChange={(e) =>
                  setEditForm({ ...editForm, due_date: e.target.value })
                }
              />
              <KidsCheckbox
                label="Required Assignment"
                checked={editForm.is_required}
                onChange={(e) =>
                  setEditForm({
                    ...editForm,
                    is_required: e.target.checked,
                  })
                }
              />
            </>
          )}

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowEditModal(false)}
              disabled={uploading}
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              className="flex-1"
              loading={uploading}
            >
              Update Details
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Create Folder Modal */}
      <KidsModal
        isOpen={showFolderModal}
        onClose={() => setShowFolderModal(false)}
        title="Create Folder"
        icon="📁"
      >
        <form onSubmit={handleCreateFolder} className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          <KidsInput
            label="Folder Name *"
            icon="📁"
            value={folderForm.name}
            onChange={(e) =>
              setFolderForm({ ...folderForm, name: e.target.value })
            }
            placeholder="e.g., Week 1 Materials"
          />

          <KidsTextarea
            label="Description"
            value={folderForm.description}
            onChange={(e) =>
              setFolderForm({ ...folderForm, description: e.target.value })
            }
            placeholder="What will this folder contain?"
          />

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowFolderModal(false)}
            >
              Cancel
            </KidsButton>
            <KidsButton type="submit" variant="primary" className="flex-1">
              Create Folder
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Post Announcement Modal */}
      <KidsModal
        isOpen={showAnnouncementModal}
        onClose={() => {
          setShowAnnouncementModal(false);
          setEditingAnnouncement(null);
          setAnnouncementForm({ title: "", content: "", is_important: false });
        }}
        title={editingAnnouncement ? "Edit Announcement" : "Post Announcement"}
        icon={editingAnnouncement ? "✏️" : "📢"}
      >
        <form onSubmit={handleCreateOrUpdateAnnouncement} className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          <KidsInput
            label="Title *"
            icon="📝"
            value={announcementForm.title}
            onChange={(e) =>
              setAnnouncementForm({
                ...announcementForm,
                title: e.target.value,
              })
            }
            placeholder="Announcement title"
          />

          <KidsTextarea
            label="Content *"
            value={announcementForm.content}
            onChange={(e) =>
              setAnnouncementForm({
                ...announcementForm,
                content: e.target.value,
              })
            }
            placeholder="What would you like to announce?"
            rows={4}
          />

          <KidsCheckbox
            label="Mark as Important"
            checked={announcementForm.is_important}
            onChange={(e) =>
              setAnnouncementForm({
                ...announcementForm,
                is_important: e.target.checked,
              })
            }
          />

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => {
                setShowAnnouncementModal(false);
                setEditingAnnouncement(null);
                setAnnouncementForm({
                  title: "",
                  content: "",
                  is_important: false,
                });
              }}
            >
              Cancel
            </KidsButton>
            <KidsButton type="submit" variant="primary" className="flex-1">
              {editingAnnouncement ? "Update" : "Post"} Announcement{" "}
              {/* {editingAnnouncement ? "✨" : "📢"} */}
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Join Code Modal */}
      <KidsModal
        isOpen={showJoinCodeModal}
        onClose={() => setShowJoinCodeModal(false)}
        title="Classroom Join Code"
        icon="🔗"
      >
        <div className="text-center py-4">
          <p className="text-gray-600 mb-4">
            Share this code with students to join:
          </p>
          <div className="bg-kids-primary/10 rounded-2xl p-6 mb-4">
            <p className="text-4xl font-bold text-kids-primary tracking-widest">
              {joinCode}
            </p>
          </div>
          <p className="text-sm text-gray-500">
            Students can enter this code to join the classroom
          </p>
        </div>
        <KidsButton
          variant="primary"
          className="w-full"
          onClick={() => {
            navigator.clipboard.writeText(joinCode);
            setToast({ message: "Code copied to clipboard!", type: "success" });
          }}
          icon="📋"
        >
          Copy Code
        </KidsButton>
      </KidsModal>

      <KidsModal
        isOpen={isStudentPreview}
        onClose={() => setIsStudentPreview(false)}
        title="Student Information"
        icon="🔗"
      >
        <div>
          <div className="flex flex-col justify-center items-center">
            <div
              className={`w-16 h-16 rounded-xl overflow-hidden flex justify-center items-center text-4xl`}
              style={{ backgroundColor: selectedStudentPreview?.avatar_color }}
            >
              {selectedStudentPreview?.avatar_emoji}
            </div>
            <h2 className="text-black font-bold text-2xl mt-2">
              {selectedStudentPreview?.student_name}
            </h2>
            <p className="text-gray-500">
              {selectedStudentPreview?.student_email}
            </p>
          </div>
          <div className="flex items-center justify-between px-12 mt-4">
            <div>
              <h2 className="text-gray-500">Class</h2>
              <h2 className="text-black font-bold">
                {selectedStudentPreview?.classroom_name}
              </h2>
            </div>
            <div>
              <h2 className="text-gray-500">Enrolled At</h2>
              <h2 className="text-black font-bold">
                {selectedStudentPreview?.enrolled_at &&
                  new Date(selectedStudentPreview.enrolled_at).toDateString()}
              </h2>
            </div>
          </div>
        </div>
      </KidsModal>

      {/* Enrollment Modal */}
      <KidsModal
        isOpen={showEnrollModal}
        onClose={() => setShowEnrollModal(false)}
        title="Enroll Students"
        icon="🎓"
        size="lg"
      >
        <div className="space-y-4">
          <p className="text-gray-500">
            Select students from the school to add to this classroom.
          </p>
          <div className="max-h-96 overflow-y-auto space-y-2 pr-2">
            {allSchoolStudents.length > 0 ? (
              allSchoolStudents.map((student) => (
                <div
                  key={student.id}
                  className={`flex items-center gap-3 p-3 rounded-xl border-2 transition-all cursor-pointer ${
                    enrollSelection.includes(student.id)
                      ? "border-kids-primary bg-kids-primary/5"
                      : "border-border hover:border-kids-primary/30"
                  }`}
                  onClick={() => {
                    if (enrollSelection.includes(student.id)) {
                      setEnrollSelection(
                        enrollSelection.filter((id) => id !== student.id),
                      );
                    } else {
                      setEnrollSelection([...enrollSelection, student.id]);
                    }
                  }}
                >
                  <MemberAvatar member={student} size="sm" />
                  <div className="flex-1">
                    <p className="font-semibold">{student.full_name}</p>
                    <p className="text-xs text-foreground/60">
                      {student.email}
                    </p>
                  </div>
                  <div
                    className={`w-6 h-6 rounded-full border-2 flex items-center justify-center ${
                      enrollSelection.includes(student.id)
                        ? "bg-kids-primary border-kids-primary"
                        : "border-gray-300"
                    }`}
                  >
                    {enrollSelection.includes(student.id) && (
                      <span className="text-white text-xs">✓</span>
                    )}
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center py-8 bg-gray-50 rounded-2xl border-2 border-dashed border-border">
                <span className="text-4xl block mb-2">🎈</span>
                <p className="font-medium text-gray-500">
                  All school students are already enrolled!
                </p>
              </div>
            )}
          </div>
          <div className="flex gap-4 pt-4">
            <KidsButton
              variant="outline"
              className="flex-1"
              onClick={() => setShowEnrollModal(false)}
            >
              Cancel
            </KidsButton>
            <KidsButton
              variant="primary"
              className="flex-1"
              disabled={enrollSelection.length === 0}
              loading={uploading}
              onClick={handleEnrollStudents}
            >
              Enroll Selected ({enrollSelection.length})
            </KidsButton>
          </div>
        </div>
      </KidsModal>

      {/* Edit Student Modal */}
      <KidsModal
        isOpen={showStudentEditModal}
        onClose={() => setShowStudentEditModal(false)}
        title="Edit Student Profile"
        icon="✏️"
      >
        <form onSubmit={handleEditStudentProfile} className="space-y-4">
          <div className="flex justify-center mb-6">
            <div
              className="w-20 h-20 rounded-2xl flex items-center justify-center text-4xl shadow-lg border-4 border-white dark:border-gray-800"
              style={{ backgroundColor: studentEditForm.avatar_color }}
            >
              {studentEditForm.avatar_emoji}
            </div>
          </div>

          <KidsInput
            label="Student Grade"
            icon="🎓"
            value={studentEditForm.grade}
            onChange={(e) =>
              setStudentEditForm({ ...studentEditForm, grade: e.target.value })
            }
            placeholder="e.g., 5th Grade"
          />

          <KidsInput
            label="Student ID"
            icon="🆔"
            value={studentEditForm.student_id}
            onChange={(e) =>
              setStudentEditForm({
                ...studentEditForm,
                student_id: e.target.value,
              })
            }
            placeholder="School ID number"
          />

          <KidsEmojiPicker
            label="Avatar Emoji"
            value={studentEditForm.avatar_emoji}
            onChange={(emoji) =>
              setStudentEditForm({ ...studentEditForm, avatar_emoji: emoji })
            }
          />

          <KidsColorPicker
            label="Avatar Color"
            value={studentEditForm.avatar_color}
            onChange={(color) =>
              setStudentEditForm({ ...studentEditForm, avatar_color: color })
            }
          />

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowStudentEditModal(false)}
              disabled={uploading}
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              className="flex-1"
              loading={uploading}
            >
              Save Changes
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Submit Assignment Modal */}
      <KidsModal
        isOpen={showSubmitModal}
        onClose={() => setShowSubmitModal(false)}
        title="Submit Assignment"
        icon="📝"
        size="lg"
      >
        <form onSubmit={handleSubmitAssignment} className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          {/* File Drop Zone */}
          <div
            onClick={() => fileInputRef.current?.click()}
            className={`border-3 border-dashed rounded-2xl p-8 text-center cursor-pointer transition-all ${
              submitForm.selectedFile
                ? "border-green-400 bg-green-50"
                : "border-gray-300 hover:border-kids-primary hover:bg-purple-50"
            }`}
          >
            <input
              ref={fileInputRef}
              type="file"
              onChange={(e) => {
                const file = e.target.files[0];
                if (file) {
                  setSubmitForm({
                    ...submitForm,
                    selectedFile: file,
                    name: file.name,
                  });
                }
              }}
              className="hidden"
            />
            {submitForm.selectedFile ? (
              <div>
                <span className="text-5xl block mb-2">✅</span>
                <p className="font-semibold text-gray-700">
                  {submitForm.selectedFile.name}
                </p>
                <p className="text-sm text-gray-500">
                  {(submitForm.selectedFile.size / 1024 / 1024).toFixed(2)} MB
                </p>
              </div>
            ) : (
              <div>
                <span className="text-5xl block mb-2">📁</span>
                <p className="font-semibold text-gray-700">
                  Click to select your work
                </p>
                <p className="text-sm text-gray-500">or drag and drop</p>
              </div>
            )}
          </div>

          {/* Upload Progress */}
          {uploading && (
            <div className="bg-kids-primary/10 rounded-xl p-4">
              <div className="flex items-center justify-between mb-2">
                <span className="text-sm font-semibold text-kids-primary">
                  Uploading...
                </span>
                <span className="text-sm font-semibold text-kids-primary">
                  {uploadProgress}%
                </span>
              </div>
              <div className="h-2 bg-gray-200 rounded-full overflow-hidden">
                <div
                  className="h-full bg-kids-primary transition-all duration-300"
                  style={{ width: `${uploadProgress}%` }}
                />
              </div>
            </div>
          )}

          <KidsTextarea
            label="Notes (Optional)"
            value={submitForm.description}
            onChange={(e) =>
              setSubmitForm({ ...submitForm, description: e.target.value })
            }
            placeholder="Add any notes for your teacher..."
          />

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowSubmitModal(false)}
              disabled={uploading}
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              className="flex-1"
              loading={uploading}
              disabled={!submitForm.selectedFile}
            >
              Submit Assignment
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Delete Confirmation */}
      <KidsConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={() => handleDeleteFile(deleting)}
        title="Delete File?"
        message="Are you sure you want to delete this file? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
        variant="danger"
      />

      <KidsConfirmDialog
        isOpen={showStudentRemoveConfirm}
        onClose={() => setShowStudentRemoveConfirm(false)}
        onConfirm={handleRemoveStudent}
        title="Remove Student?"
        message="Are you sure you want to remove this student from the classroom? They will lose access to all classroom materials."
        confirmText="Remove"
        cancelText="Cancel"
        variant="danger"
      />

      <KidsConfirmDialog
        isOpen={showAnnouncementDeleteConfirm}
        onClose={() => setShowAnnouncementDeleteConfirm(false)}
        onConfirm={handleDeleteAnnouncement}
        title="Delete Announcement?"
        message="Are you sure you want to delete this announcement? This action cannot be undone."
        confirmText="Delete"
        cancelText="Cancel"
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
        />
      )}

      {/* Toast */}
      {toast && (
        <KidsToast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </KidsLayout>
  );
}
