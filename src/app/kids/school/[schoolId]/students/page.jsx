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
import KidsCard, {
  KidsStatsCard,
  MemberCard,
} from "@/components/ui/kids/kids-card";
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
} from "@/components/ui/kids/kids-input";
import {
  KidsSearchBar,
  KidsTable,
  KidsBadge,
  KidsPagination,
} from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getSchoolMembers,
  sendSchoolInvitation,
  removeSchoolMember,
  updateMemberProfile,
} from "@/lib/kidsService";

export default function StudentsPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [students, setStudents] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");
  const [gradeFilter, setGradeFilter] = useState("");

  // Modal states
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedStudent, setSelectedStudent] = useState(null);

  // Form states
  const [inviteForm, setInviteForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    grade: "",
    parent_email: "",
  });
  const [editForm, setEditForm] = useState({
    grade: "",
    student_id: "",
    subject: "",
    parent_email: "",
    avatar_color: "#5B8CFF",
    avatar_emoji: "🎒",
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
      const [schoolData, membersData] = await Promise.all([
        getSchoolDetails(schoolId),
        getSchoolMembers(schoolId),
      ]);

      if (schoolData.my_role !== "principal") {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      setSchool(schoolData);
      setMember(schoolData.member);
      // setStudents(membersData.filter((m) => m.role === "student"));
      setStudents(membersData?.students);
    } catch (err) {
      console.error("Failed to load students:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleInviteStudent = async (e) => {
    e.preventDefault();
    if (!inviteForm.email.trim()) {
      setError("Email is required");
      return;
    }

    try {
      setSubmitting(true);
      setError("");
      await sendSchoolInvitation(schoolId, {
        ...inviteForm,
        role: "student",
      });
      setShowInviteModal(false);
      setInviteForm({
        email: "",
        first_name: "",
        last_name: "",
        grade: "",
        parent_email: "",
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to send invitation");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditStudent = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      await updateMemberProfile(schoolId, editForm, selectedStudent.id);
      setShowEditModal(false);
      setSelectedStudent(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update student");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveStudent = async () => {
    try {
      setSubmitting(true);
      await removeSchoolMember(schoolId, selectedStudent.id);
      setShowDeleteConfirm(false);
      setSelectedStudent(null);
      loadData();
    } catch (err) {
      console.error("Failed to remove student:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (student) => {
    setSelectedStudent(student);
    setEditForm({
      grade: student.grade || "",
      student_id: student.student_id || "",
      parent_email: student.parent_email || "",
      avatar_color: student.avatar_color || "#5B8CFF",
      avatar_emoji: student.avatar_emoji || "🎒",
    });
    setShowEditModal(true);
  };

  // Get unique grades for filtering
  const grades = [
    ...new Set(students.map((s) => s.grade).filter(Boolean)),
  ].sort();

  const filteredStudents = students.filter((student) => {
    const matchesSearch =
      student.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.user?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      student.student_id?.toLowerCase().includes(searchQuery.toLowerCase());

    const matchesGrade = !gradeFilter || student.grade === gradeFilter;

    if (activeTab === "active")
      return matchesSearch && matchesGrade && student.is_active;
    if (activeTab === "inactive")
      return matchesSearch && matchesGrade && !student.is_active;
    return matchesSearch && matchesGrade;
  });

  const tabs = [
    { id: "all", label: "All Students", icon: "🎒", count: students.length },
    {
      id: "active",
      label: "Active",
      icon: "✅",
      count: students.filter((s) => s.is_active).length,
    },
    {
      id: "inactive",
      label: "Inactive",
      icon: "⏸️",
      count: students.filter((s) => !s.is_active).length,
    },
  ];

  const gradeOptions = [
    { value: "", label: "All Grades" },
    ...grades.map((g) => ({ value: g, label: g })),
  ];

  const tableColumns = [
    {
      key: "student",
      label: "Student",
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-lg"
            style={{ backgroundColor: row.avatar_color || "#5B8CFF" }}
          >
            {row.avatar_emoji || "🎒"}
          </div>
          <div>
            <p className="font-semibold text-foreground">{row.full_name}</p>
            <p className="text-sm text-foreground/60">{row.user?.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "student_id",
      label: "Student ID",
      render: (val) =>
        val || <span className="text-foreground/40">Not set</span>,
    },
    {
      key: "grade",
      label: "Grade",
      render: (val) =>
        val ? (
          <KidsBadge variant="primary">🎓 {val}</KidsBadge>
        ) : (
          <span className="text-foreground/40">Not set</span>
        ),
    },
    {
      key: "classrooms_count",
      label: "Classes",
      render: (val) => (
        <KidsBadge variant="info">🏫 {val || 0} classes</KidsBadge>
      ),
    },
    {
      key: "is_active",
      label: "Status",
      render: (val) => (
        <KidsBadge variant={val ? "success" : "warning"}>
          {val ? "✓ Active" : "⏸️ Inactive"}
        </KidsBadge>
      ),
    },
    {
      key: "actions",
      label: "",
      render: (_, row) => (
        <div className="flex gap-2">
          <button
            onClick={(e) => {
              e.stopPropagation();
              openEditModal(row);
            }}
            className="p-2 hover:bg-kids-primary/10 rounded-xl transition-colors"
            title="Edit"
          >
            ✏️
          </button>
          <button
            onClick={(e) => {
              e.stopPropagation();
              setSelectedStudent(row);
              setShowDeleteConfirm(true);
            }}
            className="p-2 hover:bg-red-50 dark:hover:bg-red-900/20 rounded-xl transition-colors"
            title="Remove"
          >
            🗑️
          </button>
        </div>
      ),
    },
  ];

  if (loading) {
    return <KidsLoading message="Loading students..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "Students" },
      ]}
    >
      <KidsPageHeader
        title="Students"
        subtitle="Principal Dashboard"
        // icon="🎒"
        actions={
          <KidsButton
            variant="tertiary"
            onClick={() => setShowInviteModal(true)}
            icon="➕"
          >
            Invite Student
          </KidsButton>
        }
      >
        <p className="text-white/80">Manage your school&apos;s students</p>
      </KidsPageHeader>

      {/* Stats */}
      <KidsGrid cols={4}>
        <KidsStatsCard
          title="Total Students"
          value={students.length}
          icon="🎒"
          color="#5B8CFF"
        />
        <KidsStatsCard
          title="Active Students"
          value={students.filter((s) => s.is_active).length}
          icon="✅"
          color="#10B981"
        />
        <KidsStatsCard
          title="Grades"
          value={grades.length}
          icon="🎓"
          color="#7A48E6"
        />
        <KidsStatsCard
          title="Classes Enrolled"
          value={students.reduce(
            (acc, s) => acc + (s.classrooms_count || 0),
            0,
          )}
          icon="🏫"
          color="#E8469C"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 my-6">
        <KidsSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search students by name, email, or ID..."
          // className="flex-1"
        />
        <KidsSelect
          value={gradeFilter}
          onChange={(e) => setGradeFilter(e.target.value)}
          options={gradeOptions}
          icon="🎓"
          className="w-full lg:w-48"
        />
        <KidsButton
          variant="primary"
          onClick={() => setShowInviteModal(true)}
          icon="➕"
        >
          Invite Student
        </KidsButton>
      </div>

      {/* Tabs */}
      <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Students Table/List */}
      {filteredStudents.length > 0 ? (
        <KidsTable
          columns={tableColumns}
          data={filteredStudents}
          onRowClick={(student) => openEditModal(student)}
          emptyMessage="No students found"
        />
      ) : (
        <KidsEmptyState
          icon="🎒"
          title="No Students Found"
          message={
            searchQuery || gradeFilter
              ? "Try adjusting your search or filters"
              : "Invite students to join your school"
          }
          action={
            !searchQuery &&
            !gradeFilter && (
              <KidsButton
                variant="primary"
                onClick={() => setShowInviteModal(true)}
                icon="➕"
              >
                Invite Student
              </KidsButton>
            )
          }
        />
      )}

      {/* Invite Student Modal */}
      <KidsModal
        isOpen={showInviteModal}
        onClose={() => {
          setShowInviteModal(false);
          setError("");
        }}
        title="Invite Student"
        icon="✉️"
      >
        <form onSubmit={handleInviteStudent} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          <KidsInput
            label="Student Email"
            type="email"
            icon="📧"
            value={inviteForm.email}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, email: e.target.value })
            }
            placeholder="student@email.com"
            required
          />

          <div className="grid grid-cols-2 gap-4">
            <KidsInput
              label="First Name"
              icon="👤"
              value={inviteForm.first_name}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, first_name: e.target.value })
              }
              placeholder="John"
            />
            <KidsInput
              label="Last Name"
              icon="👤"
              value={inviteForm.last_name}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, last_name: e.target.value })
              }
              placeholder="Doe"
            />
          </div>

          <KidsInput
            label="Grade/Class"
            icon="🎓"
            value={inviteForm.grade}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, grade: e.target.value })
            }
            placeholder="Grade 5"
          />

          <KidsInput
            label="Parent/Guardian Email (Optional)"
            type="email"
            icon="👨‍👩‍👧"
            value={inviteForm.parent_email}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, parent_email: e.target.value })
            }
            placeholder="parent@email.com"
          />

          <div className="flex gap-3 pt-4">
            <KidsButton
              type="button"
              variant="ghost"
              onClick={() => setShowInviteModal(false)}
              className="flex-1"
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              loading={submitting}
              className="flex-1"
              icon="📤"
            >
              Send Invitation
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Edit Student Modal */}
      <KidsModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedStudent(null);
          setError("");
        }}
        title="Edit Student"
        icon="✏️"
      >
        {selectedStudent && (
          <form onSubmit={handleEditStudent} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
                ⚠️ {error}
              </div>
            )}

            {/* Avatar Preview */}
            <div className="flex flex-col items-center gap-3 mb-4">
              <div
                className="w-20 h-20 rounded-full flex items-center justify-center text-4xl shadow-lg transition-all"
                style={{
                  backgroundColor: editForm.avatar_color || "#5B8CFF",
                }}
              >
                {editForm.avatar_emoji || "🎒"}
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-black">
                  {selectedStudent.full_name}
                </h3>
                <p className="text-sm text-gray-500">
                  {selectedStudent.user?.email}
                </p>
              </div>
            </div>

            <KidsColorPicker
              label="Avatar Color"
              value={editForm.avatar_color}
              onChange={(color) =>
                setEditForm({ ...editForm, avatar_color: color })
              }
            />

            <KidsEmojiPicker
              label="Avatar Emoji"
              value={editForm.avatar_emoji}
              onChange={(emoji) =>
                setEditForm({ ...editForm, avatar_emoji: emoji })
              }
              emojis={[
                "🎒",
                "📚",
                "✏️",
                "🎨",
                "🔬",
                "🌍",
                "🎵",
                "⚽",
                "🧮",
                "💻",
                "🎭",
                "🏆",
                "🦊",
                "🐱",
                "🐶",
                "🦁",
                "🐼",
                "🦄",
              ]}
            />

            <KidsInput
              label="Grade/Class"
              icon="🎓"
              value={editForm.grade}
              onChange={(e) =>
                setEditForm({ ...editForm, grade: e.target.value })
              }
              placeholder="Grade 5"
            />

            <KidsInput
              label="Subject"
              icon="📚"
              value={editForm.subject}
              onChange={(e) =>
                setEditForm({ ...editForm, subject: e.target.value })
              }
              placeholder="Subject"
            />

            <KidsInput
              label="Student ID"
              icon="🆔"
              value={editForm.student_id}
              onChange={(e) =>
                setEditForm({ ...editForm, student_id: e.target.value })
              }
              placeholder="STU-001"
            />

            <KidsInput
              label="Parent/Guardian Email"
              type="email"
              icon="👨‍👩‍👧"
              value={editForm.parent_email}
              onChange={(e) =>
                setEditForm({ ...editForm, parent_email: e.target.value })
              }
              placeholder="parent@email.com"
            />

            <div className="flex gap-3 pt-4">
              <KidsButton
                type="button"
                variant="ghost"
                onClick={() => setShowEditModal(false)}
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
        )}
      </KidsModal>

      {/* Delete Confirmation */}
      <KidsConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => {
          setShowDeleteConfirm(false);
          setSelectedStudent(null);
        }}
        onConfirm={handleRemoveStudent}
        title="Remove Student?"
        message={`Are you sure you want to remove ${selectedStudent?.full_name} from this school? They will lose access to all classrooms.`}
        confirmText="Remove"
        variant="danger"
        loading={submitting}
      />
    </KidsLayout>
  );
}
