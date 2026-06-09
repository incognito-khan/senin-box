"use client";

import React from "react";

export const FeaturesSection = ({ slides, currentSlide }) => {
  return (
    <section className="py-12 sm:py-20 px-4 sm:px-6 bg-card/50">
      <div className="max-w-7xl mx-auto">
        <div className="grid grid-cols-1 grid-rows-1 overflow-hidden">
          {slides.map((slide, index) => {
            const isCurrentSlide = index === currentSlide;
            const isPrevSlide =
              index === (currentSlide - 1 + slides.length) % slides.length;
            const isNextSlide = index === (currentSlide + 1) % slides.length;

            if (!isCurrentSlide && !isPrevSlide && !isNextSlide) {
              return null;
            }

            const currentFeatures = slide.featuresSection;

            return (
              <div
                key={index}
                className={`col-start-1 row-start-1 transition-opacity duration-700 ease-in-out ${
                  isCurrentSlide
                    ? "opacity-100 z-10"
                    : "opacity-0 pointer-events-none z-0"
                }`}
              >
                <div className="text-center mb-10 sm:mb-16">
                  <h2 className="text-3xl sm:text-4xl font-bold mb-4">
                    {currentFeatures.title}
                  </h2>
                  <p className="text-lg sm:text-xl text-secondary-foreground max-w-2xl mx-auto">
                    {currentFeatures.description}
                  </p>
                </div>

                <div className="grid md:grid-cols-2 lg:grid-cols-3 gap-8">
                  {currentFeatures.features.map((feature, featureIndex) => {
                    const FeatureIcon = feature.icon;

                    return (
                      <div
                        key={featureIndex}
                        className="bg-card p-6 sm:p-8 rounded-2xl border border-border transition-all duration-300 group hover:scale-[1.02]"
                        style={{ borderColor: "var(--primary-glow)" }}
                      >
                        <div
                          className="w-14 h-14 rounded-xl flex items-center justify-center mb-6 transition-colors duration-500"
                          style={{ backgroundColor: "var(--primary-light)" }}
                        >
                          <FeatureIcon
                            className="w-6 h-6 sm:w-8 sm:h-8"
                            style={{ color: "var(--primary-accent)" }}
                          />
                        </div>
                        <h3 className="text-xl font-semibold mb-3">
                          {feature.title}
                        </h3>
                        <p className="text-secondary-foreground">
                          {feature.description}
                        </p>
                      </div>
                    );
                  })}
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </section>
  );
};
