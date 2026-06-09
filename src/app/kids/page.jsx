"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { useTheme } from "next-themes";
import {
  GraduationCap,
  BookOpen,
  Users,
  Shield,
  Star,
  ArrowRight,
  CheckCircle,
  Sparkles,
  School,
  FileText,
  MessageCircle,
  Upload,
  FolderOpen,
  Award,
  Heart,
  Sun,
  Moon,
  Play,
  Zap,
  UploadCloud,
} from "lucide-react";
import { isKidsAuthenticated } from "@/lib/kidsService";
import TermsModal from "@/components/auth/TermsCondition";

export default function KidsLandingPage() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [showTermsModal, setShowTermsModal] = useState(false);

  useEffect(() => {
    // If already logged in, redirect to dashboard
    if (isKidsAuthenticated()) {
      router.push("/kids/dashboard");
    }
  }, [router]);

  const features = [
    {
      icon: <School className="w-8 h-8" />,
      title: "School-Level Administration",
      description:
        "Principals can register their school, create classrooms, assign teachers, and manage the entire academic structure from one central dashboard.",
      color: "from-purple-500 to-indigo-500",
      emoji: "🏫",
    },
    {
      icon: <BookOpen className="w-8 h-8" />,
      title: "Classroom Management",
      description:
        "Teachers manage assigned classrooms, enroll students, upload materials, create assignments, and monitor all student activity.",
      color: "from-pink-500 to-rose-500",
      emoji: "📚",
    },
    {
      icon: <UploadCloud className="w-8 h-8" />,
      title: "Cloud File Storage",
      description:
        "Secure cloud-based storage for organizing files, folders, assignments, and academic resources within each classroom.",
      color: "from-orange-500 to-yellow-500",
      emoji: "📂",
    },
    {
      icon: <MessageCircle className="w-8 h-8" />,
      title: "School & Classroom Announcements",
      description:
        "Principals can broadcast announcements school-wide or per classroom, while teachers can post updates within their classrooms.",
      color: "from-green-500 to-emerald-500",
      emoji: "📢",
    },
    {
      icon: <Award className="w-8 h-8" />,
      title: "Assignment Submission & Grading",
      description:
        "Students submit assignments directly in classrooms. Teachers review, grade, and track submissions with full visibility.",
      color: "from-blue-500 to-cyan-500",
      emoji: "📝",
    },
    {
      icon: <Shield className="w-8 h-8" />,
      title: "Full Administrative Oversight",
      description:
        "Principals have complete visibility into classrooms, assignments, submissions, and uploaded content across the school.",
      color: "from-teal-500 to-green-500",
      emoji: "🔒",
    },
  ];

  const userTypes = [
    {
      title: "Principal",
      emoji: "👨‍💼",
      description: "Full control over school operations",
      features: [
        "Register and manage school",
        "Create and assign classrooms",
        "Add teachers and students",
        "View all files, assignments & submissions",
        "Post school-wide or classroom announcements",
      ],
      color: "from-purple-600 to-purple-800",
      borderColor: "border-purple-400",
    },
    {
      title: "Teacher",
      emoji: "👩‍🏫",
      description: "Manage classrooms and student performance",
      features: [
        "Access assigned classrooms",
        "Enroll students",
        "Upload files and assignments",
        "Review and grade submissions",
        "Post classroom announcements",
      ],
      color: "from-pink-500 to-pink-700",
      borderColor: "border-pink-400",
    },
    {
      title: "Student",
      emoji: "🎒",
      description: "Access learning materials and submit work",
      features: [
        "Join enrolled classrooms",
        "Access shared files & folders",
        "View and submit assignments",
        "Track submission status",
        "Receive announcements",
      ],
      color: "from-yellow-500 to-orange-500",
      borderColor: "border-yellow-400",
    },
  ];

  // const stats = [
  //   { number: "1000+", label: "Happy Schools", emoji: "🏫" },
  //   { number: "5000+", label: "Amazing Teachers", emoji: "👩‍🏫" },
  //   { number: "50000+", label: "Super Students", emoji: "🎒" },
  //   { number: "100000+", label: "Files Shared", emoji: "📁" },
  // ];

  const stats = [
    { number: "3", label: "User Dashboards", emoji: "🖥️" },
    { number: "Unlimited", label: "Classrooms", emoji: "🏫" },
    { number: "Secure", label: "Cloud Storage", emoji: "☁️" },
    { number: "Centralized", label: "School Control", emoji: "🔒" },
  ];

  const testimonials = [
    {
      quote:
        "Senin Kids gives us complete visibility across all classrooms. Managing teachers and academic content is now centralized and structured.",
      author: "School Administrator",
      role: "Principal",
      avatar: "👨‍💼",
    },
    {
      quote:
        "Assignment tracking and grading is straightforward. I can monitor every submission without losing control of classroom materials.",
      author: "Classroom Educator",
      role: "Teacher",
      avatar: "👩‍🏫",
    },
    {
      quote:
        "Everything I need for my classes is organized in one place. Submitting assignments is simple and clear.",
      author: "Student User",
      role: "Student",
      avatar: "🎒",
    },
  ];

  return (
    <div className="min-h-screen bg-background">
      {/* Navigation */}
      <nav className="fixed top-0 left-0 right-0 z-50 bg-background backdrop-blur-md border-b border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3 sm:py-4">
          <div className="flex items-center justify-between">
            {/* Logo */}
            <div className="flex items-center gap-3">
              <Image
                src="/Senin-Kids-logo.png"
                alt="Senin Kids"
                width={48}
                height={48}
                className="w-10 h-10 sm:w-12 sm:h-12 rounded-xl"
              />
              <div>
                <h1 className="text-xl sm:text-2xl font-bold text-purple-600 dark:text-purple-400">
                  Senin Kids
                </h1>
                <p className="text-xs text-foreground/60 hidden sm:block">
                  Education Cloud Platform
                </p>
              </div>
            </div>

            {/* Nav Links - Hidden on mobile */}
            <div className="hidden md:flex items-center gap-6">
              <span className="text-foreground/60 font-medium">
                For Schools & Education
              </span>
            </div>

            {/* Auth Buttons */}
            <div className="flex items-center gap-2 sm:gap-3">
              {/* Theme Toggle */}
              <button
                onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
                className="p-2 sm:p-2.5 rounded-xl border border-border text-foreground/60 hover:bg-kids-primary hover:text-white transition-all cursor-pointer"
                aria-label="Toggle theme"
              >
                {theme === "dark" ? (
                  <Sun className="w-5 h-5" />
                ) : (
                  <Moon className="w-5 h-5" />
                )}
              </button>
              <Link
                href="/kids/auth/login"
                className="px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl border border-border text-foreground/60 hover:bg-kids-primary hover:text-white font-medium text-sm sm:text-base transition-all"
              >
                Sign In
              </Link>
              <Link
                href="/kids/auth/register"
                className="px-4 sm:px-6 py-2 sm:py-2.5 rounded-xl bg-purple-600 text-white font-medium text-sm sm:text-base hover:bg-purple-700 transition-all"
              >
                Get Started
              </Link>
            </div>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <section className="relative pt-28 sm:pt-32 pb-16 sm:pb-20 px-4 sm:px-6 z-10">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col lg:flex-row items-center gap-8 lg:gap-12">
            {/* Left Content */}
            <div className="flex-1 text-center lg:text-left">
              <div className="inline-flex items-center gap-2 px-4 py-2 bg-kids-primary/20 rounded-full mb-6">
                <GraduationCap className="w-4 h-4 text-kids-primary" />
                <span className="text-sm font-medium text-kids-primary">
                  Role-Based School Management System
                </span>
              </div>

              <h1 className="text-4xl sm:text-5xl lg:text-6xl font-bold leading-tight mb-6 text-foreground/80">
                Centralized Digital Infrastructure{" "}
                <span className="text-kids-primary/60">for Schools</span>
              </h1>

              <p className="text-lg sm:text-xl text-foreground/60 mb-8 max-w-xl mx-auto lg:mx-0">
                A role-based cloud platform where principals oversee operations,
                teachers manage classrooms, and students access structured
                academic resources all in one secure system.
              </p>

              {/* CTA Buttons */}
              <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-10">
                <Link
                  href="/kids/auth/register"
                  className="px-8 py-4 rounded-xl bg-purple-600 text-white hover:bg-purple-700 font-semibold text-lg transition-all duration-300 flex items-center justify-center gap-2"
                >
                  <ArrowRight className="w-5 h-5" />
                  Launch Your School
                </Link>
                <Link
                  href="/kids/auth/login"
                  className="px-8 py-4 rounded-xl border border-border text-foreground/60 hover:bg-kids-primary hover:text-white font-semibold text-lg transition-all duration-300 flex items-center justify-center gap-2"
                >
                  Access Dashboard
                </Link>
              </div>

              {/* Trust Badges */}
              <div className="flex flex-wrap gap-4 sm:gap-6 justify-center lg:justify-start">
                {["Secure & Private", "GDPR Compliant", "School Friendly"].map(
                  (badge, index) => (
                    <div
                      key={index}
                      className="flex items-center gap-2 text-foreground/60"
                    >
                      <CheckCircle className="w-4 h-4 text-kids-primary" />
                      <span className="text-sm font-medium">{badge}</span>
                    </div>
                  ),
                )}
              </div>
            </div>

            {/* Right Content - Hero Illustration */}
            <div className="flex-1 relative mt-8 lg:mt-0">
              <div className="relative w-full max-w-lg mx-auto">
                {/* Main Card */}
                <div className="bg-white dark:bg-gray-900 rounded-2xl p-4 sm:p-8 shadow-lg border border-gray-200 dark:border-gray-800">
                  {/* Header */}
                  <div className="flex items-center gap-2 sm:gap-4 mb-6">
                    <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-purple-500 to-pink-500 flex items-center justify-center text-2xl shadow-lg">
                      🏫
                    </div>
                    <div>
                      <h3 className="font-bold text-xl text-gray-900 dark:text-white">
                        Sunshine Academy
                      </h3>
                      <p className="text-sm text-gray-500 dark:text-gray-400">
                        Virtual School Dashboard
                      </p>
                    </div>
                  </div>

                  {/* Quick Stats */}
                  <div className="grid grid-cols-3 gap-1.5 sm:gap-3 mb-6">
                    {[
                      {
                        label: "Classes",
                        value: "12",
                        color:
                          "bg-purple-50 dark:bg-purple-950/30 text-purple-600 dark:text-purple-400",
                      },
                      {
                        label: "Students",
                        value: "284",
                        color:
                          "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
                      },
                      {
                        label: "Files",
                        value: "1.2K",
                        color:
                          "bg-gray-100 dark:bg-gray-800 text-gray-700 dark:text-gray-300",
                      },
                    ].map((stat, index) => (
                      <div
                        key={index}
                        className={`${stat.color} rounded-xl p-3 text-center`}
                      >
                        <p className="text-base sm:text-xl font-bold">{stat.value}</p>
                        <p className="text-[10px] sm:text-xs font-medium">{stat.label}</p>
                      </div>
                    ))}
                  </div>

                  {/* Classroom List */}
                  <div className="space-y-3">
                    {[
                      {
                        name: "Art & Creativity",
                        students: 24,
                        color: "bg-purple-600",
                      },
                      {
                        name: "Science Lab",
                        students: 28,
                        color: "bg-purple-600",
                      },
                      {
                        name: "Mathematics",
                        students: 26,
                        color: "bg-purple-600",
                      },
                    ].map((classroom, index) => (
                      <div
                        key={index}
                        className="flex items-center gap-3 p-3 bg-gray-50 dark:bg-gray-800 rounded-xl hover:bg-gray-100 dark:hover:bg-gray-700 transition-colors cursor-pointer"
                      >
                        <div
                          className={`w-10 h-10 rounded-xl ${classroom.color} flex items-center justify-center text-white text-sm font-bold`}
                        >
                          {classroom.students}
                        </div>
                        <div className="flex-1">
                          <p className="font-semibold text-gray-900 dark:text-white truncate">
                            {classroom.name}
                          </p>
                          <p className="text-xs text-gray-500 dark:text-gray-400">
                            {classroom.students} students
                          </p>
                        </div>
                        <ArrowRight className="w-4 h-4 text-gray-400" />
                      </div>
                    ))}
                  </div>
                </div>

                {/* Floating Elements */}
                <div className="absolute -top-4 -right-4 bg-purple-600 text-white p-4 rounded-xl shadow-lg">
                  <GraduationCap className="w-6 h-6" />
                </div>
                <div className="absolute -bottom-4 -left-4 bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 p-3 rounded-xl shadow-lg">
                  <div className="flex items-center gap-2">
                    <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                      <CheckCircle className="w-4 h-4 text-white" />
                    </div>
                    <span className="text-sm font-semibold text-gray-900 dark:text-white">
                      Secure
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Stats Section */}
      <section className="relative py-12 sm:py-16 px-4 sm:px-6 z-10">
        <div className="max-w-5xl mx-auto">
          <div className="bg-card rounded-2xl p-6 sm:p-8 border border-border">
            <div className="grid grid-cols-2 md:grid-cols-4 gap-6 sm:gap-8">
              {stats.map((stat, index) => (
                <div key={index} className="text-center">
                  <div className="text-3xl mb-2">{stat.emoji}</div>
                  <p className="text-2xl sm:text-3xl font-bold text-purple-600 dark:text-purple-400">
                    {stat.number}
                  </p>
                  <p className="text-sm text-gray-500 dark:text-gray-400 font-medium">
                    {stat.label}
                  </p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Features Section */}
      <section
        id="features"
        className="relative py-16 sm:py-20 px-4 sm:px-6 z-10"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-kids-primary/20 rounded-full mb-4">
              <Star className="w-4 h-4 text-kids-primary" />
              <span className="text-sm font-medium text-kids-primary">
                Core Features
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 text-foreground/80">
              Centralized School Management
              <span className="text-kids-primary"> in One Secure Platform</span>
            </h2>
            <p className="text-lg text-foreground/60 max-w-2xl mx-auto">
              Manage classrooms, assignments, files, and academic oversight with
              structured role-based dashboards for principals, teachers, and
              students.
            </p>
          </div>

          <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-6 sm:gap-8">
            {features.map((feature, index) => (
              <div
                key={index}
                className="bg-card rounded-2xl p-6 sm:p-8 border border-border hover:border-kids-primary hover:shadow-lg transition-all duration-300 group"
              >
                <div
                  className={`w-16 h-16 rounded-xl bg-kids-primary/20 flex items-center justify-center mb-6 group-hover:bg-kids-primary/50 transition-all`}
                >
                  <div className="text-kids-primary">{feature.icon}</div>
                </div>
                <h3 className="text-xl font-bold mb-3 text-foreground/80">
                  {feature.title}
                </h3>
                <p className="text-foreground/60">{feature.description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* How It Works - User Types */}
      <section
        id="how-it-works"
        className="relative py-16 sm:py-20 px-4 sm:px-6 z-10"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-kids-primary/20 rounded-full mb-4">
              <Users className="w-4 h-4 text-kids-primary" />
              <span className="text-sm font-medium text-kids-primary">
                Role-Based Access
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 text-foreground/80">
              Structured for
              <span className="text-kids-primary">
                {" "}
                Principals, Teachers & Students
              </span>
            </h2>
            <p className="text-lg text-foreground/60 max-w-2xl mx-auto">
              Dedicated dashboards for each role ensuring controlled access,
              centralized oversight, and organized academic workflows.
            </p>
          </div>

          <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
            {userTypes.map((type, index) => (
              <div
                key={index}
                className={`bg-card rounded-2xl p-6 sm:p-8 border border-border hover:shadow-lg transition-all duration-300 relative overflow-hidden group`}
              >
                {/* Background Gradient */}
                <div
                  className={`absolute top-0 right-0 w-32 h-32 bg-purple-50 dark:bg-purple-950/30 opacity-50 rounded-full -translate-y-1/2 translate-x-1/2 group-hover:scale-150 transition-transform duration-500`}
                ></div>

                <div className="relative z-10">
                  <div className="text-5xl mb-4">{type.emoji}</div>
                  <h3 className="text-2xl font-bold mb-2 text-foreground/80">
                    {type.title}
                  </h3>
                  <p className="text-foreground/60 mb-6">{type.description}</p>

                  <ul className="space-y-3">
                    {type.features.map((feature, featureIndex) => (
                      <li
                        key={featureIndex}
                        className="flex items-center gap-3"
                      >
                        <div
                          className={`w-6 h-6 rounded-full bg-purple-600 flex items-center justify-center shrink-0`}
                        >
                          <CheckCircle className="w-3 h-3 text-white" />
                        </div>
                        <span className="text-foreground/60 font-medium">
                          {feature}
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Testimonials */}
      <section
        id="testimonials"
        className="relative py-16 sm:py-20 px-4 sm:px-6 z-10"
      >
        <div className="max-w-7xl mx-auto">
          <div className="text-center mb-12 sm:mb-16">
            <div className="inline-flex items-center gap-2 px-4 py-2 bg-kids-primary/20 rounded-full mb-4">
              <Star className="w-4 h-4 text-kids-primary" />
              <span className="text-sm font-medium text-foreground/60">
                Testimonials
              </span>
            </div>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 text-foreground/80">
              Trusted by <span className="text-kids-primary">Educators</span>
            </h2>
          </div>

          <div className="grid md:grid-cols-3 gap-6 sm:gap-8">
            {testimonials.map((testimonial, index) => (
              <div
                key={index}
                className="bg-card rounded-2xl p-6 sm:p-8 border border-border hover:shadow-lg transition-all duration-300"
              >
                <div className="flex items-center gap-1 mb-4">
                  {[...Array(5)].map((_, i) => (
                    <Star
                      key={i}
                      className="w-5 h-5 text-yellow-400 fill-yellow-400"
                    />
                  ))}
                </div>
                <p className="text-foreground/60 mb-6 italic">
                  &ldquo;{testimonial.quote}&rdquo;
                </p>
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-full bg-kids-primary/20 flex items-center justify-center text-2xl">
                    {testimonial.avatar}
                  </div>
                  <div>
                    <p className="font-bold text-foreground/80">
                      {testimonial.author}
                    </p>
                    <p className="text-sm text-foreground/60">
                      {testimonial.role}
                    </p>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* CTA Section */}
      <section className="relative py-16 sm:py-20 px-4 sm:px-6 z-10">
        <div className="max-w-4xl mx-auto">
          <div className="bg-purple-600 rounded-2xl p-8 sm:p-12 relative overflow-hidden">
            {/* Background Pattern */}
            <div className="absolute inset-0 opacity-10">
              <div className="absolute top-0 left-0 w-40 h-40 bg-white rounded-full -translate-x-1/2 -translate-y-1/2"></div>
              <div className="absolute bottom-0 right-0 w-60 h-60 bg-white rounded-full translate-x-1/3 translate-y-1/3"></div>
            </div>

            <div className="relative z-10 text-center">
              <h2 className="text-2xl sm:text-3xl lg:text-4xl font-bold text-white mb-4">
                Launch Your School’s Digital System Today
              </h2>
              <p className="text-lg sm:text-xl text-white/90 mb-8 max-w-xl mx-auto">
                Create your school, assign teachers, manage classrooms, and
                oversee academic activity from one centralized dashboard.
              </p>
              <div className="flex flex-col sm:flex-row gap-4 justify-center">
                <Link
                  href="/kids/auth/register"
                  className="px-8 py-4 rounded-xl bg-white text-purple-600 hover:bg-gray-100 font-semibold text-lg transition-all duration-300"
                >
                  Create School Account
                </Link>
                <Link
                  href="/kids/auth/login"
                  className="px-8 py-4 rounded-xl border border-white text-white hover:bg-white/10 font-semibold text-lg transition-all duration-300"
                >
                  Sign In
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Back to Main Senin Box */}
      <section className="relative py-8 px-4 sm:px-6 z-10 bg-card">
        <div className="max-w-4xl mx-auto text-center">
          <p className="text-foreground/60 mb-3">
            Looking for Senin Box for businesses?
          </p>
          <Link
            href="/Senin-Box"
            className="inline-flex items-center gap-2 text-purple-600 dark:text-purple-400 hover:text-purple-700 dark:hover:text-purple-300 font-medium transition-colors"
          >
            <ArrowRight className="w-4 h-4 rotate-180" />
            Go to Senin Box
          </Link>
        </div>
      </section>

      {/* Footer */}
      <footer className="relative py-12 px-4 sm:px-6 border-t border-gray-200 dark:border-gray-800 z-10 bg-white dark:bg-gray-950">
        <div className="max-w-7xl mx-auto">
          <div className="flex flex-col md:flex-row items-center justify-between gap-6">
            <div className="flex items-center gap-3">
              <Image
                src="/Senin-Kids-logo.png"
                alt="Senin Kids"
                width={40}
                height={40}
                className="w-10 h-10 rounded-xl"
              />
              <span className="text-xl font-bold text-purple-600 dark:text-purple-400">
                Senin Kids
              </span>
            </div>
            <p className="text-gray-500 dark:text-gray-400 text-sm">
              © {new Date().getFullYear()} Senin Kids. Cloud platform for
              education.
            </p>
            <div className="flex items-center gap-6">
              <div
                onClick={() => setShowTermsModal(true)}
                className="text-gray-500 hover:text-purple-600 dark:hover:text-purple-400 transition-colors text-sm cursor-pointer"
              >
                Privacy
              </div>
              <div
                onClick={() => setShowTermsModal(true)}
                className="text-gray-500 hover:text-purple-600 dark:hover:text-purple-400 transition-colors text-sm cursor-pointer"
              >
                Terms
              </div>
              <Link
                href="/help"
                className="text-gray-500 hover:text-purple-600 dark:hover:text-purple-400 transition-colors text-sm"
              >
                Help
              </Link>
            </div>
          </div>
        </div>
      </footer>

      <TermsModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
      />
    </div>
  );
}
