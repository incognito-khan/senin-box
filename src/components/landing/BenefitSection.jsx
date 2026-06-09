"use client";

import React from "react";
import Image from "next/image";
import Link from "next/link";
import { ArrowRight } from "lucide-react";

export const BenefitSection = ({ slides, currentSlide, whyChooseFeatures, KIDS_COLORS }) => {
  return (
    <section className="py-12 sm:py-20 px-4 sm:px-6 bg-card/50">
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row items-center gap-12">
          <div className="flex-1">
            <div className="grid grid-cols-1 grid-rows-1 relative overflow-hidden min-h-[300px]">
              {slides.map((slide, index) => {
                const isCurrentSlide = index === currentSlide;
                const isPrevSlide =
                  index === (currentSlide - 1 + slides.length) % slides.length;
                const isNextSlide = index === (currentSlide + 1) % slides.length;

                if (!isCurrentSlide && !isPrevSlide && !isNextSlide) {
                  return null;
                }

                return (
                  <div
                    key={index}
                    className={`col-start-1 row-start-1 transition-opacity duration-700 ease-in-out ${
                      isCurrentSlide
                        ? "opacity-100 z-10"
                        : "opacity-0 pointer-events-none z-0"
                    }`}
                  >
                    <div className="mb-8 text-center lg:text-left">
                      <p
                        className="text-sm font-bold uppercase tracking-wider mb-2"
                        style={{ color: "var(--primary-accent)" }}
                      >
                        Why Senin Box?
                      </p>
                      <h2 className="text-3xl sm:text-4xl lg:text-5xl font-bold mb-4 sm:mb-6">
                        Smarter, Safer, and Made Just for You
                      </h2>
                      <p className="text-lg sm:text-xl text-secondary-foreground">
                        Senin Box is more than cloud storage. It’s a secure, intelligent, and
                        easy-to-use platform that keeps your files safe, accessible, and organized
                        for every type of user.
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6 mt-8">
              {whyChooseFeatures.map((feature, index) => {
                const FeatureIcon = feature.icon;
                return (
                  <div key={index} className="flex gap-4 group">
                    <div
                      className="w-12 h-12 rounded-2xl flex items-center justify-center flex-shrink-0 transition-all duration-300 group-hover:scale-110"
                      style={{
                        background:
                          currentSlide === 1 ? KIDS_COLORS.primary : "var(--primary-accent)",
                      }}
                    >
                      <FeatureIcon className="w-6 h-6 text-white" />
                    </div>
                    <div>
                      <h3 className="font-bold text-lg mb-1">{feature.title}</h3>
                      <p className="text-secondary-foreground text-sm leading-relaxed">
                        {feature.description}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="flex-1">
            <div className="grid grid-cols-1 grid-rows-1 bg-card rounded-3xl p-8 border border-border overflow-hidden min-h-[350px]">
              {slides.map((slide, index) => {
                const isCurrentSlide = index === currentSlide;
                const isPrevSlide =
                  index === (currentSlide - 1 + slides.length) % slides.length;
                const isNextSlide = index === (currentSlide + 1) % slides.length;

                if (!isCurrentSlide && !isPrevSlide && !isNextSlide) {
                  return null;
                }

                return (
                  <div
                    key={index}
                    className={`text-center col-start-1 row-start-1 transition-opacity duration-700 ease-in-out ${
                      isCurrentSlide
                        ? "opacity-100 z-10"
                        : "opacity-0 pointer-events-none z-0"
                    }`}
                  >
                    <div
                      className="w-20 h-20 rounded-full flex items-center justify-center mx-auto mb-6"
                      style={{ backgroundColor: "var(--primary-light)" }}
                    >
                      <Image src="/logo.png" alt="Senin Box" width={48} height={48} />
                    </div>

                    <h3 className="text-2xl font-bold mb-2">Start Free Today</h3>
                    <p className="text-secondary-foreground mb-6">
                      {index === 1
                        ? "No credit card required. Get your child started in seconds."
                        : index === 0
                        ? "No credit card required. Secure your personal cloud in seconds."
                        : index === 2
                        ? "No credit card required. Get your family organized and secure in seconds."
                        : "No credit card required. Empower your team with secure cloud storage in seconds."}
                    </p>

                    {slide.comingSoon && index === 1 ? (
                      <button
                        className="px-8 py-4 rounded-full font-semibold text-lg transition-all duration-300 shadow-xl"
                        style={{
                          background: KIDS_COLORS.primary,
                          color: "white",
                        }}
                      >
                        Coming Soon
                      </button>
                    ) : (
                      <Link
                        href={slide.signupLink}
                        className="inline-flex items-center gap-2 px-8 py-4 rounded-full text-white font-semibold transition-all duration-300 hover:scale-105"
                        style={{
                          backgroundColor:
                            index === 1 ? KIDS_COLORS.primary : "var(--primary-accent)",
                          boxShadow:
                            index === 1
                              ? "0 10px 20px rgba(187, 130, 177, 0.3)"
                              : `0 10px 20px var(--primary-glow)`,
                        }}
                      >
                        Get Started
                        <ArrowRight className="w-5 h-5" />
                      </Link>
                    )}
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
