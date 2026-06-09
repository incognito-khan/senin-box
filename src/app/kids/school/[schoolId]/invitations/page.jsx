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
} from "@/components/ui/kids/kids-input";
import {
  KidsSearchBar,
  KidsBadge,
  KidsTable,
  KidsPagination,
  KidsAlert,
} from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getInvitations,
  createInvitation,
  resendInvitation,
  cancelInvitation,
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

export default function InvitationsPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [invitations, setInvitations] = useState([]);

  const [activeTab, setActiveTab] = useState("pending");
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const pageSize = 10;

  const [showInviteModal, setShowInviteModal] = useState(false);
  const [showCancelConfirm, setShowCancelConfirm] = useState(null);

  const [inviteForm, setInviteForm] = useState({
    email: "",
    role: "teacher",
    message: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (schoolId) {
      loadData();
      loadInvitations();
    }
  }, [schoolId]);

  // useEffect(() => {
  //   if (school) {
  //     console.log("school", school);
  //     loadInvitations();
  //   }
  // }, [activeTab, searchQuery, currentPage]);

  const loadData = async () => {
    try {
      setLoading(true);
      const schoolData = await getSchoolDetails(schoolId);
      console.log(schoolData, "schoolData");

      if (schoolData.my_role !== "principal") {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      setSchool(schoolData);
      setMember(schoolData.member);
    } catch (err) {
      console.error("Failed to load school:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const loadInvitations = async () => {
    try {
      console.log("loadInvitations");
      const data = await getInvitations(schoolId, {
        status: activeTab,
        search: searchQuery,
        page: currentPage,
        page_size: pageSize,
      });
      setInvitations(data.results || data);
      setTotalPages(Math.ceil((data.count || data.length || 0) / pageSize));
    } catch (err) {
      console.error("Failed to load invitations:", err);
    }
  };

  console.log(invitations, "invitations");

  const handleSendInvite = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      await createInvitation(schoolId, inviteForm);
      setSuccess("Invitation sent successfully!");
      setShowInviteModal(false);
      setInviteForm({ email: "", role: "teacher", message: "" });
      loadInvitations();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to send invitation");
    } finally {
      setSaving(false);
    }
  };

  const handleResend = async (invitationId) => {
    try {
      await resendInvitation(schoolId, invitationId);
      setSuccess("Invitation resent!");
      loadInvitations();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to resend invitation");
    }
  };

  const handleCancel = async () => {
    if (!showCancelConfirm) return;
    try {
      setSaving(true);
      await cancelInvitation(schoolId, showCancelConfirm.id);
      setSuccess("Invitation cancelled");
      setShowCancelConfirm(null);
      loadInvitations();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to cancel invitation");
    } finally {
      setSaving(false);
    }
  };

  const getStatusBadge = (status) => {
    const configs = {
      pending: { color: "yellow", icon: "⏳" },
      accepted: { color: "green", icon: "✅" },
      declined: { color: "red", icon: "❌" },
      expired: { color: "default", icon: "⌛" },
      cancelled: { color: "default", icon: "🚫" },
    };
    const config = configs[status] || configs.pending;
    return (
      <KidsBadge variant={config.color}>
        {config?.icon} {status?.charAt(0).toUpperCase() + status?.slice(1)}
      </KidsBadge>
    );
  };

  const getRoleBadge = (role) => {
    if (role === "teacher") {
      return <KidsBadge variant="pink">👩‍🏫 Teacher</KidsBadge>;
    }
    return <KidsBadge variant="blue">🎒 Student</KidsBadge>;
  };

  const stats = {
    pending: invitations.filter((i) => i.status === "pending").length,
    accepted: invitations.filter((i) => i.status === "accepted").length,
    total: invitations.length,
  };

  const tabs = [
    { id: "pending", label: "Pending", count: stats.pending },
    { id: "accepted", label: "Accepted" },
    { id: "all", label: "All" },
  ];

  const columns = [
    {
      key: "email",
      label: "Email",
      render: (email, row) => (
        <div>
          <p className="font-medium text-foreground">{email}</p>
          {row?.message && (
            <p className="text-xs text-foreground/60 truncate max-w-xs">
              {row.message}
            </p>
          )}
        </div>
      ),
    },
    {
      key: "role",
      label: "Role",
      render: (_, row) => getRoleBadge(row.role),
    },
    {
      key: "status",
      label: "Status",
      render: (_, row) => getStatusBadge(row.status),
    },
    {
      key: "created_at",
      label: "Sent",
      render: (_, row) => (
        <span className="text-foreground/60">
          {new Date(row.sent_at || row.created_at).toLocaleDateString()}
        </span>
      ),
    },
    {
      key: "actions",
      label: "Actions",
      render: (_, row) => (
        <div className="flex gap-2">
          {row.status === "pending" && (
            <>
              <KidsButton
                variant="ghost"
                size="sm"
                onClick={(e) => {
                  e.stopPropagation();
                  handleResend(row.id);
                }}
                icon="🔄"
              >
                Resend
              </KidsButton>

              <KidsButton
                variant="ghost"
                size="sm"
                className="text-red-500 hover:text-red-600"
                onClick={(e) => {
                  e.stopPropagation();
                  setShowCancelConfirm(row);
                }}
                icon="🗑️"
              >
                Cancel
              </KidsButton>
            </>
          )}
        </div>
      ),
    },
  ];

  if (loading) {
    return <KidsLoading message="Loading invitations..." />;
  }

  if (school?.my_role !== "principal") {
    return (
      <KidsLayout school={school} member={member}>
        <KidsAlert variant="error" title="Access Denied">
          Only principals can manage invitations.
        </KidsAlert>
      </KidsLayout>
    );
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "Invitations" },
      ]}
    >
      <KidsPageHeader
        title="Invitations"
        subtitle="Manage pending invitations"
        // icon="📬"
        actions={
          <KidsButton
            variant="tertiary"
            onClick={() => setShowInviteModal(true)}
            icon="➕"
          >
            Send Invitation
          </KidsButton>
        }
      >
        <p className="text-white/80">
          Send and track invitations for teachers and students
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
      <KidsGrid cols={3} className="mb-6">
        <KidsStatsCard
          icon="⏳"
          value={stats.pending}
          label="Pending"
          color="yellow"
        />
        <KidsStatsCard
          icon="✅"
          value={stats.accepted}
          label="Accepted"
          color="green"
        />
        <KidsStatsCard
          icon="📬"
          value={stats.total}
          label="Total Sent"
          color="primary"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="bg-card rounded-2xl lg:rounded-3xl p-4 lg:p-6 mb-6">
        <div className="flex flex-col lg:flex-row gap-4">
          <div className="flex-1">
            <KidsSearchBar
              value={searchQuery}
              onChange={setSearchQuery}
              placeholder="Search by email..."
            />
          </div>
          <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />
        </div>
      </div>

      {/* Invitations Table */}
      <div className="bg-card rounded-2xl lg:rounded-3xl p-4 lg:p-6">
        {invitations.length === 0 ? (
          <div className="text-center py-12">
            <span className="text-6xl">📭</span>
            <h3 className="text-xl font-bold text-foreground mt-4 mb-2">
              No invitations found
            </h3>
            <p className="text-foreground/60 mb-6">
              {activeTab === "pending"
                ? "No pending invitations"
                : "Send your first invitation to get started"}
            </p>
            <KidsButton
              variant="primary"
              onClick={() => setShowInviteModal(true)}
              icon="➕"
            >
              Send Invitation
            </KidsButton>
          </div>
        ) : (
          <>
            <KidsTable
              columns={columns}
              data={invitations}
              emptyMessage="No invitations found"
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

      {/* Send Invitation Modal */}
      <KidsModal
        isOpen={showInviteModal}
        onClose={() => {
          setShowInviteModal(false);
          setError("");
          setInviteForm({ email: "", role: "teacher", message: "" });
        }}
        title="Send Invitation"
        icon="📬"
      >
        <form onSubmit={handleSendInvite} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          <KidsInput
            label="Email Address"
            type="email"
            value={inviteForm.email}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, email: e.target.value })
            }
            placeholder="teacher@school.edu"
            required
          />

          <KidsSelect
            label="Role"
            value={inviteForm.role}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, role: e.target.value })
            }
            options={[
              { value: "teacher", label: "👩‍🏫 Teacher" },
              { value: "student", label: "🎒 Student" },
            ]}
          />

          <KidsTextarea
            label="Personal Message (Optional)"
            value={inviteForm.message}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, message: e.target.value })
            }
            placeholder="Add a personal message to the invitation..."
            rows={3}
          />

          <div className="p-4 bg-kids-primary/10 rounded-xl">
            <p className="text-sm text-gray-500">
              📧 An email will be sent to{" "}
              <strong>{inviteForm.email || "the recipient"}</strong> with a link
              to join <strong>{school?.name}</strong> as a {inviteForm.role}.
            </p>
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
              loading={saving}
              className="flex-1"
              icon="📤"
            >
              Send Invitation
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Cancel Confirmation */}
      <KidsConfirmDialog
        isOpen={!!showCancelConfirm}
        onClose={() => setShowCancelConfirm(null)}
        onConfirm={handleCancel}
        title="Cancel Invitation?"
        message={`Are you sure you want to cancel the invitation to ${showCancelConfirm?.email}?`}
        confirmText="Yes, Cancel"
        cancelText="Keep It"
        variant="danger"
        loading={saving}
      />
    </KidsLayout>
  );
}
