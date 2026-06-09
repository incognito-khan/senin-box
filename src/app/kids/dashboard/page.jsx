"use client";

import React, { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import KidsButton from "@/components/ui/kids/kids-button";
import KidsCard, { KidsStatsCard } from "@/components/ui/kids/kids-card";
import KidsInput from "@/components/ui/kids/kids-input";
import KidsModal, {
  KidsLoading,
  KidsEmptyState,
} from "@/components/ui/kids/kids-modal";
import {
  getMySchools,
  registerSchool,
  getInvitationDetails,
  acceptSchoolInvitation,
  isKidsAuthenticated,
  getStoredKidsUser,
  kidsLogout,
} from "@/lib/kidsService";
import ThemeToggle from "@/components/theme/theme-toggle";

export default function KidsDashboardPage() {
  const router = useRouter();
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [user, setUser] = useState(null);
  const [schools, setSchools] = useState([]);
  const [loading, setLoading] = useState(true);
  const [showRegisterModal, setShowRegisterModal] = useState(false);
  const [showJoinModal, setShowJoinModal] = useState(false);
  const [registerForm, setRegisterForm] = useState({
    name: "",
    address: "",
    city: "",
    country: "",
    phone: "",
    email: "",
  });
  const [invitationCode, setInvitationCode] = useState("");
  const [invitationDetails, setInvitationDetails] = useState(null);
  const [registering, setRegistering] = useState(false);
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  console.log(user, "user");

  const loadSchools = async () => {
    try {
      setLoading(true);
      const data = await getMySchools();
      setSchools(data);
    } catch (err) {
      console.error("Failed to load schools:", err);
      // If unauthorized, redirect to login
      if (err.response?.status === 401) {
        localStorage.removeItem("kids_token");
        localStorage.removeItem("kids_user");
        router.push("/kids/auth/login");
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    const checkAuthAndLoad = async () => {
      const authenticated = isKidsAuthenticated();
      setIsAuthenticated(authenticated);

      if (authenticated) {
        setUser(getStoredKidsUser());
        await loadSchools();
      } else {
        // Redirect unauthenticated users to the landing page
        router.push("/kids");
      }
    };

    checkAuthAndLoad();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [router]);

  const handleLogout = async () => {
    await kidsLogout();
    setIsAuthenticated(false);
    setUser(null);
    setSchools([]);
    router.push("/kids");
  };

  const handleRegisterSchool = async (e) => {
    e.preventDefault();
    if (!registerForm.name.trim()) {
      setError("School name is required");
      return;
    }

    try {
      setRegistering(true);
      setError("");
      const result = await registerSchool(registerForm);
      setShowRegisterModal(false);
      setRegisterForm({
        name: "",
        address: "",
        city: "",
        country: "",
        phone: "",
        email: "",
      });
      router.push(`/kids/school/${result.school.id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to register school");
    } finally {
      setRegistering(false);
    }
  };

  const handleCheckInvitation = async () => {
    if (!invitationCode.trim()) {
      setError("Please enter an invitation code");
      return;
    }

    try {
      setJoining(true);
      setError("");
      const details = await getInvitationDetails(invitationCode);
      setInvitationDetails(details);
    } catch (err) {
      setError(err.response?.data?.error || "Invalid invitation code");
    } finally {
      setJoining(false);
    }
  };

  const handleAcceptInvitation = async () => {
    try {
      setJoining(true);
      setError("");
      const result = await acceptSchoolInvitation(invitationCode);
      setShowJoinModal(false);
      setInvitationCode("");
      setInvitationDetails(null);
      router.push(`/kids/school/${result.school.id}`);
    } catch (err) {
      setError(err.response?.data?.error || "Failed to join school");
    } finally {
      setJoining(false);
    }
  };

  const handleSchoolClick = (school) => {
    router.push(`/kids/school/${school.id}`);
  };

  if (loading || !isAuthenticated) {
    return <KidsLoading message="Loading your schools..." />;
  }

  // Authenticated user view
  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="bg-background border-b border-border sticky top-0 z-50 transition-all duration-300">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Image
              src="/Senin-Kids-logo.png"
              alt="Senin Kids"
              width={48}
              height={48}
              className="w-12 h-12 rounded-xl"
            />
            <div>
              <h1 className="text-2xl font-bold text-purple-600 dark:text-purple-400">
                Senin Kids
              </h1>
              <p className="text-sm text-foreground/60">
                Welcome back, {user?.first_name}!
              </p>
            </div>
          </div>
          <div className="flex items-center gap-3">
            <span className="text-foreground/60">{user?.email}</span>
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-gray-100 dark:bg-gray-800 hover:bg-gray-200 dark:hover:bg-gray-700 text-gray-700 dark:text-gray-300 font-medium transition-colors"
            >
              Logout
            </button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="max-w-7xl mx-auto px-4 sm:px-6 py-8 sm:py-12">
        {/* Welcome Section */}
        <div className="bg-purple-600 text-white rounded-2xl p-8 md:p-12 mb-12 relative overflow-hidden">
          <div className="relative z-10">
            <h2 className="text-4xl md:text-5xl font-bold mb-4">
              Welcome to Senin Kids!
            </h2>
            <p className="text-lg md:text-xl text-white/90 mb-8 max-w-2xl">
              A secure cloud platform for schools, teachers, and students to
              collaborate and learn together.
            </p>
            <div className="flex flex-wrap gap-4">
              {user?.user_type === "principal" && (
                <KidsButton
                  variant="tertiary"
                  size="lg"
                  onClick={() => setShowRegisterModal(true)}
                  // icon="🏫"
                >
                  Register a School
                </KidsButton>
              )}
              <KidsButton
                variant="outline"
                size="lg"
                className="border-white text-white hover:bg-white/20"
                // icon="🔗"
                onClick={() => setShowJoinModal(true)}
              >
                Join with Code
              </KidsButton>
            </div>
          </div>

          {/* Decorative elements */}
          <div className="absolute right-0 top-0 w-1/3 h-full opacity-20">
            <div className="absolute right-10 top-10 text-9xl">📚</div>
            <div className="absolute right-40 bottom-10 text-7xl">✏️</div>
            <div className="absolute right-20 bottom-20 text-6xl">🎨</div>
          </div>
        </div>

        {/* Schools Grid */}
        <div className="mb-8 flex items-center justify-between">
          <h3 className="text-2xl font-bold text-foreground/80">My Schools</h3>
          {user?.user_type === "principal" && (
            <KidsButton
              variant="secondary"
              onClick={() => setShowRegisterModal(true)}
              // icon="➕"
            >
              Add School
            </KidsButton>
          )}
        </div>

        {schools.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {schools.map((school) => (
              <KidsCard
                key={school.id}
                color={
                  school.my_role === "principal"
                    ? "#7A48E6"
                    : school.my_role === "teacher"
                      ? "#E8469C"
                      : "#5B8CFF"
                }
                onClick={() => handleSchoolClick(school)}
                className="group"
              >
                <div className="flex items-start justify-between mb-4">
                  <div className="w-16 h-16 rounded-2xl bg-kids-primary/10 flex items-center justify-center text-4xl">
                    🏫
                  </div>
                  <span
                    className="px-3 py-1 rounded-full text-white text-xs font-semibold"
                    style={{
                      backgroundColor:
                        school.my_role === "principal"
                          ? "#7A48E6"
                          : school.my_role === "teacher"
                            ? "#E8469C"
                            : "#5B8CFF",
                    }}
                  >
                    {school.my_role === "principal" && "👑 "}
                    {school.my_role === "teacher" && "👩‍🏫 "}
                    {school.my_role === "student" && "🎒 "}
                    {school.my_role}
                  </span>
                </div>
                <h4 className="text-xl font-bold text-foreground mb-1">
                  {school.name}
                </h4>
                <p className="text-sm text-foreground/60 mb-4">
                  {school.school_code}
                </p>

                <div className="grid grid-cols-3 gap-2 text-center border-t pt-4">
                  <div>
                    <p className="text-2xl font-bold text-kids-primary">
                      {school.total_classrooms || 0}
                    </p>
                    <p className="text-xs text-foreground/60">Classes</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-kids-secondary">
                      {school.total_teachers || 0}
                    </p>
                    <p className="text-xs text-foreground/60">Teachers</p>
                  </div>
                  <div>
                    <p className="text-2xl font-bold text-kids-tertiary">
                      {school.total_students || 0}
                    </p>
                    <p className="text-xs text-foreground/60">Students</p>
                  </div>
                </div>
              </KidsCard>
            ))}
          </div>
        ) : (
          <KidsEmptyState
            // icon="🏫"
            title="No Schools Yet"
            message={`You're not part of any school yet. ${user?.user_type === "principal" ? "Register a new school" : "ask your school to send you an invitation!"}`}
            action={
              user?.user_type === "principal" && (
                <KidsButton
                  variant="primary"
                  size="lg"
                  onClick={() => setShowRegisterModal(true)}
                  // icon="🏫"
                >
                  Register Your School
                </KidsButton>
              )
            }
          />
        )}

        {/* Features Section */}
        <div className="mt-16">
          <h3 className="text-2xl font-bold text-foreground/90 mb-8 text-center">
            What can you do with Senin Kids?
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            <KidsCard icon="👑" color="#7A48E6">
              <h4 className="text-lg font-bold text-foreground/90 mb-2">
                For Principals
              </h4>
              <p className="text-foreground/60 text-sm">
                Register your school, manage teachers and students, and oversee
                all classrooms. Keep track of everything in one place!
              </p>
            </KidsCard>
            <KidsCard icon="👩‍🏫" color="#E8469C">
              <h4 className="text-lg font-bold text-foreground/90 mb-2">
                For Teachers
              </h4>
              <p className="text-foreground/60 text-sm">
                Create fun classrooms, upload study materials, share
                assignments, and track student submissions. Teaching made easy!
              </p>
            </KidsCard>
            <KidsCard icon="🎒" color="#5B8CFF">
              <h4 className="text-lg font-bold text-foreground/90 mb-2">
                For Students
              </h4>
              <p className="text-foreground/60 text-sm">
                Join classrooms, access study materials, download resources, and
                submit assignments. Learning has never been more fun!
              </p>
            </KidsCard>
          </div>
        </div>
      </main>

      {/* Register School Modal */}
      <KidsModal
        isOpen={showRegisterModal}
        onClose={() => setShowRegisterModal(false)}
        title="Register Your School"
        icon="🏫"
        size="md"
      >
        <form onSubmit={handleRegisterSchool} className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          <KidsInput
            label="School Name *"
            // icon="🏫"
            placeholder="Enter your school name"
            value={registerForm.name}
            onChange={(e) =>
              setRegisterForm({ ...registerForm, name: e.target.value })
            }
          />

          <KidsInput
            label="Address"
            // icon="📍"
            placeholder="School address"
            value={registerForm.address}
            onChange={(e) =>
              setRegisterForm({ ...registerForm, address: e.target.value })
            }
          />

          <div className="grid grid-cols-2 gap-4">
            <KidsInput
              label="City"
              placeholder="City"
              value={registerForm.city}
              onChange={(e) =>
                setRegisterForm({ ...registerForm, city: e.target.value })
              }
            />
            <KidsInput
              label="Country"
              placeholder="Country"
              value={registerForm.country}
              onChange={(e) =>
                setRegisterForm({ ...registerForm, country: e.target.value })
              }
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <KidsInput
              label="Phone"
              // icon="📞"
              placeholder="Contact number"
              value={registerForm.phone}
              onChange={(e) =>
                setRegisterForm({ ...registerForm, phone: e.target.value })
              }
            />
            <KidsInput
              label="Email"
              // icon="📧"
              type="email"
              placeholder="School email"
              value={registerForm.email}
              onChange={(e) =>
                setRegisterForm({ ...registerForm, email: e.target.value })
              }
            />
          </div>

          <div className="flex gap-4 pt-4">
            <KidsButton
              type="button"
              variant="outline"
              className="flex-1"
              onClick={() => setShowRegisterModal(false)}
            >
              Cancel
            </KidsButton>
            <KidsButton
              type="submit"
              variant="primary"
              className="flex-1"
              loading={registering}
            >
              Register School
            </KidsButton>
          </div>
        </form>
      </KidsModal>

      {/* Join School Modal */}
      <KidsModal
        isOpen={showJoinModal}
        onClose={() => {
          setShowJoinModal(false);
          setInvitationCode("");
          setInvitationDetails(null);
          setError("");
        }}
        title="Join a School"
        icon="🔗"
        size="md"
      >
        <div className="space-y-4">
          {error && (
            <div className="p-4 bg-red-50 border border-red-200 rounded-xl text-red-600 text-sm">
              {error}
            </div>
          )}

          {!invitationDetails ? (
            <>
              <KidsInput
                label="Invitation Code"
                // icon="🎟️"
                placeholder="Enter your invitation code"
                value={invitationCode}
                onChange={(e) => setInvitationCode(e.target.value)}
              />
              <p className="text-sm text-gray-500">
                Ask your school principal or teacher for an invitation code to
                join!
              </p>
              <div className="flex gap-4 pt-4">
                <KidsButton
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => setShowJoinModal(false)}
                >
                  Cancel
                </KidsButton>
                <KidsButton
                  type="button"
                  variant="primary"
                  className="flex-1"
                  onClick={handleCheckInvitation}
                  loading={joining}
                >
                  Check Code
                </KidsButton>
              </div>
            </>
          ) : (
            <div className="text-center">
              <div className="w-24 h-24 mx-auto mb-4 rounded-2xl bg-kids-primary/10 flex items-center justify-center text-5xl">
                🏫
              </div>
              <h3 className="text-2xl font-bold text-gray-800 mb-2">
                {invitationDetails.school_name}
              </h3>
              <p className="text-gray-500 mb-4">
                You&apos;ve been invited to join as a{" "}
                <span className="font-semibold text-kids-primary">
                  {invitationDetails.role}
                </span>
              </p>
              <p className="text-sm text-gray-400">
                Invited by: {invitationDetails.invited_by}
              </p>

              <div className="flex gap-4 pt-6">
                <KidsButton
                  type="button"
                  variant="outline"
                  className="flex-1"
                  onClick={() => {
                    setInvitationDetails(null);
                    setInvitationCode("");
                  }}
                >
                  Back
                </KidsButton>
                <KidsButton
                  type="button"
                  variant="primary"
                  className="flex-1"
                  onClick={handleAcceptInvitation}
                  loading={joining}
                >
                  Join School
                </KidsButton>
              </div>
            </div>
          )}
        </div>
      </KidsModal>
    </div>
  );
}
