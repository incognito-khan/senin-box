"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsLayout, {
  KidsPageHeader,
  KidsSection,
  KidsGrid,
} from "@/components/ui/kids/kids-layout";
import KidsButton from "@/components/ui/kids/kids-button";
import KidsModal, {
  KidsLoading,
  KidsConfirmDialog,
} from "@/components/ui/kids/kids-modal";
import KidsInput, {
  KidsTextarea,
  KidsSelect,
  KidsColorPicker,
  KidsEmojiPicker,
} from "@/components/ui/kids/kids-input";
import { KidsBadge, KidsAlert } from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  updateSchool,
  deleteSchool,
} from "@/lib/kidsService";

export default function SettingsPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);

  const [activeTab, setActiveTab] = useState("general");
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);

  const [generalForm, setGeneralForm] = useState({
    name: "",
    address: "",
    city: "",
    country: "",
    phone: "",
    website: "",
    description: "",
  });

  const [brandingForm, setBrandingForm] = useState({
    primary_color: "#7A48E6",
    secondary_color: "#E8469C",
    logo_emoji: "🏫",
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
      console.log(schoolData, "schoolData");

      if (schoolData?.my_role !== "principal") {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      setSchool(schoolData);
      // setMember(schoolData.member);
      setGeneralForm({
        name: schoolData?.name ?? "",
        address: schoolData?.address ?? "",
        city: schoolData?.city ?? "",
        country: schoolData?.country ?? "",
        phone: schoolData?.phone ?? "",
        website: schoolData?.website ?? "",
        description: schoolData?.description ?? "",
      });
      setBrandingForm({
        primary_color: schoolData?.primary_color || "#7A48E6",
        secondary_color: schoolData?.secondary_color || "#E8469C",
        logo_emoji: schoolData?.logo_emoji || "🏫",
      });
    } catch (err) {
      console.error("Failed to load settings:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };
  console.log(generalForm, "generalForm");
  const handleSaveGeneral = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await updateSchool(schoolId, generalForm);
      setSuccess("School information updated successfully!");
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update school");
    } finally {
      setSaving(false);
    }
  };

  const handleSaveBranding = async (e) => {
    e.preventDefault();
    try {
      setSaving(true);
      setError("");
      setSuccess("");
      await updateSchool(schoolId, brandingForm);
      setSuccess("School branding updated successfully!");
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to update branding");
    } finally {
      setSaving(false);
    }
  };

  const handleDeleteSchool = async () => {
    try {
      setSaving(true);
      await deleteSchool(schoolId);
      router.push("/kids/dashboard");
    } catch (err) {
      setError(err.response?.data?.error || "Failed to delete school");
      setShowDeleteConfirm(false);
    } finally {
      setSaving(false);
    }
  };

  const tabs = [
    { id: "general", label: "General", icon: "⚙️" },
    { id: "branding", label: "Branding", icon: "🎨" },
    { id: "notifications", label: "Notifications", icon: "🔔" },
    { id: "danger", label: "Danger Zone", icon: "⚠️" },
  ];

  if (loading) {
    return <KidsLoading message="Loading settings..." />;
  }

  if (school?.my_role !== "principal") {
    return (
      <KidsLayout school={school} member={member}>
        <KidsAlert variant="error" title="Access Denied">
          Only principals can access school settings.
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
        { label: "Settings" },
      ]}
    >
      <KidsPageHeader
        title="School Settings"
        subtitle="Manage your school configuration"
        icon="⚙️"
      >
        <p className="text-white/80">
          Configure your school&apos;s information, branding, and preferences
        </p>
      </KidsPageHeader>

      {success && (
        <div className="mb-6 p-4 bg-green-50 dark:bg-green-900/20 text-green-600 dark:text-green-400 rounded-xl flex items-center gap-2">
          <span>✅</span> {success}
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl flex items-center gap-2">
          <span>⚠️</span> {error}
        </div>
      )}

      {/* Tabs */}
      <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
        {tabs.map((tab) => (
          <button
            key={tab.id}
            onClick={() => setActiveTab(tab.id)}
            className={`flex items-center gap-2 px-4 py-2 rounded-xl font-medium whitespace-nowrap transition-all ${
              activeTab === tab.id
                ? "bg-kids-primary text-white"
                : "bg-card text-foreground/60 hover:bg-card/80"
            }`}
          >
            {/* <span>{tab.icon}</span> */}
            {tab.label}
          </button>
        ))}
      </div>

      {/* General Settings */}
      {activeTab === "general" && (
        <div className="bg-card rounded-2xl lg:rounded-3xl p-6 lg:p-8">
          <h3 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
            General Information
          </h3>
          <form
            key={schoolId}
            onSubmit={handleSaveGeneral}
            className="space-y-6"
          >
            <KidsGrid cols={2}>
              <KidsInput
                label="School Name"
                value={generalForm?.name}
                onChange={(e) =>
                  setGeneralForm({ ...generalForm, name: e.target.value })
                }
                placeholder="Enter school name"
                className="text-foreground"
                required
              />
              <KidsInput
                label="Phone Number"
                value={generalForm?.phone}
                onChange={(e) =>
                  setGeneralForm({ ...generalForm, phone: e.target.value })
                }
                className="text-foreground"
                placeholder="+1 234 567 8900"
              />
            </KidsGrid>

            <KidsInput
              label="Website"
              value={generalForm?.website}
              onChange={(e) =>
                setGeneralForm({ ...generalForm, website: e.target.value })
              }
              className="text-foreground"
              placeholder="https://www.yourschool.edu"
            />

            <KidsTextarea
              label="Description"
              value={generalForm?.description}
              onChange={(e) =>
                setGeneralForm({ ...generalForm, description: e.target.value })
              }
              className="text-foreground"
              placeholder="Tell us about your school..."
              rows={3}
            />

            <div className="border-t border-border pt-6">
              <h4 className="font-semibold text-foreground mb-4">📍 Address</h4>
              <div className="space-y-4">
                <KidsInput
                  label="Street Address"
                  value={generalForm?.address}
                  onChange={(e) =>
                    setGeneralForm({ ...generalForm, address: e.target.value })
                  }
                  className="text-foreground"
                  placeholder="123 School Street"
                />
                <KidsGrid cols={2}>
                  <KidsInput
                    label="City"
                    value={generalForm?.city}
                    onChange={(e) =>
                      setGeneralForm({ ...generalForm, city: e.target.value })
                    }
                    className="text-foreground"
                    placeholder="City"
                  />
                  <KidsInput
                    label="Country"
                    value={generalForm?.country}
                    onChange={(e) =>
                      setGeneralForm({
                        ...generalForm,
                        country: e.target.value,
                      })
                    }
                    className="text-foreground"
                    placeholder="Country"
                  />
                </KidsGrid>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <KidsButton
                type="submit"
                variant="primary"
                loading={saving}
                icon="💾"
              >
                Save Changes
              </KidsButton>
            </div>
          </form>
        </div>
      )}

      {/* Branding Settings */}
      {activeTab === "branding" && (
        <div className="bg-card rounded-2xl lg:rounded-3xl p-6 lg:p-8">
          <h3 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
            School Branding
          </h3>
          <form onSubmit={handleSaveBranding} className="space-y-6">
            {/* Preview */}
            <div className="p-6 rounded-2xl bg-gradient-to-r from-kids-primary/10 to-kids-secondary/10 border border-kids-primary/20">
              <p className="text-sm text-foreground/60 mb-4">Preview</p>
              <div className="flex items-center gap-4">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center text-3xl shadow-lg"
                  style={{ backgroundColor: brandingForm.primary_color }}
                >
                  {brandingForm.logo_emoji}
                </div>
                <div>
                  <h4
                    className="text-xl font-bold"
                    style={{ color: brandingForm.primary_color }}
                  >
                    {school?.name}
                  </h4>
                  <p
                    className="text-sm"
                    style={{ color: brandingForm.secondary_color }}
                  >
                    {school?.city}, {school?.country}
                  </p>
                </div>
              </div>
            </div>

            <KidsEmojiPicker
              label="School Logo Emoji"
              value={brandingForm.logo_emoji}
              onChange={(emoji) =>
                setBrandingForm({ ...brandingForm, logo_emoji: emoji })
              }
              emojis={[
                "🏫",
                "🎓",
                "📚",
                "🌟",
                "🦁",
                "🦅",
                "🐻",
                "🐯",
                "🔔",
                "🏆",
                "⚡",
                "🎯",
                "🌈",
                "🚀",
                "💎",
                "👑",
              ]}
            />

            <KidsGrid cols={2}>
              <KidsColorPicker
                label="Primary Color"
                value={brandingForm.primary_color}
                onChange={(color) =>
                  setBrandingForm({ ...brandingForm, primary_color: color })
                }
              />
              <KidsColorPicker
                label="Secondary Color"
                value={brandingForm.secondary_color}
                onChange={(color) =>
                  setBrandingForm({ ...brandingForm, secondary_color: color })
                }
              />
            </KidsGrid>

            <div className="flex justify-end pt-4">
              <KidsButton
                type="submit"
                variant="primary"
                loading={saving}
                icon="💾"
              >
                Save Branding
              </KidsButton>
            </div>
          </form>
        </div>
      )}

      {/* Notification Settings */}
      {activeTab === "notifications" && (
        <div className="bg-card rounded-2xl lg:rounded-3xl p-6 lg:p-8">
          <h3 className="text-xl font-bold text-foreground mb-6 flex items-center gap-2">
            Notification Preferences
          </h3>
          <div className="space-y-4">
            {[
              {
                id: "new_member",
                label: "New member joins",
                desc: "Get notified when teachers or students join",
                icon: "👋",
              },
              {
                id: "new_submission",
                label: "New submissions",
                desc: "Get notified about student submissions",
                icon: "📝",
              },
              {
                id: "announcements",
                label: "Announcements",
                desc: "Receive school-wide announcements",
                icon: "📢",
              },
              {
                id: "weekly_report",
                label: "Weekly reports",
                desc: "Receive weekly activity summaries",
                icon: "📊",
              },
            ].map((item) => (
              <div
                key={item.id}
                className="flex items-center justify-between p-4 bg-background rounded-xl"
              >
                <div className="flex items-center gap-4">
                  <span className="text-2xl">{item.icon}</span>
                  <div>
                    <p className="font-medium text-foreground">{item.label}</p>
                    <p className="text-sm text-foreground/60">{item.desc}</p>
                  </div>
                </div>
                <label className="relative inline-flex items-center cursor-pointer">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    defaultChecked
                  />
                  <div className="w-11 h-6 bg-gray-200 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-kids-primary/20 rounded-full peer dark:bg-gray-700 peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all dark:border-gray-600 peer-checked:bg-kids-primary"></div>
                </label>
              </div>
            ))}
          </div>
          <div className="flex justify-end pt-6">
            <KidsButton variant="primary" icon="💾">
              Save Preferences
            </KidsButton>
          </div>
        </div>
      )}

      {/* Danger Zone */}
      {activeTab === "danger" && (
        <div className="bg-card rounded-2xl lg:rounded-3xl p-6 lg:p-8 border-2 border-red-200 dark:border-red-900/50">
          <h3 className="text-xl font-bold text-red-500 mb-6 flex items-center gap-2">
            Danger Zone
          </h3>
          <div className="space-y-6">
            {/* Export Data */}
            <div className="p-4 bg-background rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="font-medium text-foreground">
                  📦 Export School Data
                </p>
                <p className="text-sm text-foreground/60">
                  Download all school data including members, classrooms, and
                  files
                </p>
              </div>
              <KidsButton variant="outline" icon="📥">
                Export Data
              </KidsButton>
            </div>

            {/* Transfer Ownership */}
            <div className="p-4 bg-background rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="font-medium text-foreground">
                  👑 Transfer Ownership
                </p>
                <p className="text-sm text-foreground/60">
                  Transfer principal role to another teacher
                </p>
              </div>
              <KidsButton variant="outline" icon="🔄">
                Transfer
              </KidsButton>
            </div>

            {/* Delete School */}
            <div className="p-4 bg-red-50 dark:bg-red-900/20 rounded-xl flex flex-col lg:flex-row lg:items-center justify-between gap-4">
              <div>
                <p className="font-medium text-red-500">🗑️ Delete School</p>
                <p className="text-sm text-red-400">
                  Permanently delete this school and all its data. This action
                  cannot be undone.
                </p>
              </div>
              <KidsButton
                variant="secondary"
                onClick={() => setShowDeleteConfirm(true)}
                className="bg-red-500 hover:bg-red-600 text-white"
                icon="🗑️"
              >
                Delete School
              </KidsButton>
            </div>
          </div>
        </div>
      )}

      {/* Delete Confirmation */}
      <KidsConfirmDialog
        isOpen={showDeleteConfirm}
        onClose={() => setShowDeleteConfirm(false)}
        onConfirm={handleDeleteSchool}
        title="Delete School?"
        message={`Are you sure you want to delete "${school?.name}"? This will permanently remove all teachers, students, classrooms, and files. This action cannot be undone.`}
        confirmText="Yes, Delete School"
        cancelText="Cancel"
        variant="danger"
        loading={saving}
      />
    </KidsLayout>
  );
}
