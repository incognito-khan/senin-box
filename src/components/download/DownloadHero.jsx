"use client";

import React from "react";
import { Download, ChevronDown } from "lucide-react";
import Link from "next/link";

export const DownloadHero = () => {
  const scrollToPlatforms = () => {
    const element = document.getElementById("platforms");
    element?.scrollIntoView({ behavior: "smooth" });
  };

  return (
    <section className="relative pt-32 pb-20 px-4 overflow-hidden min-h-[70vh] flex flex-col items-center justify-center text-center">
      {/* Background Decorative Elements */}
      <div className="absolute top-1/4 left-1/4 w-64 h-64 bg-[#0d9488]/20 rounded-full blur-[100px] animate-pulse" />
      <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-blue-500/10 rounded-full blur-[120px] animate-pulse delay-700" />

      <div className="max-w-4xl mx-auto relative z-10">
        <div className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full bg-[#0d9488]/10 text-[#0d9488] text-sm font-bold tracking-wider uppercase mb-6 animate-bounce-subtle">
          <Download className="w-4 h-4" />
          Available on all devices
        </div>
        
        <h1 className="text-4xl md:text-6xl lg:text-7xl font-black leading-tight mb-8">
          Your Cloud Space, <br />
          <span className="text-transparent bg-clip-text bg-gradient-to-r from-[#0d9488] to-teal-400">
            Everywhere You Are
          </span>
        </h1>
        
        <p className="text-lg md:text-xl text-secondary-foreground opacity-80 max-w-2xl mx-auto mb-12">
          Sync your files seamlessly across desktop, mobile, and web. 
          Experience the full power of Senin Box AI features on any platform.
        </p>

        <div className="flex flex-col sm:flex-row items-center justify-center gap-6">
          <button 
            onClick={scrollToPlatforms}
            className="px-8 py-4 rounded-2xl bg-[#0d9488] text-white font-bold text-lg hover:scale-105 transition-transform hover:shadow-xl hover:shadow-[#0d9488]/20"
          >
            Download Now
          </button>
          <Link 
            href="/Senin-Box"
            className="px-8 py-4 rounded-2xl bg-secondary/50 backdrop-blur-md border border-border font-bold text-lg hover:bg-secondary transition-colors"
          >
            Learn More
          </Link>
        </div>
      </div>

      <button 
        onClick={scrollToPlatforms}
        className="absolute bottom-10 left-1/2 -translate-x-1/2 animate-bounce p-2 rounded-full hover:bg-secondary/50 transition-colors"
      >
        <ChevronDown size={32} className="text-[#0d9488]" />
      </button>
    </section>
  );
};
