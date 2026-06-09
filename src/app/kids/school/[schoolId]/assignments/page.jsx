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
  getFileIcon,
  getCategoryColor,
} from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getStudentDashboard,
  getFileDownloadUrl,
  getClassroomFiles,
} from "@/lib/kidsService";

export default function AssignmentsPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [assignments, setAssignments] = useState([]);
  const [recentFiles, setRecentFiles] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");
  const [activeTab, setActiveTab] = useState("pending");

  useEffect(() => {
    if (schoolId) {
      loadData();
    }
  }, [schoolId]);

  const loadData = async () => {
    try {
      setLoading(true);
      const schoolData = await getSchoolDetails(schoolId);

      if (schoolData.my_role !== "student") {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      const dashboardData = await getStudentDashboard(schoolId);
      console.log("Dashboard Data:", dashboardData);

      setSchool(schoolData);
      setMember(schoolData.member);

      // Create a map of classroom IDs to classroom data for easy lookup
      const classroomMap = {};
      if (dashboardData.enrolled_classrooms) {
        dashboardData.enrolled_classrooms.forEach((classroom) => {
          classroomMap[classroom.id] = classroom;
        });
      }

      // Get all assignments from all classrooms
      const allAssignments = [];
      if (dashboardData.enrolled_classrooms) {
        for (const classroom of dashboardData.enrolled_classrooms) {
          // Get assignments for this classroom
          const classroomFiles = await getClassroomFiles(
            schoolId,
            classroom.id,
            null,
            "assignment",
          );

          allAssignments.push(
            ...classroomFiles.map((a) => ({
              ...a,
              classroom_name: classroom.name,
              classroom_id: classroom.id,
              classroom_color: classroom.color,
              // Map status from file data if available
              status: a.status || "pending",
            })),
          );
        }
      }

      // Set assignments
      setAssignments(allAssignments);

      // Get recent files from the dashboard response
      // The backend returns recent_files at the top level
      const filesWithClassroomInfo = (dashboardData.recent_files || []).map(
        (file) => {
          const classroom = classroomMap[file.classroom];
          return {
            ...file,
            classroom_name: classroom?.name || "Unknown Classroom",
            classroom_id: file.classroom,
            classroom_color: classroom?.color || "#7A48E6",
          };
        },
      );

      setRecentFiles(filesWithClassroomInfo);
    } catch (err) {
      console.error("Failed to load assignments:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const pendingAssignments = assignments.filter(
    (a) => a.status === "pending" || !a.status,
  );
  const submittedAssignments = assignments.filter(
    (a) => a.status === "submitted",
  );
  const gradedAssignments = assignments.filter((a) => a.status === "graded");
  const overdueAssignments = assignments.filter((a) => {
    if (!a.due_date) return false;
    return (
      new Date(a.due_date) < new Date() &&
      a.status !== "submitted" &&
      a.status !== "graded"
    );
  });

  const filteredAssignments = (() => {
    let filtered = assignments;
    if (activeTab === "pending") filtered = pendingAssignments;
    else if (activeTab === "submitted") filtered = submittedAssignments;
    else if (activeTab === "graded") filtered = gradedAssignments;
    else if (activeTab === "overdue") filtered = overdueAssignments;

    return filtered.filter(
      (a) =>
        a.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
        a.classroom_name?.toLowerCase().includes(searchQuery.toLowerCase()),
    );
  })();

  const handleFileDownload = async (file) => {
    try {
      const { url } = await getFileDownloadUrl(
        schoolId,
        file.classroom_id,
        file.id,
      );
      window.open(url, "_blank");
    } catch (err) {
      console.error("Failed to download file:", err);
    }
  };

  const formatFileDate = (dateString) => {
    if (!dateString) return "Recently";
    const date = new Date(dateString);
    const now = new Date();
    const diffMs = now - date;
    const diffMins = Math.floor(diffMs / 60000);
    const diffHours = Math.floor(diffMs / 3600000);
    const diffDays = Math.floor(diffMs / 86400000);

    if (diffMins < 1) return "Just now";
    if (diffMins < 60) return `${diffMins}m ago`;
    if (diffHours < 24) return `${diffHours}h ago`;
    if (diffDays < 7) return `${diffDays}d ago`;
    return date.toLocaleDateString();
  };

  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    if (bytes < 1024 * 1024 * 1024)
      return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(1)} GB`;
  };

  const tabs = [
    { id: "all", label: "All", icon: "📋", count: assignments.length },
    {
      id: "pending",
      label: "To Do",
      icon: "📝",
      count: pendingAssignments.length,
    },
    {
      id: "submitted",
      label: "Submitted",
      icon: "📤",
      count: submittedAssignments.length,
    },
    {
      id: "graded",
      label: "Graded",
      icon: "✅",
      count: gradedAssignments.length,
    },
    {
      id: "overdue",
      label: "Overdue",
      icon: "⚠️",
      count: overdueAssignments.length,
    },
  ];

  const getStatusBadge = (assignment) => {
    if (assignment.status === "graded") {
      return (
        <KidsBadge variant="success">✅ Graded: {assignment.grade}</KidsBadge>
      );
    }
    if (assignment.status === "submitted") {
      return <KidsBadge variant="info">📤 Submitted</KidsBadge>;
    }
    if (assignment.due_date && new Date(assignment.due_date) < new Date()) {
      return <KidsBadge variant="danger">⚠️ Overdue</KidsBadge>;
    }
    return <KidsBadge variant="warning">📝 To Do</KidsBadge>;
  };

  const getDueDateDisplay = (dueDate) => {
    if (!dueDate) return "No due date";
    const date = new Date(dueDate);
    const now = new Date();
    const diffDays = Math.ceil((date - now) / (1000 * 60 * 60 * 24));

    if (diffDays < 0) return `Overdue by ${Math.abs(diffDays)} days`;
    if (diffDays === 0) return "Due today!";
    if (diffDays === 1) return "Due tomorrow";
    if (diffDays <= 7) return `Due in ${diffDays} days`;
    return date.toLocaleDateString();
  };

  const tableColumns = [
    {
      key: "assignment",
      label: "Assignment",
      render: (_, row) => (
        <div className="flex items-center gap-3">
          <div
            className="w-10 h-10 rounded-xl flex items-center justify-center text-lg"
            style={{ backgroundColor: row.classroom_color || "#7A48E6" }}
          >
            📝
          </div>
          <div>
            <p className="font-semibold text-foreground">{row.name}</p>
            <p className="text-sm text-foreground/60">{row.classroom_name}</p>
          </div>
        </div>
      ),
    },
    {
      key: "due_date",
      label: "Due Date",
      render: (val) => (
        <span
          className={`text-sm ${val && new Date(val) < new Date() ? "text-red-500 font-medium" : "text-foreground/70"}`}
        >
          {getDueDateDisplay(val)}
        </span>
      ),
    },
    {
      key: "status",
      label: "Status",
      render: (_, row) => getStatusBadge(row),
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
            router.push(
              `/kids/school/${schoolId}/classroom/${row.classroom_id}`,
            );
          }}
          icon="👁️"
        >
          View
        </KidsButton>
      ),
    },
  ];

  if (loading) {
    return <KidsLoading message="Loading your assignments..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "Assignments" },
      ]}
    >
      <KidsPageHeader
        title="My Assignments"
        subtitle="🎒 Student Dashboard"
        icon="📋"
      >
        <p className="text-white/80">Track your assignments and submissions</p>
      </KidsPageHeader>

      {/* Stats */}
      <KidsGrid cols={4}>
        <KidsStatsCard
          title="Total Assignments"
          value={assignments.length}
          icon="📋"
          color="#7A48E6"
        />
        <KidsStatsCard
          title="To Do"
          value={pendingAssignments.length}
          icon="📝"
          color="#EEC271"
        />
        <KidsStatsCard
          title="Submitted"
          value={submittedAssignments.length}
          icon="📤"
          color="#5B8CFF"
        />
        <KidsStatsCard
          title="Graded"
          value={gradedAssignments.length}
          icon="✅"
          color="#10B981"
        />
      </KidsGrid>

      {/* Recent Files Section */}
      {recentFiles.length > 0 && (
        <div className="my-6">
          <div className="flex items-center justify-between mb-4">
            <div>
              <h3 className="text-xl font-bold text-foreground flex items-center gap-2">
                📁 Recent Files
              </h3>
              <p className="text-sm text-foreground/60 mt-1">
                Your most recently uploaded files
              </p>
            </div>
            <KidsButton
              variant="ghost"
              size="sm"
              onClick={() => router.push(`/kids/school/${schoolId}/my-files`)}
              icon="👁️"
            >
              View All
            </KidsButton>
          </div>
          <div className="overflow-x-auto pb-4">
            <div className="flex gap-4 min-w-max">
              {recentFiles.map((file) => (
                <div
                  key={file.id}
                  className="bg-card rounded-2xl p-4 shadow-md hover:shadow-lg transition-all duration-200 cursor-pointer w-64 shrink-0"
                  onClick={() => handleFileDownload(file)}
                >
                  <div className="flex items-start gap-3">
                    <div
                      className="w-12 h-12 rounded-xl flex items-center justify-center text-2xl shrink-0"
                      style={{
                        backgroundColor: `${getCategoryColor(file.category)}15`,
                      }}
                    >
                      {getFileIcon(file.file_type)}
                    </div>
                    <div className="flex-1 min-w-0">
                      <h4 className="font-semibold text-foreground truncate text-sm">
                        {file.name}
                      </h4>
                      <p className="text-xs text-foreground/60 truncate mt-1">
                        {file.classroom_name}
                      </p>
                      <div className="flex items-center gap-2 mt-2">
                        <span className="text-xs text-foreground/40">
                          {formatFileDate(file.created_at || file.uploaded_at)}
                        </span>
                        {file.file_size && (
                          <>
                            <span className="text-xs text-foreground/20">
                              •
                            </span>
                            <span className="text-xs text-foreground/40">
                              {formatFileSize(file.file_size)}
                            </span>
                          </>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 my-6">
        <KidsSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search assignments..."
          className="flex-1"
        />
      </div>

      {/* Tabs */}
      <KidsTabs tabs={tabs} activeTab={activeTab} onChange={setActiveTab} />

      {/* Assignments Table */}
      {filteredAssignments.length > 0 ? (
        <KidsTable
          columns={tableColumns}
          data={filteredAssignments}
          onRowClick={(assignment) =>
            router.push(
              `/kids/school/${schoolId}/classroom/${assignment.classroom_id}`,
            )
          }
          emptyMessage="No assignments found"
        />
      ) : (
        <KidsEmptyState
          icon="📋"
          title="No Assignments Found"
          message={
            searchQuery
              ? "Try adjusting your search terms"
              : activeTab === "pending"
                ? "You're all caught up! No pending assignments."
                : "No assignments in this category"
          }
        />
      )}
    </KidsLayout>
  );
}
