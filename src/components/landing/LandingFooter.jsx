"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";

export const LandingFooter = ({
  currentSlide,
  setShowPrivacy,
  setShowTerms,
}) => {
  return (
    <footer className="py-12 px-6 border-t border-border mt-12 bg-background">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <Image
              src={currentSlide === 1 ? "/kids-logo-icon.png" : "/logo.png"}
              alt="Senin Box"
              width={32}
              height={32}
              className="w-8 h-8"
            />
            <span className="text-xl font-bold">
              Senin <span style={{ color: "var(--primary-accent)" }}>Box</span>
            </span>
          </div>
          <p className="text-secondary-foreground text-sm">
            © {new Date().getFullYear()} Senin Box. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/download"
              className="text-secondary-foreground hover:text-[var(--primary-accent)] transition-colors cursor-pointer text-sm font-medium"
            >
              Download
            </Link>
            <button
              onClick={() => setShowPrivacy(true)}
              className="text-secondary-foreground hover:text-[var(--primary-accent)] transition-colors cursor-pointer text-sm font-medium"
            >
              Privacy Policy
            </button>
            <button
              onClick={() => setShowTerms(true)}
              className="text-secondary-foreground hover:text-[var(--primary-accent)] transition-colors cursor-pointer text-sm font-medium"
            >
              Terms of Service
            </button>
            <Link
              href="mailto:contact@seninbox.com"
              className="text-secondary-foreground hover:text-[var(--primary-accent)] transition-colors text-sm font-medium"
            >
              Contact
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
};
