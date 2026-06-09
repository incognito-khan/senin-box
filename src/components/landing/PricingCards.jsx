"use client";

import React from "react";
import Link from "next/link";
import { CheckCircle } from "lucide-react";

export const PricingCards = ({ slides, currentSlide }) => {
  return (
    <section className="py-16 sm:py-24 px-4 sm:px-6 relative overflow-hidden">
      <div
        className="absolute top-0 right-0 w-[500px] h-[500px] rounded-full blur-[120px] -z-10 translate-x-1/2 -translate-y-1/2 opacity-20"
        style={{ background: "var(--primary-accent)" }}
      />

      <div className="max-w-7xl mx-auto">
        <div className="text-center mb-16">
          <h1 className="text-3xl sm:text-4xl md:text-5xl font-bold mb-6">
            The Perfect Plan for{" "}
            <span style={{ color: "var(--primary-accent)" }}>Every Need</span>
          </h1>
          <p className="text-lg sm:text-xl text-secondary-foreground max-w-2xl mx-auto">
            Tailored storage and intelligent tools designed to fit your unique needs.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6 lg:gap-8">
          {slides.map((slide, index) => (
            <div
              key={index}
              className="bg-card rounded-[2.5rem] p-8 border border-border/50 relative overflow-hidden flex flex-col h-full shadow-lg transition-all duration-500 hover:shadow-2xl hover:scale-[1.02] group"
            >
              {slide.comingSoon && (
                <div
                  className="absolute top-4 right-4 px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider z-20 shadow-sm"
                  style={{ background: slide.color, color: "white" }}
                >
                  Coming Soon
                </div>
              )}

              <div className="absolute -right-6 -bottom-6 opacity-[0.03] rotate-12 select-none pointer-events-none group-hover:scale-110 transition-transform duration-500">
                <slide.icon className="w-48 h-48" />
              </div>

              <div className="flex flex-col items-center text-center mb-8">
                <div
                  className="w-16 h-16 rounded-2xl flex items-center justify-center mb-6 shadow-2xl"
                  style={{
                    background: slide.color,
                    boxShadow: `0 10px 20px ${slide.color}44`,
                  }}
                >
                  <slide.icon className="w-8 h-8 text-white" />
                </div>
                <h3
                  className="text-2xl font-extrabold mb-3 tracking-tight"
                  style={{ color: slide.color }}
                >
                  {slide.subtitle}
                </h3>
                <p className="text-sm font-medium text-secondary-foreground leading-relaxed italic opacity-80 min-h-[40px]">
                  {slide.tagline}
                </p>
              </div>

              <div className="flex-1 mb-8">
                <ul className="space-y-4">
                  {slide.keyPoints.map((item, i) => (
                    <li key={i} className="flex gap-3 items-start text-sm text-secondary-foreground group/item">
                      <div
                        className="w-5 h-5 rounded-full flex-shrink-0 flex items-center justify-center mt-0.5"
                        style={{ background: `${slide.color}15` }}
                      >
                        <CheckCircle className="w-3.5 h-3.5" style={{ color: slide.color }} />
                      </div>
                      <span className="group-hover/item:text-foreground transition-colors duration-300 font-medium leading-tight">
                        {item}
                      </span>
                    </li>
                  ))}
                </ul>
              </div>

              <div className="space-y-3 mt-auto relative z-10">
                {slide.comingSoon ? (
                  <div
                    className="block w-full py-3.5 rounded-2xl text-center font-bold text-base text-white opacity-80 cursor-default shadow-md"
                    style={{ background: slide.color }}
                  >
                    Coming Soon
                  </div>
                ) : (
                  <Link
                    href={slide.signupLink}
                    className="block w-full py-3.5 rounded-2xl text-center font-bold text-base text-white transition-all duration-500 shadow-md hover:shadow-xl active:scale-95 group/btn overflow-hidden relative"
                    style={{ background: slide.color }}
                  >
                    <span className="relative z-10">
                      {index === 0
                        ? "Join Individual"
                        : index === 1
                        ? "Kids"
                        : index === 2
                        ? "Join Family"
                        : "Join Corporate"}
                    </span>
                  </Link>
                )}

                {!slide.comingSoon && (
                  <Link
                    href={slide.signinLink}
                    className="block w-full py-3.5 rounded-2xl border-2 font-bold text-base transition-all duration-300 hover:bg-secondary text-center"
                    style={{ borderColor: `${slide.color}22`, color: slide.color }}
                  >
                    Sign In
                  </Link>
                )}
              </div>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
};
