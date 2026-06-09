"use client";

import React, { useState } from "react";
import dynamic from "next/dynamic";
import { DownloadNavbar } from "@/components/download/DownloadNavbar";
import { DownloadHero } from "@/components/download/DownloadHero";
import { PlatformSection } from "@/components/download/PlatformSection";
import TermsModal from "@/components/auth/TermsCondition";
import PrivacyModal from "@/components/auth/PrivacyModal";

// Lazy load footer
const LandingFooter = dynamic(() =>
  import("@/components/landing/LandingFooter").then((mod) => mod.LandingFooter),
);

export default function DownloadPage() {
  const [showTerms, setShowTerms] = useState(false);
  const [showPrivacy, setShowPrivacy] = useState(false);

  return (
    <div className="min-h-screen bg-background text-foreground transition-all duration-700">
      <DownloadNavbar />
      
      <main>
        <DownloadHero />
        <PlatformSection />
      </main>

      <LandingFooter
        currentSlide={0} // Default teal theme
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
