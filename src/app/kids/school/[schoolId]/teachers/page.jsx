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

export default function TeachersPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [teachers, setTeachers] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // Modal states
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [selectedTeacher, setSelectedTeacher] = useState(null);

  // Form states
  const [inviteForm, setInviteForm] = useState({
    email: "",
    first_name: "",
    last_name: "",
    subject: "",
    grade: "",
  });
  const [editForm, setEditForm] = useState({
    subject: "",
    grade: "",
    avatar_color: "#E8469C",
    avatar_emoji: "👩‍🏫",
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

      if (schoolData?.my_role !== "principal") {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      setSchool(schoolData);
      setMember(schoolData.member);
      // setTeachers(membersData?.filter((m) => m.role === "teacher"));
      setTeachers(membersData?.teachers);
    } catch (err) {
      console.error("Failed to load teachers:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleInviteTeacher = async (e) => {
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
        role: "teacher",
      });
      setShowInviteModal(false);
      setInviteForm({
        email: "",
        first_name: "",
        last_name: "",
        subject: "",
        grade: "",
      });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to send invitation");
    } finally {
      setSubmitting(false);
    }
  };

  const handleEditTeacher = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      await updateMemberProfile(schoolId, editForm, selectedTeacher.id);
      setShowEditModal(false);
      setSelectedTeacher(null);
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update teacher");
    } finally {
      setSubmitting(false);
    }
  };

  const handleRemoveTeacher = async () => {
    try {
      setSubmitting(true);
      await removeSchoolMember(schoolId, selectedTeacher.id);
      setShowDeleteConfirm(false);
      setSelectedTeacher(null);
      loadData();
    } catch (err) {
      console.error("Failed to remove teacher:", err);
    } finally {
      setSubmitting(false);
    }
  };

  const openEditModal = (teacher) => {
    setSelectedTeacher(teacher);
    setEditForm({
      subject: teacher.subject || "",
      grade: teacher.grade || "",
      avatar_color: teacher.avatar_color || "#E8469C",
      avatar_emoji: teacher.avatar_emoji || "👩‍🏫",
    });
    setShowEditModal(true);
  };

  const filteredTeachers = teachers.filter((teacher) => {
    const matchesSearch =
      teacher.full_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teacher.user?.email?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      teacher.subject?.toLowerCase().includes(searchQuery.toLowerCase());

    if (activeTab === "active") return matchesSearch && teacher.is_active;
    if (activeTab === "inactive") return matchesSearch && !teacher.is_active;
    return matchesSearch;
  });

  const tabs = [
    { id: "all", label: "All Teachers", icon: "👩‍🏫", count: teachers.length },
    {
      id: "active",
      label: "Active",
      icon: "✅",
      count: teachers.filter((t) => t.is_active).length,
    },
    {
      id: "inactive",
      label: "Inactive",
      icon: "⏸️",
      count: teachers.filter((t) => !t.is_active).length,
    },
  ];

  const tableColumns = [
    {
      key: "teacher",
      label: "Teacher",
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-lg"
            style={{ backgroundColor: row.avatar_color || "#E8469C" }}
          >
            {row.avatar_emoji || "👩‍🏫"}
          </div>
          <div>
            <p className="font-semibold text-foreground">{row.full_name}</p>
            <p className="text-sm text-foreground/60">{row.user?.email}</p>
          </div>
        </div>
      ),
    },
    {
      key: "subject",
      label: "Subject",
      render: (val) =>
        val || <span className="text-foreground/40">Not set</span>,
    },
    {
      key: "classrooms_count",
      label: "Classrooms",
      render: (val) => (
        <KidsBadge variant="info">🏫 {val || 0} classes</KidsBadge>
      ),
    },
    {
      key: "students_count",
      label: "Students",
      render: (val) => (
        <KidsBadge variant="success">🎒 {val || 0} students</KidsBadge>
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
              setSelectedTeacher(row);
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
    return <KidsLoading message="Loading teachers..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "Teachers" },
      ]}
    >
      <KidsPageHeader
        title="Teachers"
        subtitle="Principal Dashboard"
        // icon="👩‍🏫"
        actions={
          <KidsButton
            variant="tertiary"
            onClick={() => setShowInviteModal(true)}
            icon="➕"
          >
            Invite Teacher
          </KidsButton>
        }
      >
        <p className="text-white/80">
          Manage your school&apos;s teaching staff
        </p>
      </KidsPageHeader>

      {/* Stats */}
      <KidsGrid cols={4}>
        <KidsStatsCard
          title="Total Teachers"
          value={teachers.length}
          icon="👩‍🏫"
          color="#E8469C"
        />
        <KidsStatsCard
          title="Active Teachers"
          value={teachers.filter((t) => t.is_active).length}
          icon="✅"
          color="#10B981"
        />
        <KidsStatsCard
          title="Total Classrooms"
          value={teachers.reduce(
            (acc, t) => acc + (t.classrooms_count || 0),
            0,
          )}
          icon="🏫"
          color="#7A48E6"
        />
        <KidsStatsCard
          title="Total Students Taught"
          value={teachers.reduce((acc, t) => acc + (t.students_count || 0), 0)}
          icon="🎒"
          color="#5B8CFF"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 my-6">
        <KidsSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search teachers by name, email, or subject..."
          className="flex-1"
        />
        <KidsButton
          variant="primary"
          onClick={() => setShowInviteModal(true)}
          icon="➕"
        >
          Invite Teacher
        </KidsButton>
      </div>

      {/* Tabs */}
      <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Teachers Table/List */}
      {filteredTeachers.length > 0 ? (
        <KidsTable
          columns={tableColumns}
          data={filteredTeachers}
          onRowClick={(teacher) => openEditModal(teacher)}
          emptyMessage="No teachers found"
        />
      ) : (
        <KidsEmptyState
          icon="👩‍🏫"
          title="No Teachers Found"
          message={
            searchQuery
              ? "Try adjusting your search terms"
              : "Invite teachers to join your school"
          }
          action={
            !searchQuery && (
              <KidsButton
                variant="primary"
                onClick={() => setShowInviteModal(true)}
                icon="➕"
              >
                Invite Teacher
              </KidsButton>
            )
          }
        />
      )}

      {/* Invite Teacher Modal */}
      <KidsModal
        isOpen={showInviteModal}
        onClose={() => {
          setShowInviteModal(false);
          setError("");
        }}
        title="Invite Teacher"
        icon="✉️"
      >
        <form onSubmit={handleInviteTeacher} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          <KidsInput
            label="Email Address"
            type="email"
            icon="📧"
            value={inviteForm.email}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, email: e.target.value })
            }
            placeholder="teacher@school.com"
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
              placeholder="Jane"
            />
            <KidsInput
              label="Last Name"
              icon="👤"
              value={inviteForm.last_name}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, last_name: e.target.value })
              }
              placeholder="Smith"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <KidsInput
              label="Subject/Department"
              icon="📚"
              value={inviteForm.subject}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, subject: e.target.value })
              }
              placeholder="Mathematics"
            />
            <KidsInput
              label="Grade"
              icon="🏫"
              value={inviteForm.grade}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, grade: e.target.value })
              }
              placeholder="Grade"
            />
          </div>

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

      {/* Edit Teacher Modal */}
      <KidsModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setSelectedTeacher(null);
          setError("");
        }}
        title="Edit Teacher"
        icon="✏️"
      >
        {selectedTeacher && (
          <form onSubmit={handleEditTeacher} className="space-y-4">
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
                  backgroundColor: editForm.avatar_color || "#E8469C",
                }}
              >
                {editForm.avatar_emoji || "👩‍🏫"}
              </div>
              <div className="text-center">
                <h3 className="text-lg font-bold text-black">
                  {selectedTeacher.full_name}
                </h3>
                <p className="text-sm text-gray-500">
                  {selectedTeacher.user?.email}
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
                "👩‍🏫",
                "👨‍🏫",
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
                "👑",
                "⭐",
                "🎓",
                "📝",
                "📖",
              ]}
            />

            <KidsInput
              label="Subject/Department"
              icon="📚"
              value={editForm.subject}
              onChange={(e) =>
                setEditForm({ ...editForm, subject: e.target.value })
              }
              placeholder="Mathematics"
            />

            <KidsInput
              label="Grade"
              icon="🆔"
              value={editForm.grade}
              onChange={(e) =>
                setEditForm({ ...editForm, grade: e.target.value })
              }
              placeholder="Grade"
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
          setSelectedTeacher(null);
        }}
        onConfirm={handleRemoveTeacher}
        title="Remove Teacher?"
        message={`Are you sure you want to remove ${selectedTeacher?.full_name} from this school? They will lose access to all classrooms.`}
        confirmText="Remove"
        variant="danger"
        loading={submitting}
      />
    </KidsLayout>
  );
}
