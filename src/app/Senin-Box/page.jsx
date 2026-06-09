"use client";

import React, { useState, useEffect } from "react";
import dynamic from "next/dynamic";
import { useTheme } from "next-themes";
import {
  Cloud,
  Shield,
  Share2,
  Zap,
  Lock,
  Users,
  GraduationCap,
  Sparkles,
  Settings,
  MessageCircle,
  Briefcase,
  Smartphone,
  User,
  FileText,
  X,
} from "lucide-react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { useRouter } from "next/navigation";
import { PricingSection } from "@/components/pricing/PricingSection";
import TermsModal from "@/components/auth/TermsCondition";
import PrivacyModal from "@/components/auth/PrivacyModal";

// Import our new components
import { LandingNavbar } from "@/components/landing/LandingNavbar";
import { HeroSection } from "@/components/landing/HeroSection";
import { TestimonialsSection } from "@/components/landing/TestimonialsSection";

// Lazy load below-the-fold components
const FeaturesSection = dynamic(() =>
  import("@/components/landing/FeaturesSection").then(
    (mod) => mod.FeaturesSection,
  ),
);
const PricingCards = dynamic(() =>
  import("@/components/landing/PricingCards").then((mod) => mod.PricingCards),
);
const BenefitSection = dynamic(() =>
  import("@/components/landing/BenefitSection").then(
    (mod) => mod.BenefitSection,
  ),
);
const MobileAppSection = dynamic(() =>
  import("@/components/landing/MobileAppSection").then(
    (mod) => mod.MobileAppSection,
  ),
);
const LandingFooter = dynamic(() =>
  import("@/components/landing/LandingFooter").then((mod) => mod.LandingFooter),
);
const Logos = dynamic(() =>
  import("@/components/landing/logos").then((mod) => mod.Logos),
);

const THEME_COLORS = {
  individual: "#0d9488",
  kids: "#BB82B1",
  family: "#0ea5e9",
  corporate: "#1e3a8a",
};

const KIDS_COLORS = {
  primary: "#BB82B1",
  secondary: "#85D2EB",
  tertiary: "#D4C8DE",
};

