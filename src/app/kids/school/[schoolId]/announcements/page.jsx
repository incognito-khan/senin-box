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
import KidsInput, {
  KidsTextarea,
  KidsSelect,
  KidsCheckbox,
} from "@/components/ui/kids/kids-input";
import {
  KidsSearchBar,
  KidsBadge,
  KidsPagination,
} from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getAnnouncements,
  createAnnouncement,
  updateAnnouncement,
  deleteAnnouncement,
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

function AnnouncementCard({ announcement, onEdit, onDelete, isAuthor }) {
  const getPriorityColor = (priority) => {
    const colors = {
      low: "bg-blue-100 text-blue-600",
      medium: "bg-yellow-100 text-yellow-600",
      high: "bg-red-100 text-red-600",
    };
    return colors[priority] || colors.medium;
  };

  const getPriorityIcon = (priority) => {
    const icons = { low: "📌", medium: "⚡", high: "🔥" };
    return icons[priority] || icons.medium;
  };

  return (
    <div
      className="bg-card rounded-2xl p-6 border-l-4 transition-all hover:shadow-lg"
      style={{
        borderLeftColor:
          announcement.priority === "high"
            ? "#ef4444"
            : announcement.priority === "medium"
              ? "#eab308"
              : "#3b82f6",
      }}
    >
      <div className="flex items-start justify-between gap-4 mb-4">
        <div className="flex-1">
          <div className="flex items-center gap-2 mb-2">
            <span
              className={`px-2 py-1 rounded-lg text-xs font-medium ${getPriorityColor(announcement.priority)}`}
            >
              {getPriorityIcon(announcement.priority)}{" "}
              {announcement.priority?.toUpperCase()}
            </span>
            {announcement.is_pinned && (
              <span className="px-2 py-1 rounded-lg text-xs font-medium bg-kids-primary/20 text-kids-primary">
                📌 Pinned
              </span>
            )}
            {announcement.classroom_name && (
              <KidsBadge variant="default" size="sm">
                🏫 {announcement.classroom_name}
              </KidsBadge>
            )}
          </div>
          <h3 className="text-xl font-bold text-foreground mb-2">
            {announcement.title}
          </h3>
          <p className="text-foreground/70 whitespace-pre-wrap">
            {announcement.content}
          </p>
        </div>
        {isAuthor && (
          <div className="flex gap-2">
            <button
              onClick={onEdit}
              className="p-2 rounded-xl bg-background hover:bg-kids-primary/10 text-foreground/60 hover:text-kids-primary transition-colors"
            >
              ✏️
            </button>
            <button
              onClick={onDelete}
              className="p-2 rounded-xl bg-background hover:bg-red-50 dark:hover:bg-red-900/20 text-foreground/60 hover:text-red-500 transition-colors"
            >
              🗑️
            </button>
          </div>
        )}
      </div>

      <div className="flex items-center justify-between text-sm text-foreground/60">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1">
            <span
              className="w-6 h-6 rounded-full flex items-center justify-center text-xs"
              style={{
                backgroundColor: announcement.author_color || "#7A48E6",
              }}
            >
              {announcement.author_emoji || "👤"}
            </span>
            {announcement.author_name}
          </span>
          <span>
            📅 {new Date(announcement.created_at).toLocaleDateString()}
          </span>
        </div>
        {announcement.expires_at && (
          <span className="text-orange-500">
            ⏰ Expires: {new Date(announcement.expires_at).toLocaleDateString()}
          </span>
        )}
      </div>
    </div>
  );
}

