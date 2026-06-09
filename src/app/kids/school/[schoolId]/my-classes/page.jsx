"use client";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsLayout, {
  KidsPageHeader,
  KidsGrid,
} from "@/components/ui/kids/kids-layout";
import KidsButton from "@/components/ui/kids/kids-button";
import { KidsStatsCard, ClassroomCard } from "@/components/ui/kids/kids-card";
import KidsModal, {
  KidsLoading,
  KidsEmptyState,
} from "@/components/ui/kids/kids-modal";
import KidsInput from "@/components/ui/kids/kids-input";
import { KidsSearchBar, KidsBadge } from "@/components/ui/kids/kids-utils";
import {
  getSchoolDetails,
  getStudentDashboard,
  joinClassroomByCode,
} from "@/lib/kidsService";

export default function StudentClassesPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [searchQuery, setSearchQuery] = useState("");

  // Modal states
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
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

      if (schoolData.my_role !== "student") {
        router.push(`/kids/school/${schoolId}`);
        return;
      }

      const dashboardData = await getStudentDashboard(schoolId);

      setSchool(schoolData);
      setMember(schoolData.member);
      setClassrooms(dashboardData.enrolled_classrooms || []);
    } catch (err) {
      console.error("Failed to load classes:", err);
      router.push("/kids/dashboard");
    } finally {
      setLoading(false);
    }
  };

  const handleJoinClassroom = async (e) => {
    e.preventDefault();
    if (!joinCode.trim()) {
      setError("Please enter a classroom code");
      return;
    }

    try {
      setJoining(true);
      setError("");
      const result = await joinClassroomByCode(schoolId, joinCode);
      setShowJoinModal(false);
      setJoinCode("");
      router.push(`/kids/school/${schoolId}/classroom/${result.classroom.id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Invalid classroom code");
    } finally {
      setJoining(false);
    }
  };

  const filteredClassrooms = classrooms.filter(
    (classroom) =>
      classroom.name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      classroom.subject?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      classroom.teacher_name?.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  if (loading) {
    return <KidsLoading message="Loading your classes..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "My Classes" },
      ]}
    >
      <KidsPageHeader
        title="My Classes"
        subtitle="🎒 Student Dashboard"
        icon="🏫"
        actions={
          <KidsButton
            variant="tertiary"
            onClick={() => setShowJoinModal(true)}
            icon="🔑"
          >
            Join Classroom
          </KidsButton>
        }
      >
        <p className="text-white/80">
          Access your enrolled classrooms and learning materials
        </p>
      </KidsPageHeader>

      {/* Stats */}
      <KidsGrid cols={4}>
        <KidsStatsCard
          title="Enrolled Classes"
          value={classrooms.length}
          icon="🏫"
          color="#7A48E6"
        />
        <KidsStatsCard
          title="Total Materials"
          value={classrooms.reduce((acc, c) => acc + (c.total_files || 0), 0)}
          icon="📚"
          color="#5B8CFF"
        />
        <KidsStatsCard
          title="Assignments Due"
          value={classrooms.reduce(
            (acc, c) => acc + (c.pending_assignments || 0),
            0,
          )}
          icon="📝"
          color="#EEC271"
        />
        <KidsStatsCard
          title="Completed"
          value={classrooms.reduce(
            (acc, c) => acc + (c.completed_assignments || 0),
            0,
          )}
          icon="✅"
          color="#10B981"
        />
      </KidsGrid>

      {/* Filters */}
      <div className="flex flex-col lg:flex-row gap-4 my-6">
        <KidsSearchBar
          value={searchQuery}
          onChange={setSearchQuery}
          placeholder="Search classes by name, subject, or teacher..."
          className="flex-1"
        />
        <KidsButton
          variant="primary"
          onClick={() => setShowJoinModal(true)}
          icon="🔑"
        >
          Join Classroom
        </KidsButton>
      </div>

      {/* Classes Grid */}
      {filteredClassrooms.length > 0 ? (
        <KidsGrid cols={3}>
          {filteredClassrooms.map((classroom) => (
            <div key={classroom.id} className="relative">
              <ClassroomCard
                classroom={classroom}
                onClick={() =>
                  router.push(
                    `/kids/school/${schoolId}/classroom/${classroom.id}`,
                  )
                }
              />
              {/* Teacher badge */}
              {classroom.teacher_name && (
                <div className="absolute top-4 left-4">
                  <KidsBadge variant="primary">
                    👩‍🏫 {classroom.teacher_name}
                  </KidsBadge>
                </div>
              )}
            </div>
          ))}
        </KidsGrid>
      ) : (
        <KidsEmptyState
          icon="🏫"
          title="No Classes Yet"
          message={
            searchQuery
              ? "Try adjusting your search terms"
              : "Join a classroom to start learning!"
          }
          action={
            !searchQuery && (
              <KidsButton
                variant="primary"
                onClick={() => setShowJoinModal(true)}
                icon="🔑"
              >
                Join Classroom
              </KidsButton>
            )
          }
        />
      )}

      {/* Join Classroom Modal */}
      <KidsModal
        isOpen={showJoinModal}
        onClose={() => {
          setShowJoinModal(false);
          setJoinCode("");
          setError("");
        }}
        title="Join Classroom"
        icon="🔑"
      >
        <form onSubmit={handleJoinClassroom} className="space-y-4">
          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-900/20 text-red-500 rounded-xl text-sm">
              ⚠️ {error}
            </div>
          )}

          <div className="text-center mb-6">
            <div className="w-20 h-20 bg-kids-primary/10 rounded-full flex items-center justify-center text-5xl mx-auto mb-4">
              🔑
            </div>
            <p className="text-gray-500">
              Ask your teacher for the classroom code to join
            </p>
          </div>

          <KidsInput
            label="Classroom Code"
            icon="🎯"
            value={joinCode}
            onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
            placeholder="Enter code (e.g., ABC123)"
            className="text-center text-2xl font-bold tracking-widest"
          />

          <div className="flex gap-3 pt-4">
            <KidsButton
              type="button"
              variant="ghost"
              onClick={() => setShowJoinModal(false)}
              className="flex-1"
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              loading={joining}
              className="flex-1"
              icon="🚀"
            >
              Join Class
            </KidsButton>
          </div>
        </form>
      </KidsModal>
    </KidsLayout>
  );
}
