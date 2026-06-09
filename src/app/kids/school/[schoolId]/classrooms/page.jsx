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
import { KidsStatsCard, ClassroomCard } from "@/components/ui/kids/kids-card";
import KidsModal, {
  KidsLoading,
  KidsEmptyState,
  KidsConfirmDialog,
} from "@/components/ui/kids/kids-modal";
import KidsInput, {
  KidsTextarea,
  KidsSelect,
  KidsColorPicker,
  KidsEmojiPicker,
  KidsCheckbox,
} from "@/components/ui/kids/kids-input";
import { KidsSearchBar, KidsBadge } from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getClassrooms,
  createClassroom,
  updateClassroom,
  archiveClassroom,
  unarchiveClassroom,
  getTeachers,
} from "@/lib/kidsService";

export default function ClassroomsPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [teachers, setTeachers] = useState([]);
  const [archivedClassroom, setArchivedClassroom] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("active");

  // Modal states
  const [showCreateModal, setShowCreateModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedClassroom, setSelectedClassroom] = useState(null);

  // Form states
  const [classroomForm, setClassroomForm] = useState({
    name: "",
    description: "",
    subject: "",
    grade: "",
    color: "#7A48E6",
    icon: "📚",
    allow_student_uploads: false,
    teacher_id: "",
  });

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (schoolId) {
      loadData();
    }
  }, [schoolId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const [schoolData, classroomsData] = await Promise.all([
        getSchoolDetails(schoolId),
        getClassrooms(schoolId),
      ]);

      if (schoolData.my_role !== "principal") {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      setSchool(schoolData);
      setMember(schoolData.member);
      setClassrooms(classroomsData);
      console.log(schoolData, "schoolData");

      if (schoolData?.member?.role === "principal") {
        const teachersData = await getTeachers(schoolId);
        console.log(teachersData, "teachersData");
        setTeachers(teachersData?.teachers);
      }
      // setArchivedClassroom(classroomsData?.archived_classrooms);
    } catch (err) {
      console.error("Failed to load classrooms:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  console.log(classrooms, "classrooms");
  console.log(teachers, "teachers");

  const handleCreateClassroom = async (e) => {
    e.preventDefault();
    if (!classroomForm.name.trim()) {
      setError("Classroom name is required");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await createClassroom(schoolId, classroomForm);
      setShowCreateModal(false);
      resetForm();
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create classroom");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditClassroom = async (e) => {
    e.preventDefault();
    if (!classroomForm.name.trim()) {
      setError("Classroom name is required");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await updateClassroom(schoolId, selectedClassroom.id, classroomForm);
      setShowEditModal(false);
      setSelectedClassroom(null);
      resetForm();
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update classroom");
    } finally {
      setSubmitting(false);
    }
  };

  const handleArchiveClassroom = async () => {
    try {
      setSubmitting(true);
      await archiveClassroom(schoolId, selectedClassroom.id);
      setShowDeleteConfirm(false);
      setSelectedClassroom(null);
      loadData();
    } catch (err) {
      console.error("Failed to archive classroom:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const handleUnarchiveClassroom = async (classroom) => {
    try {
      await unarchiveClassroom(schoolId, classroom.id);
      loadData();
    } catch (err) {
      console.error("Failed to unarchive classroom:", err);
    }
  };

  const resetForm = () => {
    setClassroomForm({
      name: "",
      description: "",
      subject: "",
      grade: "",
      color: "#7A48E6",
      icon: "📚",
      allow_student_uploads: false,
      teacher_id: "",
    });
  };

  const openEditModal = (classroom) => {
    setSelectedClassroom(classroom);
    setClassroomForm({
      name: classroom.name || "",
      description: classroom.description || "",
      subject: classroom.subject || "",
      grade: classroom.grade || "",
      color: classroom.color || "#7A48E6",
      icon: classroom.icon || "📚",
      allow_student_uploads: classroom.allow_student_uploads || false,
      teacher_id: classroom.teacher || "",
    });
    setShowEditModal(true);
  };

  const activeClassrooms = classrooms.filter((c) => !c.is_archived);
  const archivedClassrooms = classrooms.filter((c) => c.is_archived);

  const filteredClassrooms = (
    activeTab === "active" ? activeClassrooms : archivedClassrooms
  ).filter(
    (classroom) =>
      classroom.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      classroom.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      classroom.grade?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const tabs = [
    {
      id: "active",
      label: "Active Classrooms",
      icon: "🏫",
      count: activeClassrooms.length,
    },
    {
      id: "archived",
      label: "Archived",
      icon: "📦",
      count: archivedClassrooms.length,
    },
  ];

  const subjectOptions = [
    { value: "", label: "Select Subject" },
    { value: "Mathematics", label: "Mathematics" },
    { value: "Science", label: "Science" },
    { value: "English", label: "English" },
    { value: "History", label: "History" },
    { value: "Geography", label: "Geography" },
    { value: "Art", label: "Art" },
    { value: "Music", label: "Music" },
    { value: "Physical Education", label: "Physical Education" },
    { value: "Computer Science", label: "Computer Science" },
    { value: "Other", label: "Other" },
  ];

  if (loading) {
    return <KidsLoading message="Loading classrooms..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "Classrooms" },
      ]}
    >
      <KidsPageHeader
        title="Classrooms"
        subtitle="Principal Dashboard"
        // icon="🏫"
        actions={
          <KidsButton
            variant="tertiary"
            onClick={() => setShowCreateModal(true)}
            icon="➕"
          >
            Create Classroom
          </KidsButton>
        }
      >
        <p className="text-white/80">Manage all classrooms in your school</p>
      </KidsPageHeader>

      {/* Stats */}
      <KidsGrid cols={4}>
        <KidsStatsCard
          title="Total Classrooms"
          value={classrooms.length}
          icon="🏫"
          color="#7A48E6"
        />
        <KidsStatsCard
          title="Active Classrooms"
          value={activeClassrooms.length}
          icon="✅"
          color="#10B981"
        />
        <KidsStatsCard
          title="Total Students"
          value={classrooms.reduce(
            (acc, c) => acc + (c.total_students || 0),
            0,
          )}
          icon="🎒"
          color="#5B8CFF"
        />
        <KidsStatsCard
          title="Total Files"
          value={classrooms.reduce((acc, c) => acc + (c.total_files || 0), 0)}
          icon="📁"
          color="#E8469C"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 my-6">
        <KidsSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search classrooms by name, subject, or grade..."
          className="flex-1"
        />
        {member?.role === "principal" && (
          <KidsButton
            variant="tertiary"
            onClick={() => setShowCreateModal(true)}
            icon="➕"
          >
            Create Classroom
          </KidsButton>
        )}
      </div>

      {/* Tabs */}
      <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Classrooms Grid */}
      {filteredClassrooms.length > 0 ? (
        <KidsGrid cols={3}>
          {filteredClassrooms.map((classroom) => (
            <div key={classroom.id} className="relative group">
              <ClassroomCard
                classroom={classroom}
                onClick={() =>
                  router.push(
                    `/kids/school/${schoolId}/classroom/${classroom.id}`,
                  )
                }
              />
              {/* Action buttons overlay */}
              <div className="absolute top-4 right-4 opacity-0 group-hover:opacity-100 transition-opacity flex gap-2">
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    openEditModal(classroom);
                  }}
                  className="w-8 h-8 rounded-lg bg-white/90 flex items-center justify-center hover:bg-white transition-colors shadow-md"
                >
                  ✏️
                </button>
                {activeTab === "active" ? (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      setSelectedClassroom(classroom);
                      setShowDeleteConfirm(true);
                    }}
                    className="w-8 h-8 rounded-lg bg-white/90 flex items-center justify-center hover:bg-white transition-colors shadow-md text-red-500"
                    title="Archive"
                  >
                    📦
                  </button>
                ) : (
                  <button
                    onClick={(e) => {
                      e.stopPropagation();
                      handleUnarchiveClassroom(classroom);
                    }}
                    className="w-8 h-8 rounded-lg bg-white/90 flex items-center justify-center hover:bg-white transition-colors shadow-md text-green-500"
                    title="Unarchive"
                  >
                    ♻️
                  </button>
                )}
              </div>
            </div>
          ))}
        </KidsGrid>
      ) : (
        <KidsEmptyState
          icon="🏫"
          title={
            activeTab === "active"
              ? "No Active Classrooms"
              : "No Archived Classrooms"
          }
          message={
            searchQuery
              ? "Try adjusting your search terms"
              : activeTab === "active"
                ? "Create your first classroom to get started!"
                : "Archived classrooms will appear here"
          }
          action={
            activeTab === "active" &&
            !searchQuery && (
              <KidsButton
                variant="primary"
                onClick={() => setShowCreateModal(true)}
                icon="➕"
              >
                Create Classroom
              </KidsButton>
            )
          }
        />
      )}

      {/* Create Classroom Modal */}
      <KidsModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          resetForm();
          setError("");
        }}
        title="Create Classroom"
        icon="🏫"
        size="lg"
      >
        <form
          onSubmit={handleCreateClassroom}
          className="space-y-4 overflow-y-auto scrollbar-hide"
        >
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          <KidsInput
            label="Classroom Name"
            icon="📝"
            value={classroomForm.name}
            onChange={(e) =>
              setClassroomForm({ ...classroomForm, name: e.target.value })
            }
            placeholder="e.g., Math 101"
            required
          />

          <KidsTextarea
            label="Description"
            value={classroomForm.description}
            onChange={(e) =>
              setClassroomForm({
                ...classroomForm,
                description: e.target.value,
              })
            }
            placeholder="What will students learn in this classroom?"
            rows={3}
          />

          <div className="grid grid-cols-2 gap-4">
            <KidsSelect
              label="Subject"
              icon="📚"
              value={classroomForm.subject}
              onChange={(e) =>
                setClassroomForm({ ...classroomForm, subject: e.target.value })
              }
              options={subjectOptions}
            />
            <KidsInput
              label="Grade"
              icon="🎓"
              value={classroomForm.grade}
              onChange={(e) =>
                setClassroomForm({ ...classroomForm, grade: e.target.value })
              }
              placeholder="e.g., Grade 5"
            />
          </div>

          <KidsColorPicker
            label="Classroom Color"
            value={classroomForm.color}
            onChange={(color) => setClassroomForm({ ...classroomForm, color })}
          />

          <KidsEmojiPicker
            label="Classroom Icon"
            value={classroomForm.icon}
            onChange={(icon) => setClassroomForm({ ...classroomForm, icon })}
          />

          <KidsCheckbox
            label="Allow students to upload files"
            checked={classroomForm.allow_student_uploads}
            onChange={(e) =>
              setClassroomForm({
                ...classroomForm,
                allow_student_uploads: e.target.checked,
              })
            }
          />

          {member?.role === "principal" && (
            <KidsSelect
              label="Assign Teacher"
              icon="👩‍🏫"
              value={classroomForm.teacher_id || "PRINCIPAL"}
              onChange={(e) => {
                const val = e.target.value;
                setClassroomForm({
                  ...classroomForm,
                  teacher_id: val === "PRINCIPAL" ? "" : val,
                });
              }}
              options={[
                { value: "PRINCIPAL", label: "Assign to me (Principal)" },
                ...(teachers || []).map((t) => ({
                  value: t.id,
                  label: t.full_name || t.user.email,
                })),
              ]}
            />
          )}

          <div className="flex gap-3 pt-4">
            <KidsButton
              type="button"
              variant="ghost"
              onClick={() => {
                setShowCreateModal(false);
                resetForm();
              }}
              className="flex-1"
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              loading={submitting}
              className="flex-1"
              icon="✨"
            >
              Create Classroom
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Edit Classroom Modal */}
      <KidsModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedClassroom(null);
          resetForm();
          setError("");
        }}
        title="Edit Classroom"
        icon="✏️"
        size="lg"
      >
        <form onSubmit={handleEditClassroom} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          <KidsInput
            label="Classroom Name"
            icon="📝"
            value={classroomForm.name}
            onChange={(e) =>
              setClassroomForm({ ...classroomForm, name: e.target.value })
            }
            placeholder="e.g., Math 101"
            required
          />

          <KidsTextarea
            label="Description"
            value={classroomForm.description}
            onChange={(e) =>
              setClassroomForm({
                ...classroomForm,
                description: e.target.value,
              })
            }
            placeholder="What will students learn in this classroom?"
            rows={3}
          />

          <div className="grid grid-cols-2 gap-4">
            <KidsSelect
              label="Subject"
              icon="📚"
              value={classroomForm.subject}
              onChange={(e) =>
                setClassroomForm({ ...classroomForm, subject: e.target.value })
              }
              options={subjectOptions}
            />
            <KidsInput
              label="Grade"
              icon="🎓"
              value={classroomForm.grade}
              onChange={(e) =>
                setClassroomForm({ ...classroomForm, grade: e.target.value })
              }
              placeholder="e.g., Grade 5"
            />
          </div>

          <KidsColorPicker
            label="Classroom Color"
            value={classroomForm.color}
            onChange={(color) => setClassroomForm({ ...classroomForm, color })}
          />

          <KidsEmojiPicker
            label="Classroom Icon"
            value={classroomForm.icon}
            onChange={(icon) => setClassroomForm({ ...classroomForm, icon })}
          />

          <KidsCheckbox
            label="Allow students to upload files"
            checked={classroomForm.allow_student_uploads}
            onChange={(e) =>
              setClassroomForm({
                ...classroomForm,
                allow_student_uploads: e.target.checked,
              })
            }
          />

          {member?.role === "principal" && (
            <KidsSelect
              label="Assign Teacher"
              icon="👩‍🏫"
              value={classroomForm.teacher_id || "PRINCIPAL"}
              onChange={(e) => {
                const val = e.target.value;
                setClassroomForm({
                  ...classroomForm,
                  teacher_id: val === "PRINCIPAL" ? "" : val,
                });
              }}
              options={[
                { value: "PRINCIPAL", label: "Assign to me (Principal)" },
                ...(teachers || []).map((t) => ({
                  value: t.id,
                  label: t.full_name || t.user.email,
                })),
              ]}
            />
          )}

          <div className="flex gap-3 pt-4">
            <KidsButton
              type="button"
              variant="ghost"
              onClick={() => {
                setShowEditModal(false);
                setSelectedClassroom(null);
                resetForm();
              }}
              className="flex-1"
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              loading={submitting}
              className="flex-1"
              icon="💾"
            >
              Save Changes
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Archive Confirmation */}
      <KidsConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedClassroom(null);
        }}
        onConfirm={handleArchiveClassroom}
        title="Archive Classroom?"
        message={`Are you sure you want to archive "${selectedClassroom?.name}"? Students will no longer be able to access this classroom.`}
        confirmText="Archive"
        variant="danger"
        loading={submitting}
      />
    </KidsLayout>
  );
}