export default function AnnouncementsPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [announcements, setAnnouncements] = useState([]);
  const [classrooms, setClassrooms] = useState([]);

  const [activeTab, setActiveTab] = useState("all");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingAnnouncement, setEditingAnnouncement] = useState(null);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(null);

  const [form, setForm] = useState({
    title: "",
    content: "",
    priority: "medium",
    classroom_id: "",
    is_pinned: false,
    expires_at: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  const canCreate = member?.role === "principal" || member?.role === "teacher";

  useEffect(() => {
    if (schoolId) {
      loadData();
    }
  }, [schoolId]);

  useEffect(() => {
    if (school) {
      console.log(school, "school");
      loadAnnouncements();
    }
  }, [activeTab, searchQuery, currentPage, school]);

  const loadData = async () => {
    try {
      setLoading(true);
      // First get school details to know the user's role
      const schoolData = await getSchoolDetails(schoolId);
      setSchool(schoolData);
      setMember(schoolData.member);
      console.log(schoolData, "schoolData");

      // Then get classrooms if they are a principal or teacher
      const role = schoolData.member?.role;
      if (role === "principal" || role === "teacher") {
        const classroomsData = await getClassrooms(schoolId);
        console.log(classroomsData, "classroomsData");
        setClassrooms(classroomsData.results || classroomsData || []);
      }
    } catch (err) {
      console.error("Failed to load data:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const loadAnnouncements = async () => {
    try {
      // getAnnouncements now handles (schoolId, params) if second arg is object
      const data = await getAnnouncements(schoolId, {
        priority: activeTab !== "all" ? activeTab : undefined,
        search: searchQuery,
        page: currentPage,
        page_size: pageSize,
      });
      console.log(data, "data of announcments");
      setAnnouncements(data.results || data || []);
      setTotalPages(Math.ceil((data.count || data.length || 0) / pageSize));
    } catch (err) {
      console.error("Failed to load announcements:", err);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");

      const payload = {
        ...form,
        classroom: form.classroom_id || null, // Backend expects 'classroom' field
        expires_at: form.expires_at || null,
      };

      if (editingAnnouncement) {
        // Use flexible signature: updateAnnouncement(schoolId, classroomId, announcementId, data)
        await updateAnnouncement(
          schoolId,
          editingAnnouncement.classroom || null,
          editingAnnouncement.id,
          payload,
        );
        setSuccess("Announcement updated successfully!");
      } else {
        // Use flexible signature: createAnnouncement(schoolId, classroomId, data)
        await createAnnouncement(schoolId, form.classroom_id || null, payload);
        setSuccess("Announcement posted successfully!");
      }

      setShowCreateModal(false);
      setEditingAnnouncement(null);
      resetForm();
      loadAnnouncements();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to save announcement");
    } finally {
      setSaving(false);
    }
  };

  const handleEdit = (announcement) => {
    setEditingAnnouncement(announcement);
    setForm({
      title: announcement.title,
      content: announcement.content,
      priority: announcement.priority || "medium",
      classroom_id: announcement.classroom || "",
      is_pinned: announcement.is_pinned || false,
      expires_at: announcement.expires_at
        ? announcement.expires_at.split("T")[0]
        : "",
    });
    setShowCreateModal(true);
  };

  const handleDelete = async () => {
    if (!showDeleteConfirm) return;
    try {
      setSaving(true);
      // Use flexible signature: deleteAnnouncement(schoolId, classroomId, announcementId)
      await deleteAnnouncement(
        schoolId,
        showDeleteConfirm.classroom || null,
        showDeleteConfirm.id,
      );
      setSuccess("Announcement deleted");
      setShowDeleteConfirm(null);
      loadAnnouncements();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete announcement");
    } finally {
      setSaving(false);
    }
  };

  const resetForm = () => {
    setForm({
      title: "",
      content: "",
      priority: "medium",
      classroom_id: "",
      is_pinned: false,
      expires_at: "",
    });
    setError("");
  };

  const stats = {
    total: announcements.length,
    pinned: announcements.filter((a) => a.is_pinned).length,
    high: announcements.filter((a) => a.priority === "high").length,
  };

  const tabs = [
    { id: "all", label: "All" },
    { id: "high", label: "High Priority" },
    { id: "medium", label: "Medium" },
    { id: "low", label: "Low" },
  ];

  // Sort: pinned first, then by date
  const sortedAnnouncements = [...announcements].sort((a, b) => {
    if (a.is_pinned && !b.is_pinned) return -1;
    if (!a.is_pinned && b.is_pinned) return 1;
    return new Date(b.created_at) - new Date(a.created_at);
  });

  if (loading) {
    return <KidsLoading message="Loading announcements..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "Announcements" },
      ]}
    >
      <KidsPageHeader
        title="Announcements"
        subtitle="Stay updated with school news"
        icon="📢"
        actions={
          canCreate && (
            <KidsButton
              variant="tertiary"
              onClick={() => {
                resetForm();
                setEditingAnnouncement(null);
                setShowCreateModal(true);
              }}
              icon="➕"
            >
              New Announcement
            </KidsButton>
          )
        }
      >
        <p className="text-white/80">
          {canCreate
            ? "Create and manage school announcements"
            : "View important school announcements"}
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
      {error && !showCreateModal && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl flex items-center gap-2">
          <span>⚠️</span> {error}
          <button onClick={() => setError("")} className="ml-auto">
            ✕
          </button>
        </div>
      )}

      {/* Stats */}
      <KidsGrid cols={3} className="mb-6">
        <KidsStatsCard
          icon="📢"
          value={stats.total}
          label="Total"
          color="primary"
        />
        <KidsStatsCard
          icon="📌"
          value={stats.pinned}
          label="Pinned"
          color="secondary"
        />
        <KidsStatsCard
          icon="🔥"
          value={stats.high}
          label="High Priority"
          color="red"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="bg-card rounded-2xl lg:rounded-3xl p-4 lg:p-6 mb-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <KidsSearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search announcements..."
            />
          </div>
          <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>
      </div>

      {/* Announcements List */}
      {sortedAnnouncements.length === 0 ? (
        <div className="bg-card rounded-2xl lg:rounded-3xl p-12 text-center">
          {/* <span className="text-6xl">📭</span> */}
          <h3 className="text-xl font-bold text-foreground mt-4 mb-2">
            No announcements yet
          </h3>
          <p className="text-foreground/60 mb-6">
            {canCreate
              ? "Create your first announcement to share with everyone"
              : "Check back later for updates"}
          </p>
          {canCreate && (
            <KidsButton
              variant="primary"
              onClick={() => setShowCreateModal(true)}
              icon="➕"
            >
              Create Announcement
            </KidsButton>
          )}
        </div>
      ) : (
        <div className="space-y-4">
          {sortedAnnouncements.map((announcement) => (
            <AnnouncementCard
              key={announcement.id}
              announcement={announcement}
              onEdit={() => handleEdit(announcement)}
              onDelete={() => setShowDeleteConfirm(announcement)}
              isAuthor={
                announcement.author === member?.user_id ||
                announcement.author === member?.user ||
                member?.role === "principal"
              }
            />
          ))}
        </div>
      )}

      {totalPages > 1 && (
        <div className="mt-6">
          <KidsPagination
            currentPage={currentPage}
            totalPages={totalPages}
            onPageChange={setCurrentPage}
          />
        </div>
      )}

      {/* Create/Edit Modal */}
      <KidsModal
        isOpen={showCreateModal}
        onClose={() => {
          setShowCreateModal(false);
          setEditingAnnouncement(null);
          setError("");
        }}
        title={editingAnnouncement ? "Edit Announcement" : "New Announcement"}
        icon="📢"
        size="lg"
      >
        <form onSubmit={handleSubmit} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          <KidsInput
            label="Title"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            placeholder="Announcement title..."
            required
          />

          <KidsTextarea
            label="Content"
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="Write your announcement..."
            rows={5}
            required
          />

          <KidsGrid cols={2}>
            <KidsSelect
              label="Priority"
              value={form.priority}
              onChange={(e) => setForm({ ...form, priority: e.target.value })}
              options={[
                { value: "low", label: "📌 Low" },
                { value: "medium", label: "⚡ Medium" },
                { value: "high", label: "🔥 High" },
              ]}
            />

            <KidsSelect
              label="Target Classroom (Optional)"
              value={form.classroom_id}
              onChange={(e) =>
                setForm({ ...form, classroom_id: e.target.value })
              }
              options={[
                { value: "", label: "🏫 All School" },
                ...classrooms.map((c) => ({
                  value: c.id,
                  label: `${c.emoji || "📚"} ${c.name}`,
                })),
              ]}
            />
          </KidsGrid>

          <KidsInput
            label="Expiry Date (Optional)"
            type="date"
            value={form.expires_at}
            onChange={(e) => setForm({ ...form, expires_at: e.target.value })}
            min={new Date().toISOString().split("T")[0]}
          />

          <KidsCheckbox
            label="📌 Pin this announcement"
            checked={form.is_pinned}
            onChange={(e) => setForm({ ...form, is_pinned: e.target.checked })}
            description="Pinned announcements appear at the top"
          />

          <div className="flex gap-3 pt-4">
            <KidsButton
              type="button"
              variant="ghost"
              onClick={() => {
                setShowCreateModal(false);
                setEditingAnnouncement(null);
              }}
              className="flex-1"
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              loading={saving}
              className="flex-1"
              icon={editingAnnouncement ? "💾" : "📤"}
            >
              {editingAnnouncement ? "Save Changes" : "Post Announcement"}
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Delete Confirmation */}
      <KidsConfirmDialog
        isOpen={!!showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(null)}
        onConfirm={handleDelete}
        title="Delete Announcement?"
        message={`Are you sure you want to delete "${showDeleteConfirm?.title}"? This action cannot be undone.`}
        confirmText="Yes, Delete"
        cancelText="Cancel"
        variant="danger"
        loading={saving}
      />
    </KidsLayout>
  );
}
