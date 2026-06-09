"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsLayout from "@/components/ui/kids/kids-layout";
import KidsButton from "@/components/ui/kids/kids-button";
import KidsCard, {
  KidsStatsCard,
  ClassroomCard,
  MemberCard,
} from "@/components/ui/kids/kids-card";
import KidsModal, {
  KidsLoading,
  KidsEmptyState,
} from "@/components/ui/kids/kids-modal";
import KidsInput, {
  KidsTextarea,
  KidsSelect,
  KidsColorPicker,
  KidsEmojiPicker,
} from "@/components/ui/kids/kids-input";
import {
  getSchoolDetails,
  getStudentDashboard,
  getTeacherDashboard,
  getPrincipalDashboard,
  createClassroom,
  sendSchoolInvitation,
  getClassrooms,
  kidsLogout,
  isKidsAuthenticated,
  getStoredKidsUser,
} from "@/lib/kidsService";
import ThemeToggle from "@/components/theme/theme-toggle";
import Image from "next/image";

export default function SchoolDashboardPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [dashboardData, setDashboardData] = useState(null);
  const [showCreateClassroomModal, setShowCreateClassroomModal] =
    useState(false);
  const [showInviteModal, setShowInviteModal] = useState(false);
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [classroomForm, setClassroomForm] = useState({
    name: "",
    description: "",
    subject: "",
    grade: "",
    color: "#7A48E6",
    icon: "📚",
    allow_student_uploads: false,
  });
  const [inviteForm, setInviteForm] = useState({
    email: "",
    role: "student",
    first_name: "",
    last_name: "",
    grade: "",
    subject: "",
  });
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => {
    if (schoolId) {
      loadDashboard();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [schoolId]);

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

  const loadDashboard = async () => {
    try {
      setLoading(true);
      const schoolData = await getSchoolDetails(schoolId);

      let dashData;
      if (schoolData.my_role === "principal") {
        dashData = await getPrincipalDashboard(schoolId);
      } else if (schoolData.my_role === "teacher") {
        dashData = await getTeacherDashboard(schoolId);
      } else {
        dashData = await getStudentDashboard(schoolId);
      }

      setDashboardData({
        ...dashData,
        my_role: schoolData.my_role,
      });
    } catch (err) {
      console.error("Failed to load dashboard:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  console.log(dashboardData, "dashboardData");

  const handleCreateClassroom = async (e) => {
    e.preventDefault();
    if (!classroomForm.name.trim()) {
      setError("Classroom name is required");
      return;
    }

    try {
      setCreating(true);
      setError("");
      await createClassroom(schoolId, classroomForm);
      setShowCreateClassroomModal(false);
      setClassroomForm({
        name: "",
        description: "",
        subject: "",
        grade: "",
        color: "#7A48E6",
        icon: "📚",
        allow_student_uploads: false,
      });
      loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to create classroom");
    } finally {
      setCreating(false);
    }
  };

  const handleSendInvitation = async (e) => {
    e.preventDefault();
    if (!inviteForm.email.trim()) {
      setError("Email is required");
      return;
    }

    try {
      setCreating(true);
      setError("");
      await sendSchoolInvitation(schoolId, inviteForm);
      setShowInviteModal(false);
      setInviteForm({
        email: "",
        role: "student",
        first_name: "",
        last_name: "",
        grade: "",
        subject: "",
      });
      loadDashboard();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to send invitation");
    } finally {
      setCreating(false);
    }
  };

  const handleLogout = async () => {
    await kidsLogout();
    router.push("/kids/auth/login");
  };

  if (loading) {
    return <KidsLoading message="Loading your dashboard..." />;
  }

  const { school, member, my_role } = dashboardData || {};

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[{ label: "Dashboard" }]}
    >
      {/* Welcome Banner */}
      <div className="bg-kids-primary text-white rounded-3xl p-8 mb-8 relative overflow-hidden">
        <div className="relative z-10">
          <p className="text-lg text-white/80 mb-2">
            {my_role === "principal" && "Principal Dashboard"}
            {my_role === "teacher" && "Teacher Dashboard"}
            {my_role === "student" && "Student Dashboard"}
          </p>
          <h1 className="text-4xl font-bold mb-2">
            Welcome back, {member?.full_name || "User"}!
          </h1>
          <p className="text-xl text-white/90">{school?.name}</p>
        </div>
        <div className="absolute right-8 top-1/2 -translate-y-1/2 text-9xl opacity-20">
          {my_role === "principal" ? "👑" : my_role === "teacher" ? "👩‍🏫" : "🎒"}
        </div>
      </div>

      {/* Principal Dashboard */}
      {my_role === "principal" && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <KidsStatsCard
              title="Total Classrooms"
              value={dashboardData.stats?.total_classrooms || 0}
              // icon="🏫"
              color="#7A48E6"
            />
            <KidsStatsCard
              title="Total Teachers"
              value={dashboardData.stats?.total_teachers || 0}
              // icon="👩‍🏫"
              color="#E8469C"
            />
            <KidsStatsCard
              title="Total Students"
              value={dashboardData.stats?.total_students || 0}
              // icon="🎒"
              color="#5B8CFF"
            />
            <KidsStatsCard
              title="Storage Used"
              value={`${dashboardData.stats?.storage_percentage || 0}%`}
              // icon="💾"
              color="#EEC271"
            />
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-4 mb-8">
            {dashboardData?.my_role === "principal" && (
              <KidsButton
                variant="primary"
                onClick={() => setShowCreateClassroomModal(true)}
                // icon="➕"
              >
                Create Classroom
              </KidsButton>
            )}
            <KidsButton
              variant="secondary"
              onClick={() => setShowInviteModal(true)}
              // icon="✉️"
            >
              Invite Members
            </KidsButton>
            <KidsButton
              variant="tertiary"
              onClick={() => router.push(`/kids/school/${schoolId}/settings`)}
              // icon="⚙️"
            >
              School Settings
            </KidsButton>
          </div>

          {/* Classrooms Section */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-foreground">Classrooms</h2>
              <KidsButton
                variant="ghost"
                onClick={() =>
                  router.push(`/kids/school/${schoolId}/classrooms`)
                }
                // icon="➡️"
              >
                View All →
              </KidsButton>
            </div>
            {dashboardData.classrooms?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {dashboardData.classrooms.slice(0, 6).map((classroom) => (
                  <ClassroomCard
                    key={classroom.id}
                    classroom={classroom}
                    onClick={() =>
                      router.push(
                        `/kids/school/${schoolId}/classroom/${classroom.id}`,
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <KidsEmptyState
                // icon="🏫"
                title="No Classrooms Yet"
                message="Create your first classroom to get started!"
                action={
                  <KidsButton
                    variant="primary"
                    onClick={() => setShowCreateClassroomModal(true)}
                    // icon="➕"
                  >
                    Create Classroom
                  </KidsButton>
                }
              />
            )}
          </div>

          {/* Recent Members */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">
                Recent Teachers
              </h2>
              <div className="space-y-3">
                {dashboardData.teachers?.slice(0, 5).map((teacher) => (
                  <MemberCard
                    key={teacher.id}
                    member={teacher}
                    role="teacher"
                  />
                ))}
                {dashboardData.teachers?.length === 0 && (
                  <p className="text-foreground/60 text-center py-4">
                    No teachers yet
                  </p>
                )}
              </div>
            </div>
            <div>
              <h2 className="text-2xl font-bold text-foreground mb-4">
                Recent Students
              </h2>
              <div className="space-y-3">
                {dashboardData.students?.slice(0, 5).map((student) => (
                  <MemberCard
                    key={student.id}
                    member={student}
                    role="student"
                  />
                ))}
                {dashboardData.students?.length === 0 && (
                  <p className="text-foreground/60 text-center py-4">
                    No students yet
                  </p>
                )}
              </div>
            </div>
          </div>
        </>
      )}

      {/* Teacher Dashboard */}
      {dashboardData?.my_role === "teacher" && (
        <>
          {/* Stats */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8">
            <KidsStatsCard
              title="My Classrooms"
              value={dashboardData.stats?.total_classrooms || 0}
              // icon="🏫"
              color="#7A48E6"
            />
            <KidsStatsCard
              title="Total Students"
              value={dashboardData.stats?.total_students || 0}
              // icon="🎒"
              color="#E8469C"
            />
            <KidsStatsCard
              title="Files Uploaded"
              value={dashboardData.stats?.total_files || 0}
              // icon="📄"
              color="#5B8CFF"
            />
            <KidsStatsCard
              title="Pending Reviews"
              value={dashboardData.stats?.pending_reviews || 0}
              // icon="📝"
              color="#EEC271"
            />
          </div>

          {/* Quick Actions */}
          <div className="flex flex-wrap gap-4 mb-8">
            {/* <KidsButton
                variant="primary"
                onClick={() => setShowCreateClassroomModal(true)}
                icon="➕"
              >
                Create Classroom
              </KidsButton> */}
            <KidsButton
              variant="secondary"
              onClick={() =>
                router.push(`/kids/school/${schoolId}/submissions`)
              }
              // icon="📝"
            >
              View Submissions
            </KidsButton>
          </div>

          {/* My Classrooms */}
          <div className="mb-8">
            <h2 className="text-2xl font-bold text-foreground/90 mb-4">
              My Classrooms
            </h2>
            {dashboardData.taught_classrooms?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {dashboardData.taught_classrooms.map((classroom) => (
                  <ClassroomCard
                    key={classroom.id}
                    classroom={classroom}
                    onClick={() =>
                      router.push(
                        `/kids/school/${schoolId}/classroom/${classroom.id}`,
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <KidsEmptyState
                // icon="🏫"
                title="No Classrooms Yet"
                message={`${dashboardData?.my_role === "principal" ? "Create your first classroom to start teaching!" : "No classrooms assigned yet"}`}
                action={
                  dashboardData?.my_role === "principal" && (
                    <KidsButton
                      variant="primary"
                      onClick={() => setShowCreateClassroomModal(true)}
                      // icon="➕"
                    >
                      Create Classroom
                    </KidsButton>
                  )
                }
              />
            )}
          </div>

          {/* Recent Submissions */}
          {dashboardData.recent_submissions?.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-foreground/90 mb-4">
                Recent Submissions
              </h2>
              <div className="bg-card rounded-2xl p-4 space-y-3">
                {dashboardData.recent_submissions
                  .slice(0, 5)
                  .map((submission) => (
                    <div
                      key={submission.id}
                      className="flex items-center justify-between p-3 bg-gray-50 rounded-xl"
                    >
                      <div className="flex items-center gap-3">
                        {/* <span className="text-2xl">📝</span> */}
                        <div>
                          <p className="font-semibold text-foreground/80">
                            {submission.name}
                          </p>
                          <p className="text-sm text-foreground/60">
                            by {submission.student_name} •{" "}
                            {submission.classroom_name}
                          </p>
                        </div>
                      </div>
                      <span
                        className={`px-3 py-1 rounded-full text-xs font-semibold ${
                          submission.status === "submitted"
                            ? "bg-yellow-100 text-yellow-700"
                            : submission.status === "reviewed"
                              ? "bg-green-100 text-green-700"
                              : "bg-red-100 text-red-700"
                        }`}
                      >
                        {submission.status}
                      </span>
                    </div>
                  ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Student Dashboard */}
      {my_role === "student" && (
        <>
          {/* Enrolled Classrooms */}
          <div className="mb-8">
            <div className="flex items-center justify-between mb-4">
              <h2 className="text-2xl font-bold text-foreground/90">
                My Classes
              </h2>
              <KidsButton
                variant="ghost"
                onClick={() =>
                  router.push(`/kids/school/${schoolId}/my-classes`)
                }
              >
                View All →
              </KidsButton>
            </div>
            {dashboardData.enrolled_classrooms?.length > 0 ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {dashboardData.enrolled_classrooms.map((classroom) => (
                  <ClassroomCard
                    key={classroom.id}
                    classroom={classroom}
                    onClick={() =>
                      router.push(
                        `/kids/school/${schoolId}/classroom/${classroom.id}`,
                      )
                    }
                  />
                ))}
              </div>
            ) : (
              <KidsEmptyState
                // icon="🏫"
                title="No Classes Yet"
                message="Ask your teacher for a classroom code to join!"
              />
            )}
          </div>

          {/* Pending Assignments */}
          {dashboardData.pending_assignments?.length > 0 && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-foregorund/90 mb-4">
                Pending Assignments
              </h2>
              <div className="bg-card rounded-2xl p-4 space-y-3">
                {dashboardData.pending_assignments.map((assignment) => (
                  <div
                    key={assignment.id}
                    className="flex items-center justify-between p-3 bg-yellow-50 rounded-xl border border-yellow-200"
                  >
                    <div className="flex items-center gap-3">
                      {/* <span className="text-2xl">📋</span> */}
                      <div>
                        <p className="font-semibold text-gray-800">
                          {assignment.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {assignment.classroom_name}
                        </p>
                      </div>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-semibold text-yellow-700">
                        Due
                      </p>
                      <p className="text-xs text-gray-500">
                        {new Date(assignment.due_date).toLocaleDateString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Recent Files */}
          {dashboardData.recent_files?.length > 0 && (
            <div className="mb-8">
              <h2 className="text-2xl font-bold text-foreground/90 mb-4">
                Recent Files
              </h2>
              <div className="bg-card rounded-2xl p-4 space-y-3">
                {dashboardData.recent_files.slice(0, 5).map((file) => (
                  <div
                    key={file.id}
                    className="flex items-center justify-between p-3 bg-card/60 rounded-xl hover:bg-card/40 cursor-pointer transition-colors"
                  >
                    <div className="flex items-center gap-3">
                      {/* <span className="text-2xl">📄</span> */}
                      <div>
                        <p className="font-semibold text-foreground/80">
                          {file.name}
                        </p>
                        <p className="text-sm text-gray-500">
                          {file.classroom_name}
                        </p>
                      </div>
                    </div>
                    <span className="text-sm text-gray-400">
                      {file.file_size_display}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* Announcements */}
          {dashboardData.announcements?.length > 0 && (
            <div>
              <h2 className="text-2xl font-bold text-foreground/90 mb-4">
                Announcements
              </h2>
              <div className="space-y-4">
                {dashboardData.announcements.map((announcement) => (
                  <div
                    key={announcement.id}
                    className={`bg-card rounded-2xl p-5 ${
                      announcement.is_important
                        ? "border-2 border-kids-secondary"
                        : ""
                    }`}
                  >
                    <div className="flex items-start gap-3">
                      <span className="text-2xl">
                        {announcement.is_important ? "🚨" : "📢"}
                      </span>
                      <div>
                        <h3 className="font-bold text-foreground/80">
                          {announcement.title}
                        </h3>
                        <p className="text-foreground/60 mt-1">
                          {announcement.content}
                        </p>
                        <p className="text-sm text-foreground/40 mt-2">
                          {announcement.classroom_name} •{" "}
                          {announcement.author_name}
                        </p>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}

      {/* Create Classroom Modal */}
      <KidsModal
        isOpen={showCreateClassroomModal}
        onClose={() => setShowCreateClassroomModal(false)}
        title="Create a Classroom"
        icon="🏫"
        size="lg"
      >
        <form onSubmit={handleCreateClassroom} className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          <KidsInput
            label="Classroom Name *"
            // icon="🏫"
            placeholder="e.g., Math Class 5A"
            value={classroomForm.name}
            onChange={(e) =>
              setClassroomForm({ ...classroomForm, name: e.target.value })
            }
          />

          <KidsTextarea
            label="Description"
            placeholder="What will students learn in this classroom?"
            value={classroomForm.description}
            onChange={(e) =>
              setClassroomForm({
                ...classroomForm,
                description: e.target.value,
              })
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <KidsInput
              label="Subject"
              // icon="📖"
              placeholder="e.g., Mathematics"
              value={classroomForm.subject}
              onChange={(e) =>
                setClassroomForm({ ...classroomForm, subject: e.target.value })
              }
            />
            <KidsInput
              label="Grade"
              // icon="🎓"
              placeholder="e.g., 5th Grade"
              value={classroomForm.grade}
              onChange={(e) =>
                setClassroomForm({ ...classroomForm, grade: e.target.value })
              }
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

          <label className="flex items-center gap-3 cursor-pointer">
            <input
              type="checkbox"
              checked={classroomForm.allow_student_uploads}
              onChange={(e) =>
                setClassroomForm({
                  ...classroomForm,
                  allow_student_uploads: e.target.checked,
                })
              }
              className="w-5 h-5 rounded border-gray-300 text-kids-primary focus:ring-kids-primary"
            />
            <span className="text-gray-700">
              Allow students to upload files and submit assignments
            </span>
          </label>

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowCreateClassroomModal(false)}
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              className="flex-1"
              loading={creating}
            >
              Create Classroom
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Invite Members Modal */}
      <KidsModal
        isOpen={showInviteModal}
        onClose={() => setShowInviteModal(false)}
        title="Invite Members"
        icon="✉️"
        size="md"
      >
        <form onSubmit={handleSendInvitation} className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          <KidsInput
            label="Email Address *"
            icon="📧"
            type="email"
            placeholder="Enter email address"
            value={inviteForm.email}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, email: e.target.value })
            }
          />

          <KidsSelect
            label="Role"
            icon="👤"
            value={inviteForm.role}
            onChange={(e) =>
              setInviteForm({ ...inviteForm, role: e.target.value })
            }
            options={[
              { value: "teacher", label: "Teacher" },
              { value: "student", label: "Student" },
            ]}
          />

          <div className="grid grid-cols-2 gap-4">
            <KidsInput
              label="First Name"
              placeholder="First name"
              value={inviteForm.first_name}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, first_name: e.target.value })
              }
            />
            <KidsInput
              label="Last Name"
              placeholder="Last name"
              value={inviteForm.last_name}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, last_name: e.target.value })
              }
            />
          </div>

          {inviteForm.role === "student" && (
            <KidsInput
              label="Grade"
              icon="🎓"
              placeholder="e.g., 5th Grade"
              value={inviteForm.grade}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, grade: e.target.value })
              }
            />
          )}

          {inviteForm.role === "teacher" && (
            <KidsInput
              label="Subject"
              icon="📖"
              placeholder="Main subject"
              value={inviteForm.subject}
              onChange={(e) =>
                setInviteForm({ ...inviteForm, subject: e.target.value })
              }
            />
          )}

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowInviteModal(false)}
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              className="flex-1"
              loading={creating}
            >
              Send Invitation
            </KidsButton>
          </div>
        </form>
      </KidsModal>
    </KidsLayout>
  );
}
