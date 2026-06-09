"use client";

import KidsLayout from "@/components/ui/kids/kids-layout";

import React, { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import KidsButton from "@/components/ui/kids/kids-button";
import KidsInput from "@/components/ui/kids/kids-input";
import KidsModal, {
  KidsLoading,
  KidsToast,
} from "@/components/ui/kids/kids-modal";
import {
  getSchoolDetails,
  joinClassroomByCode,
  getClassrooms,
  isKidsAuthenticated,
  getStoredKidsUser,
  kidsLogout,
} from "@/lib/kidsService";
import { ClassroomCard } from "@/components/ui/kids/kids-card";
import ThemeToggle from "@/components/theme/theme-toggle";
import Image from "next/image";

export default function JoinClassroomPage() {
  const router = useRouter();
  const params = useParams();
  const schoolId = params.schoolId;

  const [loading, setLoading] = useState(true);
  const [school, setSchool] = useState(null);
  const [member, setMember] = useState(null);
  const [classrooms, setClassrooms] = useState([]);
  const [joinCode, setJoinCode] = useState("");
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [toast, setToast] = useState(null);
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    loadData();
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

  const loadData = async () => {
    try {
      setLoading(true);
      const data = await getSchoolDetails(schoolId);
      setSchool(data);
      setMember(data.member);

      const classroomData = await getClassrooms(schoolId);
      setClassrooms(classroomData);
    } catch (err) {
      console.error("Failed to load school:", err);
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
      setToast({
        message: `Successfully joined ${result.classroom.name}! 🎉`,
        type: "success",
      });
      setJoinCode("");
      loadData();
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Failed to join classroom. Check the code and try again.",
      );
    } finally {
      setJoining(false);
    }
  };

  const handleLogout = async () => {
    await kidsLogout();
    router.push("/kids/auth/login");
  };

  if (loading) {
    return <KidsLoading message="Loading..." />;
  }

  return (
    <KidsLayout
      school={school}
      member={member}
      breadcrumbs={[
        { label: school?.name, href: `/kids/school/${schoolId}` },
        { label: "Join Classroom" },
      ]}
    >
      <div className="max-w-4xl mx-auto">
        {/* Header */}
        <button
          onClick={() => router.push(`/kids/school/${schoolId}`)}
          className="flex items-center gap-2 text-kids-primary hover:underline mb-6"
        >
          ← Back to Dashboard
        </button>

        <div className="text-center mb-12">
          <span className="text-6xl mb-4 block">🎓</span>
          <h1 className="text-4xl font-bold text-foreground mb-2">
            Join a Classroom
          </h1>
          <p className="text-xl text-foreground/60">
            Enter the code your teacher gave you to join a classroom!
          </p>
        </div>

        {/* Join Form */}
        <div className="bg-card rounded-3xl shadow-xl p-8 mb-8">
          <form
            onSubmit={handleJoinClassroom}
            className="flex flex-col items-center gap-4"
          >
            {error && (
              <div className="w-full max-w-md p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-center">
                {error}
              </div>
            )}

            <KidsInput
              placeholder="Enter classroom code (e.g., ABC123XY)"
              value={joinCode}
              onChange={(e) => setJoinCode(e.target.value.toUpperCase())}
              className="max-w-md text-center text-2xl tracking-widest text-foreground"
              icon="🔑"
            />

            <KidsButton
              type="submit"
              variant="primary"
              size="lg"
              loading={joining}
              icon="🚀"
            >
              Join Classroom
            </KidsButton>
          </form>
        </div>

        {/* My Classrooms */}
        {classrooms.length > 0 && (
          <div>
            <h2 className="text-2xl font-bold text-foreground mb-4">
              📚 Your Current Classes
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {classrooms.map((classroom) => (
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
          </div>
        )}
      </div>

      {/* Toast */}
      {toast && (
        <KidsToast
          message={toast.message}
          type={toast.type}
          onClose={() => setToast(null)}
        />
      )}
    </KidsLayout>
  );
}
