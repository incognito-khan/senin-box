"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsLayout, {
  KidsPageHeader,
  KidsGrid,
  KidsTabs,
} from "@/components/ui/kids/kids-layout";
import KidsButton from "@/components/ui/kids/kids-button";
import { KidsStatsCard } from "@/components/ui/kids/kids-card";
import KidsModal, {
  KidsLoading,
  KidsEmptyState,
} from "@/components/ui/kids/kids-modal";
import {
  KidsSearchBar,
  KidsTable,
  KidsBadge,
} from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getTeacherDashboard,
  getSubmissions,
  reviewSubmission,
} from "@/lib/kidsService";
import AISummarySection from "@/components/ui/kids/ai-summary-section";

export default function SubmissionsPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [submissions, setSubmissions] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("all");

  // Modal states
  const [showReviewModal, setShowReviewModal] = useState(false);
  const [selectedSubmission, setSelectedSubmission] = useState(null);
  const [reviewForm, setReviewForm] = useState({
    grade: "",
    feedback: "",
    status: "reviewed",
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
      const schoolData = await getSchoolDetails(schoolId);

      if (
        schoolData.my_role !== "teacher" &&
        schoolData.my_role !== "principal"
      ) {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      const dashboardData = await getTeacherDashboard(schoolId);

      setSchool(schoolData);
      setMember(schoolData.member);
      setSubmissions(dashboardData.recent_submissions || []);
    } catch (err) {
      console.error("Failed to load submissions:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleReviewSubmission = async (e) => {
    e.preventDefault();
    try {
      setSubmitting(true);
      setError("");
      // const rForm = {
      //   grade: reviewForm.grade,
      //   feedback: reviewForm.feedback,
      //   status: "reviewed",
      // };
      await reviewSubmission(
        schoolId,
        selectedSubmission.classroom,
        selectedSubmission.id,
        reviewForm,
      );
      setShowReviewModal(false);
      setSelectedSubmission(null);
      setReviewForm({ grade: "", feedback: "", status: "" });
      loadData();
    } catch (err) {
      setError(err.response?.data?.error || "Failed to submit review");
    } finally {
      setSubmitting(false);
    }
  };

  const openReviewModal = (submission) => {
    setSelectedSubmission(submission);
    setReviewForm({
      grade: submission.grade || "",
      feedback: submission.feedback || "",
      status: submission.status || "submitted",
    });
    setShowReviewModal(true);
  };

  console.log(submissions, "submissions");

  const pendingSubmissions = submissions.filter(
    (s) => s.status === "submitted" || s.status === "pending",
  );
  const gradedSubmissions = submissions.filter((s) => s.status === "reviewed");
  const lateSubmissions = submissions.filter((s) => s.status === "returned");

  const filteredSubmissions = (() => {
    let filtered = submissions;
    if (activeTab === "pending") filtered = pendingSubmissions;
    else if (activeTab === "graded") filtered = gradedSubmissions;
    else if (activeTab === "returned") filtered = lateSubmissions;

    return filtered.filter(
      (s) =>
        s.student_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.file_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        s.classroom_name?.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  })();

  const tabs = [
    { id: "all", label: "All", icon: "📋", count: submissions.length },
    {
      id: "pending",
      label: "Pending Review",
      icon: "⏳",
      count: pendingSubmissions.length,
    },
    {
      id: "graded",
      label: "Graded",
      icon: "✅",
      count: gradedSubmissions.length,
    },
    {
      id: "returned",
      label: "Returned",
      icon: "⚠️",
      count: lateSubmissions.length,
    },
  ];

  const getStatusBadge = (status) => {
    const statusConfig = {
      submitted: { variant: "info", label: "📤 Submitted" },
      pending: { variant: "warning", label: "⏳ Pending" },
      reviewed: { variant: "success", label: "✅ Graded" },
      returned: { variant: "danger", label: "⚠️ Returned" },
    };
    const config = statusConfig[status] || {
      variant: "default",
      label: status,
    };
    return <KidsBadge variant={config.variant}>{config.label}</KidsBadge>;
  };

  const tableColumns = [
    {
      key: "student",
      label: "Student",
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-full flex items-center justify-center text-lg"
            style={{ backgroundColor: row.student_avatar_color || "#5B8CFF" }}
          >
            {row.student_avatar_emoji || "🎒"}
          </div>
          <div>
            <p className="font-semibold text-foreground">{row.student_name}</p>
            <p className="text-sm text-foreground/60">{row.classroom_name}</p>
          </div>
        </div>
      ),
    },
    {
      key: "file_name",
      label: "Assignment",
      render: (val, row) => (
        <div>
          <p className="font-medium text-foreground">{val || "Untitled"}</p>
          <p className="text-sm text-foreground/60">
            {row.original_file_name || row.assignment_name}
          </p>
        </div>
      ),
    },
    {
      key: "submitted_at",
      label: "Submitted",
      render: (val) => (
        <span className="text-foreground/70">
          {val ? new Date(val).toLocaleDateString() : "—"}
        </span>
      ),
    },
    {
      key: "grade",
      label: "Grade",
      render: (val) =>
        val ? (
          <KidsBadge variant="primary">🏆 {val}</KidsBadge>
        ) : (
          <span className="text-foreground/40">Not graded</span>
        ),
    },
    {
      key: "status",
      label: "Status",
      render: (val) => getStatusBadge(val),
    },
    {
      key: "actions",
      label: "",
      render: (_, row) => (
        <KidsButton
          variant="ghost"
          size="sm"
          onClick={(e) => {
            e.stopPropagation();
            openReviewModal(row);
          }}
          icon="📝"
        >
          Review
        </KidsButton>
      ),
    },
  ];

  if (loading) {
    return <KidsLoading message="Loading submissions..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "Submissions" },
      ]}
    >
      <KidsPageHeader
        title="Student Submissions"
        subtitle="👩‍🏫 Teacher Dashboard"
        icon="📝"
      >
        <p className="text-white/80">Review and grade student submissions</p>
      </KidsPageHeader>

      {/* Stats */}
      <KidsGrid cols={4}>
        <KidsStatsCard
          title="Total Submissions"
          value={submissions.length}
          icon="📋"
          color="#7A48E6"
        />
        <KidsStatsCard
          title="Pending Review"
          value={pendingSubmissions.length}
          icon="⏳"
          color="#EEC271"
        />
        <KidsStatsCard
          title="Graded"
          value={gradedSubmissions.length}
          icon="✅"
          color="#10B981"
        />
        <KidsStatsCard
          title="Late Submissions"
          value={lateSubmissions.length}
          icon="⚠️"
          color="#EF4444"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 my-6">
        <KidsSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search by student name, file, or classroom..."
          className="flex-1"
        />
      </div>

      {/* Tabs */}
      <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Submissions Table */}
      {filteredSubmissions.length > 0 ? (
        <KidsTable
          columns={tableColumns}
          data={filteredSubmissions}
          onRowClick={(submission) => openReviewModal(submission)}
          emptyMessage="No submissions found"
        />
      ) : (
        <KidsEmptyState
          icon="📝"
          title="No Submissions Found"
          message={
            searchQuery
              ? "Try adjusting your search terms"
              : activeTab === "pending"
                ? "No pending submissions to review"
                : "No submissions yet"
          }
        />
      )}

      {/* Review Modal */}
      <KidsModal
        isOpen={showReviewModal}
        onClose={() => {
          setShowReviewModal(false);
          setSelectedSubmission(null);
          setError("");
        }}
        title="Review Submission"
        icon="📝"
        size="lg"
      >
        {selectedSubmission && (
          <form onSubmit={handleReviewSubmission} className="space-y-4">
            {error && (
              <div className="p-3 bg-red-50 text-red-500 rounded-xl text-sm">
                ⚠️ {error}
              </div>
            )}

            {/* Submission Info */}
            <div className="bg-gray-100 rounded-xl p-4 space-y-3">
              <div className="flex items-center gap-3">
                <div
                  className="w-12 h-12 rounded-full flex items-center justify-center text-xl"
                  style={{
                    backgroundColor:
                      selectedSubmission.student_avatar_color || "#5B8CFF",
                  }}
                >
                  {selectedSubmission.student_avatar_emoji || "🎒"}
                </div>
                <div>
                  <h3 className="font-bold text-black">
                    {selectedSubmission.student_name}
                  </h3>
                  <p className="text-sm text-gray-500">
                    {selectedSubmission.classroom_name}
                  </p>
                </div>
              </div>
              <div className="border-t border-border pt-3">
                <p className="text-sm text-gray-500">Submitted File</p>
                <p className="font-medium text-black">
                  {selectedSubmission.file_name ||
                    selectedSubmission.original_file_name}
                </p>
              </div>
              {selectedSubmission.description && (
                <div>
                  <p className="text-sm text-gray-500">Student Notes</p>
                  <p className="text-black">{selectedSubmission.description}</p>
                </div>
              )}
            </div>

            <AISummarySection
              schoolId={schoolId}
              classroomId={selectedSubmission.classroom}
              submission={selectedSubmission}
              onSummaryUpdate={(newSummary) => {
                // Update the selected submission object to reflect the new summary
                setSelectedSubmission((prev) => ({
                  ...prev,
                  ai_summary: newSummary,
                }));
                // Update the main list as well so it persists if modal re-opens
                setSubmissions((prev) =>
                  prev.map((s) =>
                    s.id === selectedSubmission.id
                      ? { ...s, ai_summary: newSummary }
                      : s,
                  ),
                );
              }}
            />

            {/* Grade Input */}
            <div>
              <label className="block text-sm font-semibold text-black mb-2">
                Grade
              </label>
              <select
                value={reviewForm.grade}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, grade: e.target.value })
                }
                placeholder="e.g., A+, 95%, Excellent"
                className="w-full px-4 py-3 rounded-xl border-2 border-border bg-white text-black focus:border-kids-primary focus:ring-2 focus:ring-kids-primary/20 transition-all outline-none"
              >
                <option value="A+">A+</option>
                <option value="A">A</option>
                <option value="B+">B+</option>
                <option value="B">B</option>
                <option value="C+">C+</option>
                <option value="C">C</option>
                <option value="D+">D+</option>
                <option value="D">D</option>
                <option value="F">F</option>
              </select>
            </div>

            {/* Feedback */}
            <div>
              <label className="block text-sm font-semibold text-black mb-2">
                Feedback
              </label>
              <textarea
                value={reviewForm.feedback}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, feedback: e.target.value })
                }
                placeholder="Provide feedback for the student..."
                rows={4}
                className="w-full px-4 py-3 rounded-xl border-2 border-border bg-white text-black focus:border-kids-primary focus:ring-2 focus:ring-kids-primary/20 transition-all outline-none resize-none"
              />
            </div>

            {/* Status */}
            <div>
              <label className="block text-sm font-semibold text-black mb-2">
                Status
              </label>
              <select
                value={reviewForm.status}
                onChange={(e) =>
                  setReviewForm({ ...reviewForm, status: e.target.value })
                }
                className="w-full px-4 py-3 rounded-xl border-2 border-border bg-white text-black focus:border-kids-primary focus:ring-2 focus:ring-kids-primary/20 transition-all outline-none resize-none"
              >
                <option value="submitted">Submitted</option>
                <option value="reviewed">Reviewed</option>
                <option value="returned">Returned</option>
              </select>
            </div>

            <div className="flex gap-3 pt-4">
              <KidsButton
                type="button"
                variant="ghost"
                onClick={() => setShowReviewModal(false)}
                className="flex-1"
              >
                Cancel
              </KidsButton>
              <KidsButton
                type="submit"
                variant="primary"
                loading={submitting}
                className="flex-1"
                icon="✅"
              >
                Submit Review
              </KidsButton>
            </div>
          </form>
        )}
      </KidsModal>
    </KidsLayout>
  );
}
