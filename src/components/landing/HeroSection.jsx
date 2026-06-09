"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { ArrowRight, ArrowLeft, CheckCircle } from "lucide-react";

export const HeroSection = ({
  slides,
  currentSlide,
  setCurrentSlide,
  showTimer,
  KIDS_COLORS,
}) => {
  return (
    <section
      className={`pb-12 sm:pb-20 px-4 sm:px-6 transition-all duration-300 ${
        showTimer ? "pt-32 sm:pt-36" : "pt-20 sm:pt-28"
      }`}
    >
      <div className="max-w-7xl mx-auto">
        <div className="flex flex-col lg:flex-row items-center gap-12">
          {/* Left Content - Slider */}
          <div className="flex-1 text-center lg:text-left relative mb-24 lg:mb-0">
            <div className="grid grid-cols-1 grid-rows-1 overflow-hidden min-h-[500px]">
              {slides.map((slide, index) => {
                const isCurrentSlide = index === currentSlide;
                const isPrevSlide =
                  index === (currentSlide - 1 + slides.length) % slides.length;
                const isNextSlide =
                  index === (currentSlide + 1) % slides.length;

                if (!isCurrentSlide && !isPrevSlide && !isNextSlide) {
                  return null;
                }

                return (
                  <div
                    key={index}
                    className={`col-start-1 row-start-1 mt-8 transition-opacity duration-700 ease-in-out ${
                      isCurrentSlide
                        ? "opacity-100 z-10"
                        : "opacity-0 pointer-events-none z-0"
                    }`}
                  >
                    <p style={{ color: "var(--primary-accent)" }}>
                      {slide.subtitle}
                    </p>
                    <h1 className="text-3xl sm:text-4xl md:text-5xl lg:text-6xl font-bold leading-tight mb-4 sm:mb-6">
                      {slide.title}
                    </h1>
                    <p className="text-base sm:text-xl text-secondary-foreground mb-6 sm:mb-8 max-w-xl mx-auto lg:mx-0">
                      {slide.description}
                    </p>
                    <div className="flex flex-col sm:flex-row gap-4 justify-center lg:justify-start mb-12">
                      {slide.comingSoon && index !== 1 ? (
                        <div
                          className="px-8 py-4 rounded-full bg-secondary border-2 font-semibold text-lg text-center"
                          style={{
                            borderColor: "var(--primary-glow)",
                            color: "var(--primary-accent)",
                          }}
                        >
                          Coming Soon
                        </div>
                      ) : slide.comingSoon && index === 1 ? (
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
                        <>
                          <Link
                            href={slide.signupLink}
                            className="px-6 sm:px-8 py-3 sm:py-4 rounded-full text-white font-semibold text-base sm:text-lg transition-all duration-300 flex items-center justify-center gap-2 group relative overflow-hidden shadow-lg"
                            style={{
                              background:
                                index === 1
                                  ? KIDS_COLORS.primary
                                  : "var(--primary-accent)",
                              boxShadow:
                                index === 1
                                  ? "0 10px 20px rgba(187, 130, 177, 0.3)"
                                  : `0 10px 20px var(--primary-glow)`,
                            }}
                          >
                            <div className="absolute inset-0 bg-white/20 -translate-x-full group-hover:translate-x-0 transition-transform duration-500" />
                            <span className="relative z-10">Get Started Free</span>
                            <ArrowRight className="w-5 h-5 group-hover:translate-x-1 transition-transform relative z-10" />
                          </Link>
                          <Link
                            href={slide.signinLink}
                            className="px-6 sm:px-8 py-3 sm:py-4 rounded-full border-2 font-semibold text-base sm:text-lg transition-all duration-300 flex items-center justify-center hover:bg-secondary"
                            style={{
                              borderColor:
                                index === 1
                                  ? KIDS_COLORS.secondary
                                  : "var(--primary-accent)",
                              color:
                                index === 1
                                  ? KIDS_COLORS.secondary
                                  : "var(--primary-accent)",
                            }}
                          >
                            Sign In
                          </Link>
                        </>
                      )}
                    </div>

                    {/* Trust Badges */}
                    <div className="flex flex-col gap-6 justify-center lg:justify-start">
                      {slide.highlights.map((highlight, idx) => (
                        <div
                          key={idx}
                          className="flex items-center gap-2 text-secondary-foreground"
                        >
                          <CheckCircle
                            className="w-4 h-4 sm:w-5 sm:h-5"
                            style={{ color: "var(--primary-accent)" }}
                          />
                          <span className="text-sm sm:text-base">{highlight}</span>
                        </div>
                      ))}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* Slider Controls */}
            <div className="absolute -bottom-[68px] left-0 right-0 lg:right-auto flex items-center gap-6 mt-12 justify-center lg:justify-start">
              <button
                onClick={() =>
                  setCurrentSlide(
                    (prev) => (prev - 1 + slides.length) % slides.length
                  )
                }
                className="group relative w-12 h-12 rounded-full backdrop-blur-md border transition-all duration-300 hover:scale-110 hover:shadow-lg flex items-center justify-center cursor-pointer"
                style={{
                  background:
                    currentSlide === 1
                      ? KIDS_COLORS.primary
                      : "var(--primary-light)",
                  borderColor:
                    currentSlide === 1 ? "transparent" : "var(--primary-glow)",
                  boxShadow:
                    currentSlide === 1
                      ? "0 5px 15px rgba(187, 130, 177, 0.4)"
                      : `0 0 15px var(--primary-glow)`,
                }}
              >
                <ArrowLeft
                  className="w-5 h-5 transition-transform duration-300 group-hover:-translate-x-0.5"
                  style={{
                    color: currentSlide === 1 ? "white" : "var(--primary-accent)",
                  }}
                />
              </button>

              <div className="flex gap-2">
                {slides.map((_, index) => (
                  <button
                    key={index}
                    onClick={() => setCurrentSlide(index)}
                    className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                      index === currentSlide
                        ? "w-8 shadow-md"
                        : "w-2 bg-border hover:w-4"
                    }`}
                    style={{
                      background:
                        index === currentSlide
                          ? currentSlide === 1
                            ? KIDS_COLORS.primary
                            : "var(--primary-accent)"
                          : undefined,
                    }}
                  />
                ))}
              </div>

              <button
                onClick={() => setCurrentSlide((prev) => (prev + 1) % slides.length)}
                className="group relative w-12 h-12 rounded-full backdrop-blur-md border transition-all duration-300 hover:scale-110 hover:shadow-lg flex items-center justify-center cursor-pointer"
                style={{
                  background:
                    currentSlide === 1
                      ? KIDS_COLORS.primary
                      : "var(--primary-light)",
                  borderColor:
                    currentSlide === 1 ? "transparent" : "var(--primary-glow)",
                  boxShadow:
                    currentSlide === 1
                      ? "0 5px 15px rgba(187, 130, 177, 0.4)"
                      : `0 0 15px var(--primary-glow)`,
                }}
              >
                <ArrowRight
                  className="w-5 h-5 transition-transform duration-300 group-hover:translate-x-0.5"
                  style={{
                    color: currentSlide === 1 ? "white" : "var(--primary-accent)",
                  }}
                />
              </button>
            </div>
          </div>

          {/* Right Content - Illustration Slider */}
          <div className="flex-1 relative">
            <div className="grid grid-cols-1 grid-rows-1">
              {slides.map((slide, index) => {
                const isCurrentSlide = index === currentSlide;
                const isPrevSlide =
                  index === (currentSlide - 1 + slides.length) % slides.length;
                const isNextSlide =
                  index === (currentSlide + 1) % slides.length;

                if (!isCurrentSlide && !isPrevSlide && !isNextSlide) {
                  return null;
                }

                const IconComponent = slide.rightContent.icon;
                const FloatingIconComponent = slide.rightContent.floatingIcon;

                return (
                  <div
                    key={index}
                    className={`col-start-1 row-start-1 flex items-center gap-6 transition-opacity duration-700 ease-in-out ${
                      isCurrentSlide
                        ? "opacity-100 z-10"
                        : "opacity-0 pointer-events-none z-0"
                    }`}
                  >
                    <div className="relative w-full">
                      {/* Main Card */}
                      <div className="bg-card rounded-3xl p-5 sm:p-8 shadow-2xl border border-border overflow-hidden relative">
                        <div className="flex items-center gap-3 sm:gap-4 mb-6">
                          <div
                            className="w-12 h-12 rounded-full flex items-center justify-center transition-colors duration-500"
                            style={{ backgroundColor: "var(--primary-light)" }}
                          >
                            <IconComponent
                              className="w-6 h-6"
                              style={{ color: "var(--primary-accent)" }}
                            />
                          </div>
                          <div>
                            <h3 className="font-semibold text-lg">
                              {slide.rightContent.cardTitle}
                            </h3>
                            <p className="text-sm text-secondary-foreground">
                              {slide.rightContent.cardSubtitle}
                            </p>
                          </div>
                        </div>

                        {/* File Items */}
                        <div className="space-y-3">
                          {slide.rightContent.files.map((file, fileIndex) => (
                            <div
                              key={fileIndex}
                              className="flex items-center gap-3 p-3 bg-background rounded-xl border border-border transition-all duration-300 hover:scale-[1.02]"
                              style={{ borderColor: "var(--primary-glow)" }}
                            >
                              <div
                                className={`w-10 h-10 ${file.color} rounded-lg flex items-center justify-center`}
                              >
                                <span className="text-white text-xs font-bold">
                                  {file.name.split(".")[1].toUpperCase()}
                                </span>
                              </div>
                              <div className="flex-1">
                                <p className="font-medium text-sm truncate">
                                  {file.name}
                                </p>
                                <p className="text-xs text-secondary-foreground">
                                  {file.size}
                                </p>
                              </div>
                              <CheckCircle
                                className="w-5 h-5"
                                style={{ color: "var(--primary-accent)" }}
                              />
                            </div>
                          ))}
                        </div>

                        {/* Storage Bar */}
                        <div className="mt-6">
                          <div className="flex justify-between text-xs sm:text-sm mb-2">
                            <span className="text-secondary-foreground">
                              Storage Used
                            </span>
                            <span className="font-semibold">
                              {slide.rightContent.storageUsed}
                            </span>
                          </div>
                          <div className="h-2 bg-secondary rounded-full overflow-hidden">
                            <div
                              className="h-full rounded-full transition-all duration-700"
                              style={{
                                width: `${slide.rightContent.storagePercent}%`,
                                background: "var(--primary-gradient)",
                                boxShadow: `0 0 10px var(--primary-glow)`,
                              }}
                            />
                          </div>
                        </div>
                      </div>

                      {/* Floating Elements */}
                      <div
                        className="absolute -top-4 -right-4 text-white p-4 rounded-2xl shadow-lg transition-all duration-500"
                        style={{
                          background: "var(--primary-gradient)",
                          boxShadow: `0 5px 15px var(--primary-glow)`,
                        }}
                      >
                        <FloatingIconComponent className="w-6 h-6" />
                      </div>
                      <div className="absolute -bottom-4 -left-4 bg-card border border-border p-4 rounded-2xl shadow-lg">
                        <div className="flex items-center gap-2">
                          <div className="w-8 h-8 bg-green-500 rounded-full flex items-center justify-center">
                            <CheckCircle className="w-4 h-4 text-white" />
                          </div>
                          <span className="text-sm font-medium">
                            {slide.rightContent.floatingBadge}
                          </span>
                        </div>
                      </div>
                    </div>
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
