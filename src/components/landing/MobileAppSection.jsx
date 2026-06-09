"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { Smartphone, CheckCircle, Download, Zap } from "lucide-react";
import { DiApple, DiAndroid } from "react-icons/di";

export const MobileAppSection = ({ currentSlide, slides }) => {
  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 relative overflow-hidden bg-background">
      {/* Artistic Background Orbs */}
      <div
        className="absolute top-1/4 -left-20 w-80 h-80 rounded-full blur-[100px] opacity-20 animate-pulse"
        style={{ background: "var(--primary-accent)" }}
      />
      <div
        className="absolute bottom-1/4 -right-20 w-80 h-80 rounded-full blur-[100px] opacity-20 animate-pulse"
        style={{ background: slides[currentSlide]?.color || "#0ea5e9" }}
      />

      <div className="max-w-7xl mx-auto">
        <div className="bg-card/40 backdrop-blur-3xl border border-white/10 rounded-[3rem] overflow-hidden shadow-2xl relative">
          <div className="flex flex-col lg:flex-row items-center gap-10 lg:gap-12 p-6 sm:p-10 md:p-16">
            {/* Image Side */}
            <div className="flex-1 relative order-2 lg:order-1">
              <div className="relative z-10 transform hover:scale-105 transition-transform duration-700">
                <Image
                  src="/senin-box-mobile.png"
                  alt="Senin Box Mobile App Mockup"
                  width={500}
                  height={800}
                  className="w-full h-auto drop-shadow-[0_20px_50px_rgba(0,0,0,0.5)]"
                />
                <div className="absolute -bottom-6 -right-6 bg-white/10 backdrop-blur-xl border border-white/20 p-6 rounded-2xl shadow-xl hidden md:block">
                  <div className="flex items-center gap-3 mb-2">
                    <div className="w-10 h-10 rounded-full bg-green-500/20 flex items-center justify-center">
                      <Zap className="w-5 h-5 text-green-500" />
                    </div>
                    <div>
                      <p className="text-xs font-semibold text-white/60 uppercase">
                        Performance
                      </p>
                      <p className="text-sm font-bold text-white/60">
                        Ultra Fast Sync
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div
                className="absolute inset-0 blur-[80px] opacity-30 -z-10"
                style={{ background: "var(--primary-gradient)" }}
              />
            </div>

            {/* Text Side */}
            <div className="flex-1 space-y-8 order-1 lg:order-2">
              <div className="space-y-4 text-center lg:text-left">
                <div
                  className="inline-flex items-center gap-2 px-4 py-1.5 rounded-full text-sm font-bold tracking-wider uppercase"
                  style={{
                    background: "var(--primary-light)",
                    color: "var(--primary-accent)",
                  }}
                >
                  <Smartphone className="w-4 h-4" />
                  Mobile Application
                </div>
                <h2 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-black leading-tight tracking-tight">
                  Your Cloud, <br />
                  <span style={{ color: "var(--primary-accent)" }}>
                    Everywhere You Go
                  </span>
                </h2>
                <p className="text-base sm:text-lg md:text-xl text-secondary-foreground leading-relaxed max-w-xl">
                  Take your personal cloud space with you. The Senin Box mobile
                  app delivers a seamless, high-performance experience with all
                  the AI-powered tools you love, right in your pocket.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                {[
                  "Instant Mobile Sync",
                  "Push Notifications",
                  "Offline File Access",
                  "Fingerprint Security",
                ].map((feature, i) => (
                  <div
                    key={i}
                    className="flex items-center gap-3 text-secondary-foreground"
                  >
                    <div className="w-6 h-6 rounded-full bg-white/5 flex items-center justify-center border border-white/10">
                      <CheckCircle
                        className="w-4 h-4"
                        style={{ color: "var(--primary-accent)" }}
                      />
                    </div>
                    <span className="font-medium text-sm md:text-base">
                      {feature}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-4 flex flex-col sm:flex-row gap-6 justify-center lg:justify-start">
                <Link
                  href="/download"
                  className="group relative px-10 py-5 rounded-2xl bg-white text-black font-black text-lg transition-all duration-300 hover:scale-105 hover:shadow-[0_0_30px_rgba(255,255,255,0.3)] shadow-xl flex items-center justify-center gap-3"
                >
                  <Download className="w-6 h-6" />
                  Download Now
                </Link>
                <div className="flex flex-col justify-center">
                  <p className="text-xs font-bold uppercase tracking-widest text-secondary-foreground opacity-60 mb-3 text-center lg:text-left">
                    Coming Soon on
                  </p>
                  <div className="flex gap-6 opacity-40 grayscale hover:grayscale-0 hover:opacity-100 transition-all duration-500 justify-center lg:justify-start">
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <DiApple className="text-2xl" />
                      <span>App Store</span>
                    </div>
                    <div className="flex items-center gap-2 text-sm font-bold">
                      <DiAndroid className="text-2xl" />
                      <span>Play Store</span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