export default function LandingPage() {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const { theme, setTheme } = useTheme();
  const [currentSlide, setCurrentSlide] = useState(0);
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);
  const [showTimer, setShowTimer] = useState(true);

  const slides = [
    {
      subtitle: "Senin Individual",
      title: (
        <>
          Your Personal{" "}
          <span style={{ color: THEME_COLORS.individual }}>Cloud</span>, Your
          Digital Space
        </>
      ),
      description:
        "Senin Individual gives you a secure personal cloud to store photos, documents, and files. Enjoy AI tools, customization, chat, and backup. Start safely with 25 GB free storage.",
      highlights: [
        "25 GB Free Cloud Storage",
        "Secure Backup System",
        "Built-in Private Chat",
      ],
      comingSoon: false,
      signupLink: "/auth/sign-up",
      signinLink: "/auth/login",
      color: THEME_COLORS.individual,
      glow: "rgba(13, 148, 136, 0.3)",
      lightColor: "rgba(13, 148, 136, 0.1)",
      featuresSection: {
        title: (
          <>
            Your{" "}
            <span style={{ color: THEME_COLORS.individual }}>
              Personal Space
            </span>{" "}
            in the Cloud
          </>
        ),
        description:
          "Your files are part of your daily life. Senin Individual gives you a safe, smart cloud space to store, organize, and protect everything important with helpful AI tools.",
        features: [
          {
            icon: Shield,
            title: "Secure & Private",
            description:
              "Secure File Storage Keep your personal files safe and always within reach",
          },
          {
            icon: Share2,
            title: "Easy Sharing",
            description:
              "Automatic Backup Protect memories and documents so nothing important is ever lost",
          },
          {
            icon: Zap,
            title: "Lightning Fast",
            description:
              "Private Cloud Chat Talk and share files easily inside your secure cloud",
          },
          {
            icon: FileText,
            title: "AI Document Summaries",
            description:
              "Understand long documents faster with smart AI summaries",
          },
          {
            icon: Users,
            title: "Simple Collaboration",
            description:
              "Malware Protection Your files stay safe with automatic security scanning",
          },
          {
            icon: Settings,
            title: "Personal Customization",
            description:
              "Arrange your cloud space the way that works best for you",
          },
        ],
      },
      rightContent: {
        cardTitle: "Senin Individual",
        cardSubtitle: "Secure & Fast",
        icon: Cloud,
        files: [
          { name: "Project_Report.pdf", size: "2.4 MB", color: "bg-red-500" },
          { name: "Design_Assets.zip", size: "156 MB", color: "bg-yellow-500" },
          { name: "Meeting_Notes.docx", size: "340 KB", color: "bg-blue-500" },
        ],
        storageUsed: "5.2 GB / 25 GB",
        storagePercent: 45,
        floatingIcon: Shield,
        floatingBadge: "Synced",
      },
      icon: User,
      tagline:
        "“Perfect for you if: You want a personal, private, and secure cloud space.”",
      keyPoints: [
        "Personal documents & photos.",
        "AI organization tools.",
        "Private secure chat.",
        "Custom workspace.",
      ],
    },
    {
      subtitle: "Senin Kids",
      title: (
        <>
          A Safe{" "}
          <span style={{ color: KIDS_COLORS.primary }}>Digital Classroom</span>{" "}
          in the Cloud
        </>
      ),
      description:
        "Senin Kids helps schools manage classes and assignments in a secure cloud. Teachers add students, organize class folders, and students upload work with 25 GB free storage",
      highlights: [
        "25 GB School Storage",
        "Class & Student Management",
        "Assignment Upload System",
      ],
      comingSoon: true,
      signupLink: "/kids/auth/register",
      signinLink: "/kids/auth/login",
      color: THEME_COLORS.kids,
      lightColor: "rgba(187, 130, 177, 0.1)",
      glow: "rgba(187, 130, 177, 0.3)",
      featuresSection: {
        title: (
          <>
            A Safe Place for{" "}
            <span style={{ color: KIDS_COLORS.primary }}>
              Learning and Growth
            </span>
          </>
        ),
        description:
          "Learning should be organized and safe. Senin Kids gives schools a secure cloud platform where teachers guide students, assignments stay organized, and education grows digitally.",
        features: [
          {
            icon: Users,
            title: "Classroom Management",
            description: "Create and organize classes easily.",
          },
          {
            icon: Sparkles,
            title: "Assignment Uploads",
            description: "Students submit homework and projects online.",
          },
          {
            icon: FileText,
            title: "Resource Storage",
            description: "Store lessons and educational materials.",
          },
          {
            icon: MessageCircle,
            title: "School Communication",
            description: "Teachers and students can interact securely.",
          },
          {
            icon: Lock,
            title: "Protected Environment",
            description: "Strong security keeps student data safe.",
          },
          {
            icon: Zap,
            title: "AI Learning Support",
            description: "Use AI tools to simplify study materials.",
          },
        ],
      },
      rightContent: {
        cardTitle: "Senin Kids",
        cardSubtitle: "Collaborate & Share",
        icon: Users,
        files: [
          {
            name: "Science_Project.pdf",
            size: "2.4 MB",
            color: "bg-orange-500",
          },
          { name: "Art_Work.zip", size: "15.6 MB", color: "bg-purple-500" },
          {
            name: "Homework_Notes.docx",
            size: "340 KB",
            color: "bg-green-500",
          },
        ],
        storageUsed: "1.5 GB / 25 GB",
        storagePercent: 63,
        floatingIcon: Shield,
        floatingBadge: "Protected",
      },
      icon: GraduationCap,
      tagline:
        "“Best for schools and students: A safe and organized learning environment.”",
      keyPoints: [
        "Classroom organization.",
        "Assignment management.",
        "Safe school environment.",
        "AI learning support.",
      ],
    },
    {
      subtitle: "Senin Family",
      title: (
        <>
          Where Your{" "}
          <span style={{ color: THEME_COLORS.family }}>Family’s Digital</span>{" "}
          World Comes Together
        </>
      ),
      description:
        "Senin Family creates one shared cloud for your entire family. Store memories, share files, and stay connected through integrated chat and smart backup with 25 GB free storage",
      highlights: [
        "25 GB Free Family Storage",
        "Family Chat & File Sharing",
        "Separate Space for Each Member",
      ],
      comingSoon: false,
      signupLink: "/auth/sign-up?plan=family",
      signinLink: "/auth/login",
      color: THEME_COLORS.family,
      glow: "rgba(14, 165, 233, 0.3)",
      lightColor: "rgba(14, 165, 233, 0.1)",
      featuresSection: {
        title: (
          <>
            A Cloud That Brings Your{" "}
            <span style={{ color: THEME_COLORS.family }}>Family</span> Together
          </>
        ),
        description:
          "Families create countless memories every day. Senin Family keeps those memories safe while helping everyone stay connected, organized, and secure in one shared digital home.",
        features: [
          {
            icon: Users,
            title: "Shared & Private Spaces",
            description: "Keep family photos, videos, and documents together",
          },
          {
            icon: User,
            title: "Personal Space for Everyone",
            description: "Each member can manage their own files privately",
          },
          {
            icon: MessageCircle,
            title: "Family Chat",
            description: "Stay connected with simple and secure messaging.",
          },
          {
            icon: Share2,
            title: "Easy File Sharing",
            description: "Share moments and memories instantly.",
          },
          {
            icon: Shield,
            title: "Safe Backup Protection",
            description: "Your family memories stay protected",
          },
          {
            icon: Cloud,
            title: "Access Anytime Anywhere",
            description: "View and share files from any device",
          },
        ],
      },
      rightContent: {
        cardTitle: "Senin Family",
        cardSubtitle: "Encrypted & Protected",
        icon: Lock,
        files: [
          { name: "School_Forms.pdf", size: "1.8 MB", color: "bg-indigo-500" },
          { name: "Vacation_Photos.zip", size: "320 MB", color: "bg-cyan-500" },
          { name: "Family_Budget.docx", size: "520 KB", color: "bg-pink-500" },
        ],
        storageUsed: "8.4 GB / 25 GB",
        storagePercent: 34,
        floatingIcon: Shield,
        floatingBadge: "Protected",
      },
      icon: Users,
      tagline:
        "“Perfect for families who want to stay connected and keep memories safe.”",
      keyPoints: [
        "Shared family storage.",
        "Memory backup protection.",
        "Integrated family chat.",
        "Privacy for all members.",
      ],
    },
    {
      subtitle: "Senin Corporate",
      title: (
        <>
          The{" "}
          <span style={{ color: THEME_COLORS.corporate }}>Smart Workspace</span>{" "}
          for Modern Teams
        </>
      ),
      description:
        "Senin Corporate provides businesses with secure cloud storage for files, collaboration, and communication. Teams can work efficiently with AI tools, integrated chat, backup protection, and 25 GB starter storage.",
      highlights: [
        "25 GB Business Cloud Storage",
        "Team Chat & Collaboration",
        "AI Tools & Malware Protection",
      ],
      comingSoon: false,
      signupLink: "/auth/sign-up?plan=corporate",
      signinLink: "/auth/login",
      color: THEME_COLORS.corporate,
      glow: "rgba(30, 58, 138, 0.3)",
      lightColor: "rgba(30, 58, 138, 0.1)",
      featuresSection: {
        title: (
          <>
            Built for{" "}
            <span style={{ color: THEME_COLORS.corporate }}>Teams</span> That
            Work Together
          </>
        ),
        description:
          "Great teams need a reliable place for their work. Senin Corporate gives organizations a secure cloud environment to store files, collaborate, communicate, and grow together.",
        features: [
          {
            icon: Users,
            title: "Team Organization",
            description: "Keep company documents structured and easy to find.",
          },
          {
            icon: MessageCircle,
            title: "Internal Chat",
            description:
              "Communicate with colleagues without leaving the platform.",
          },
          {
            icon: Zap,
            title: "AI Insights",
            description: "Turn long reports into quick summaries.",
          },
          {
            icon: Lock,
            title: "Advanced Security",
            description: "Protect sensitive business information",
          },
          {
            icon: Shield,
            title: "Malware Detection",
            description: "Automatically block harmful files.",
          },
          {
            icon: Cloud,
            title: "Secure Backup",
            description: "Keep business data protected at all times",
          },
        ],
      },
      rightContent: {
        cardTitle: "Senin Corporate",
        cardSubtitle: "Encrypted & Protected",
        icon: Lock,
        files: [
          {
            name: "Quarterly_Report.pdf",
            size: "5.4 MB",
            color: "bg-indigo-500",
          },
          { name: "Brand_Assets.zip", size: "480 MB", color: "bg-cyan-500" },
          {
            name: "Board_Meeting_Notes.docx",
            size: "860 KB",
            color: "bg-pink-500",
          },
        ],
        storageUsed: "1.9 GB / 25 GB",
        storagePercent: 24,
        floatingIcon: Shield,
        floatingBadge: "Protected",
      },
      icon: Briefcase,
      tagline:
        "“Ideal for teams and businesses: Secure collaboration at scale.”",
      keyPoints: [
        "Team file organization.",
        "Secure internal chat.",
        "AI document insights.",
        "Malware protection.",
      ],
    },
  ];

  const whyChooseFeatures = [
    {
      icon: Cloud,
      title: "25 GB Free Storage for Everyone",
      description:
        "Start safely with free cloud space for personal, family, corporate, or school files.",
    },
    {
      icon: Sparkles,
      title: "AI Tools & Document Summaries",
      description:
        "Smart AI assists you in organizing, summarizing, and managing your files effortlessly.",
    },
    {
      icon: MessageCircle,
      title: "Built-in Chat for Easy Communication",
      description:
        "Secure chat for families, teams, or classrooms keeps everyone connected.",
    },
    {
      icon: Shield,
      title: "Automatic Backup & Malware Protection",
      description:
        "Your files are always safe, with automated backups and real-time malware scanning.",
    },
    {
      icon: Settings,
      title: "Personalized & Flexible Cloud",
      description:
        "Customize folders, dashboards, and workspace to suit your needs perfectly.",
    },
    {
      icon: User,
      title: "Access Anywhere, Anytime",
      description:
        "Your cloud travels with you—mobile, tablet, or desktop—so files are always within reach.",
    },
  ];

  return (
    <div
      className="min-h-screen bg-background text-foreground transition-all duration-700"
      style={{
        "--primary-accent": slides[currentSlide]?.color || "#0d9488",
        "--primary-gradient": slides[currentSlide]?.color || "#0d9488",
        "--primary-glow":
          slides[currentSlide]?.glow || "rgba(13, 148, 136, 0.3)",
        "--primary-light":
          slides[currentSlide]?.lightColor || "rgba(13, 148, 136, 0.1)",
      }}
    >
      {/* Countdown Timer Top Bar */}
      {showTimer && (
        <div
          className="fixed top-0 left-0 right-0 z-60 text-white py-2 sm:py-3 px-4 shadow-lg flex items-center transition-all duration-700"
          style={{
            background: `linear-gradient(to right, ${slides[currentSlide]?.color || "#0d9488"}, ${slides[currentSlide]?.color + "dd" || "#0ea5e9"}, ${slides[currentSlide]?.color || "#0d9488"})`,
          }}
        >
          <div className="max-w-7xl mx-auto w-full flex items-center justify-between gap-4 relative">
            <div className="flex-1 flex items-center justify-center">
              <h4 className="text-sm sm:text-base font-semibold">
                Stay tuned, many new features are coming soon!
              </h4>
            </div>
            <button
              onClick={() => setShowTimer(false)}
              className="p-1.5 hover:bg-white/20 rounded-full transition-colors cursor-pointer"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      <LandingNavbar
        showTimer={showTimer}
        setShowTimer={setShowTimer}
        theme={theme}
        setTheme={setTheme}
        currentSlide={currentSlide}
        isAuthenticated={isAuthenticated}
        KIDS_COLORS={KIDS_COLORS}
      />

      <HeroSection
        slides={slides}
        currentSlide={currentSlide}
        setCurrentSlide={setCurrentSlide}
        showTimer={showTimer}
        KIDS_COLORS={KIDS_COLORS}
      />

      <FeaturesSection slides={slides} currentSlide={currentSlide} />

      <PricingCards slides={slides} currentSlide={currentSlide} />

      <BenefitSection
        slides={slides}
        currentSlide={currentSlide}
        whyChooseFeatures={whyChooseFeatures}
        KIDS_COLORS={KIDS_COLORS}
      />

      <MobileAppSection currentSlide={currentSlide} slides={slides} />

      <TestimonialsSection />

      <PricingSection
        title={
          <span>
            Choose Your{" "}
            <span style={{ color: "var(--primary-accent)" }}>Perfect Plan</span>
          </span>
        }
        subtitle="Flexible pricing options to match your storage needs. Start free and upgrade anytime."
      />

      <Logos />

      <LandingFooter
        currentSlide={currentSlide}
        setShowPrivacy={setShowPrivacy}
        setShowTerms={setShowTerms}
      />

      <TermsModal isOpen={showTerms} onClose={() => setShowTerms(false)} />
      <PrivacyModal
        isOpen={showPrivacy}
        onClose={() => setShowPrivacy(false)}
      />
    </div>
  );
}
