"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Sun, Moon, Bell, X } from "lucide-react";
import LanguageSelector from "../layout/language-selector";

export const LandingNavbar = ({
  showTimer,
  setShowTimer,
  theme,
  setTheme,
  currentSlide,
  isAuthenticated,
  KIDS_COLORS,
}) => {
  return (
    <nav
      className={`fixed left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border transition-all duration-300 ${
        showTimer ? "top-[100px] sm:top-[70px]" : "top-0"
      }`}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-2 sm:py-4">
        <div className="flex items-center justify-between gap-2 sm:gap-4">
          {/* Logo */}
          <div className="flex items-center gap-2 sm:gap-3 min-w-0">
            <Image
              src={currentSlide === 1 ? "/kids-logo-icon.png" : "/logo.png"}
              alt="Senin Box"
              width={currentSlide === 1 ? 50 : 40}
              height={currentSlide === 1 ? 50 : 40}
              className={`${
                currentSlide === 1 ? "w-10 sm:w-12 h-10 sm:h-12" : "w-8 sm:w-10 h-8 sm:h-10"
              } flex-shrink-0`}
            />
            <span className="text-lg sm:text-2xl font-bold text-foreground whitespace-nowrap">
              Senin <span style={{ color: "var(--primary-accent)" }}>Box</span>
            </span>
          </div>

          {/* Right Side - Language, Theme Toggle & Buttons */}
          <div className="flex items-center gap-1 sm:gap-4 flex-shrink-0">
            <LanguageSelector />
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 rounded-full bg-secondary hover:bg-secondary-background/30 cursor-pointer transition-colors"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>

            {!showTimer && (
              <button
                onClick={() => setShowTimer(true)}
                className="p-2 rounded-full bg-secondary hover:bg-secondary-background/30 cursor-pointer transition-colors"
                title="Show launch timer"
              >
                <Bell size={18} style={{ color: "var(--primary-accent)" }} />
              </button>
            )}

            {isAuthenticated ? (
              <Link
                href="/dashboard"
                className="px-4 sm:px-6 py-2 sm:py-2.5 rounded-full border border-teal-600 font-medium text-xs sm:text-base transition-all duration-300 whitespace-nowrap"
                style={{
                  borderColor: "var(--primary-accent)",
                  color: "var(--primary-accent)",
                }}
              >
                Dashboard
              </Link>
            ) : (
              <>
                <Link
                  href="/auth/login"
                  className="px-3 sm:px-5 py-2 sm:py-2.5 rounded-full border font-medium text-xs sm:text-base transition-all duration-300 whitespace-nowrap"
                  style={{
                    borderColor: "var(--primary-accent)",
                    color: currentSlide === 1 ? KIDS_COLORS.secondary : "var(--primary-accent)",
                  }}
                >
                  Login
                </Link>

                <Link
                  href="/auth/sign-up"
                  className="px-4 sm:px-6 py-2 sm:py-2.5 rounded-full text-white font-medium text-xs sm:text-base transition-all duration-300 whitespace-nowrap shadow-sm"
                  style={{
                    background: currentSlide === 1 ? KIDS_COLORS.primary : "var(--primary-accent)",
                  }}
                >
                  Register
                </Link>
              </>
            )}
          </div>
        </div>
      </div>
    </nav>
  );
};
