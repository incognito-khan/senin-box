"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";
import LanguageSelector from "../layout/language-selector";

export const DownloadNavbar = () => {
  const { theme, setTheme } = useTheme();

  return (
    <nav className="fixed top-0 left-0 right-0 z-50 bg-background/80 backdrop-blur-md border-b border-border transition-all duration-300">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-4">
        <div className="flex items-center justify-between gap-4">
          {/* Logo */}
          <Link href="/Senin-Box" className="flex items-center gap-3">
            <Image
              src="/logo.png"
              alt="Senin Box"
              width={40}
              height={40}
              className="w-10 h-10 flex-shrink-0"
            />
            <span className="text-2xl font-bold text-foreground">
              Senin <span className="text-[#0d9488]">Box</span>
            </span>
          </Link>

          {/* Right Side */}
          <div className="flex items-center gap-4">
            <LanguageSelector />
            <button
              onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
              className="p-2 rounded-full bg-secondary hover:bg-secondary-background/30 cursor-pointer transition-colors"
            >
              {theme === "dark" ? <Sun size={18} /> : <Moon size={18} />}
            </button>
            <Link
              href="/auth/login"
              className="hidden sm:block px-5 py-2.5 rounded-full border border-[#0d9488] text-[#0d9488] font-medium transition-all duration-300 hover:bg-[#0d9488]/10"
            >
              Login
            </Link>
            <Link
              href="/auth/sign-up"
              className="px-6 py-2.5 rounded-full bg-[#0d9488] text-white font-medium transition-all duration-300 hover:shadow-lg hover:shadow-[#0d9488]/20"
            >
              Get Started
            </Link>
          </div>
        </div>
      </div>
    </nav>
  );
};
