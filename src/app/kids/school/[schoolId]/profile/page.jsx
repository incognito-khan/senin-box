"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsLayout, {
  KidsPageHeader,
  KidsSection,
  KidsGrid,
} from "@/components/ui/kids/kids-layout";
import KidsButton from "@/components/ui/kids/kids-button";
import KidsModal, { KidsLoading } from "@/components/ui/kids/kids-modal";
import KidsInput, {
  KidsTextarea,
  KidsColorPicker,
  KidsEmojiPicker,
} from "@/components/ui/kids/kids-input";
import { KidsBadge } from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  updateMemberProfile,
  getStoredKidsUser,
} from "@/lib/kidsService";

export default function ProfilePage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [user, setUser] = useState(null);
  const [showEditModal, setShowEditModal] = useState(false);

  const [profileForm, setProfileForm] = useState({
    avatar_color: "#7A48E6",
    avatar_emoji: "🎒",
    bio: "",
  });

  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  useEffect(() => {
    if (schoolId) {
      loadData();
    }
  }, [schoolId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const schoolData = await getSchoolDetails(schoolId);
      const storedUser = getStoredKidsUser();

      console.log(schoolData, "schoolData");

      setSchool(schoolData);
      setMember(schoolData.member);
      setUser(storedUser);
      setProfileForm({
        avatar_color: schoolData.member?.avatar_color || "#7A48E6",
        avatar_emoji: schoolData.member?.avatar_emoji || "🎒",
        bio: schoolData.member?.bio || "",
      });
    } catch (err) {
      console.error("Failed to load profile:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await updateMemberProfile(schoolId, profileForm);
      setShowEditModal(false);
      setSuccess("Profile updated successfully!");
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update profile");
    } finally {
      setSaving(false);
    }
  };

  const getRoleIcon = (role) => {
    const icons = {
      principal: "👑",
      teacher: "👩‍🏫",
      student: "🎒",
    };
    return icons[role] || "👤";
  };

  const getRoleColor = (role) => {
    const colors = {
      principal: "#7A48E6",
      teacher: "#E8469C",
      student: "#5B8CFF",
    };
    return colors[role] || "#7A48E6";
  };

  if (loading) {
    return <KidsLoading message="Loading your profile..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "My Profile" },
      ]}
    >
      <KidsPageHeader
        title="My Profile"
        subtitle={`${getRoleIcon(member?.role)} ${member?.role?.charAt(0).toUpperCase() + member?.role?.slice(1)} Profile`}
        icon="👤"
        actions={
          <KidsButton
            variant="tertiary"
            onClick={() => setShowEditModal(true)}
            icon="✏️"
          >
            Edit Profile
          </KidsButton>
        }
      >
        <p className="text-white/80">View and manage your profile settings</p>
      </KidsPageHeader>

      {success && (
        <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl flex items-center gap-2">
          <span>✅</span> {success}
        </div>
      )}

      {/* Profile Card */}
      <div className="bg-card rounded-2xl lg:rounded-3xl p-6 lg:p-8 mb-6">
        <div className="flex flex-col lg:flex-row items-center lg:items-start gap-6">
          {/* Avatar */}
          <div
            className="w-32 h-32 rounded-full flex items-center justify-center text-6xl shadow-lg"
            style={{ backgroundColor: member?.avatar_color || "#7A48E6" }}
          >
            {member?.avatar_emoji || "🎒"}
          </div>

          {/* Info */}
          <div className="flex-1 text-center lg:text-left">
            <h2 className="text-3xl font-bold text-foreground mb-2">
              {member?.full_name || `${user?.first_name} ${user?.last_name}`}
            </h2>
            <div className="flex flex-wrap justify-center lg:justify-start gap-2 mb-4">
              <KidsBadge
                variant="primary"
                size="lg"
                style={{ backgroundColor: getRoleColor(member?.role) }}
              >
                {getRoleIcon(member?.role)}{" "}
                {member?.role?.charAt(0).toUpperCase() + member?.role?.slice(1)}
              </KidsBadge>
              <KidsBadge variant="default" size="lg">
                🏫 {school?.name}
              </KidsBadge>
            </div>
            <p className="text-foreground/60">{user?.email}</p>
            {member?.bio && (
              <p className="mt-4 text-foreground/80 max-w-lg">{member.bio}</p>
            )}
          </div>

          {/* Edit Button - Desktop */}
          <div className="hidden lg:block">
            <KidsButton
              variant="outline"
              onClick={() => setShowEditModal(true)}
              icon="✏️"
            >
              Edit Profile
            </KidsButton>
          </div>
        </div>
      </div>

      {/* Details Grid */}
      <KidsGrid cols={2}>
        {/* Account Info */}
        <div className="bg-card rounded-2xl p-6">
          <h3 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
            <span>📋</span> Account Information
          </h3>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-foreground/60">Full Name</p>
              <p className="font-medium text-foreground">
                {member?.full_name || `${user?.first_name} ${user?.last_name}`}
              </p>
            </div>
            <div>
              <p className="text-sm text-foreground/60">Email</p>
              <p className="font-medium text-foreground">{user?.email}</p>
            </div>
            <div>
              <p className="text-sm text-foreground/60">Role</p>
              <p className="font-medium text-foreground capitalize">
                {getRoleIcon(member?.role)} {member?.role}
              </p>
            </div>
            {member?.role === "student" && member?.grade && (
              <div>
                <p className="text-sm text-foreground/60">Grade</p>
                <p className="font-medium text-foreground">{member.grade}</p>
              </div>
            )}
            {member?.role === "student" && member?.student_id && (
              <div>
                <p className="text-sm text-foreground/60">Student ID</p>
                <p className="font-medium text-foreground">
                  {member.student_id}
                </p>
              </div>
            )}
            {member?.role === "teacher" && member?.subject && (
              <div>
                <p className="text-sm text-foreground/60">Subject</p>
                <p className="font-medium text-foreground">{member.subject}</p>
              </div>
            )}
          </div>
        </div>

        {/* School Info */}
        <div className="bg-card rounded-2xl p-6">
          <h3 className="text-xl font-bold text-foreground mb-4 flex items-center gap-2">
            <span>🏫</span> School Information
          </h3>
          <div className="space-y-4">
            <div>
              <p className="text-sm text-foreground/60">School Name</p>
              <p className="font-medium text-foreground">{school?.name}</p>
            </div>
            <div>
              <p className="text-sm text-foreground/60">School Code</p>
              <p className="font-medium text-foreground font-mono">
                {school?.school_code}
              </p>
            </div>
            {school?.address && (
              <div>
                <p className="text-sm text-foreground/60">Address</p>
                <p className="font-medium text-foreground">{school.address}</p>
              </div>
            )}
            {school?.city && (
              <div>
                <p className="text-sm text-foreground/60">City</p>
                <p className="font-medium text-foreground">{school.city}</p>
              </div>
            )}
            <div>
              <p className="text-sm text-foreground/60">Member Since</p>
              <p className="font-medium text-foreground">
                {member?.joined_at
                  ? new Date(member.joined_at).toLocaleDateString()
                  : "N/A"}
              </p>
            </div>
          </div>
        </div>
      </KidsGrid>

      {/* Quick Stats for Students */}
      {member?.role === "student" && (
        <KidsSection title="My Stats" icon="📊" className="mt-6">
          <KidsGrid cols={4}>
            <div className="bg-card rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">🏫</div>
              <p className="text-3xl font-bold text-kids-primary">
                {member?.classrooms_count || 0}
              </p>
              <p className="text-foreground/60">Classes</p>
            </div>
            <div className="bg-card rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">📝</div>
              <p className="text-3xl font-bold text-kids-secondary">
                {member?.submissions_count || 0}
              </p>
              <p className="text-foreground/60">Submissions</p>
            </div>
            <div className="bg-card rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">✅</div>
              <p className="text-3xl font-bold text-green-500">
                {member?.completed_assignments || 0}
              </p>
              <p className="text-foreground/60">Completed</p>
            </div>
            <div className="bg-card rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">⭐</div>
              <p className="text-3xl font-bold text-yellow-500">
                {member?.achievements || 0}
              </p>
              <p className="text-foreground/60">Achievements</p>
            </div>
          </KidsGrid>
        </KidsSection>
      )}

      {/* Quick Stats for Teachers */}
      {member?.role === "teacher" && (
        <KidsSection title="My Stats" icon="📊" className="mt-6">
          <KidsGrid cols={4}>
            <div className="bg-card rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">🏫</div>
              <p className="text-3xl font-bold text-kids-primary">
                {member?.classrooms_count || 0}
              </p>
              <p className="text-foreground/60">Classrooms</p>
            </div>
            <div className="bg-card rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">🎒</div>
              <p className="text-3xl font-bold text-kids-secondary">
                {member?.students_count || 0}
              </p>
              <p className="text-foreground/60">Students</p>
            </div>
            <div className="bg-card rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">📁</div>
              <p className="text-3xl font-bold text-blue-500">
                {member?.files_count || 0}
              </p>
              <p className="text-foreground/60">Files Shared</p>
            </div>
            <div className="bg-card rounded-2xl p-6 text-center">
              <div className="text-4xl mb-2">📝</div>
              <p className="text-3xl font-bold text-yellow-500">
                {member?.pending_reviews || 0}
              </p>
              <p className="text-foreground/60">Pending Reviews</p>
            </div>
          </KidsGrid>
        </KidsSection>
      )}

      {/* Edit Profile Modal */}
      <KidsModal
        isOpen={showEditModal}
        onClose={() => {
          setShowEditModal(false);
          setError("");
        }}
        title="Edit Profile"
        icon="✏️"
      >
        <form onSubmit={handleSaveProfile} className="space-y-6">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          {/* Avatar Preview */}
          <div className="flex justify-center">
            <div
              className="w-24 h-24 rounded-full flex items-center justify-center text-5xl shadow-lg transition-all"
              style={{ backgroundColor: profileForm.avatar_color }}
            >
              {profileForm.avatar_emoji}
            </div>
          </div>

          <KidsColorPicker
            label="Avatar Color"
            value={profileForm.avatar_color}
            onChange={(color) =>
              setProfileForm({ ...profileForm, avatar_color: color })
            }
          />

          <KidsEmojiPicker
            label="Avatar Emoji"
            value={profileForm.avatar_emoji}
            onChange={(emoji) =>
              setProfileForm({ ...profileForm, avatar_emoji: emoji })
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

          <KidsTextarea
            label="Bio (Optional)"
            value={profileForm.bio}
            onChange={(e) =>
              setProfileForm({ ...profileForm, bio: e.target.value })
            }
            placeholder="Tell us about yourself..."
            rows={3}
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
              loading={saving}
              className="flex-1"
              icon="💾"
            >
              Save Changes
            </KidsButton>
          </div>
        </form>
      </KidsModal>
    </KidsLayout>
  );
}
