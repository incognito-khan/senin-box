"use client";

import React from "react";
import { ThemeProvider } from "next-themes";

export default function KidsLayout({ children }) {
  return (
    <ThemeProvider attribute="class" defaultTheme="system" enableSystem>
      <div className="min-h-screen">
        <style jsx global>{`
          .bg-kids-primary {
            background-color: var(--kids-primary);
          }
          .bg-kids-secondary {
            background-color: var(--kids-secondary);
          }
          .bg-kids-tertiary {
            background-color: var(--kids-tertiary);
          }

          .text-kids-primary {
            color: var(--kids-primary);
          }
          .text-kids-secondary {
            color: var(--kids-secondary);
          }
          .text-kids-tertiary {
            color: var(--kids-tertiary);
          }

          .border-kids-primary {
            border-color: var(--kids-primary);
          }
          .border-kids-secondary {
            border-color: var(--kids-secondary);
          }
          .border-kids-tertiary {
            border-color: var(--kids-tertiary);
          }

          .ring-kids-primary {
            --tw-ring-color: var(--kids-primary);
          }
          .ring-kids-secondary {
            --tw-ring-color: var(--kids-secondary);
          }
          .ring-kids-tertiary {
            --tw-ring-color: var(--kids-tertiary);
          }

          /* Fun animations */
          @keyframes bounce-fun {
            0%,
            100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-5px);
            }
          }

          @keyframes wiggle {
            0%,
            100% {
              transform: rotate(0deg);
            }
            25% {
              transform: rotate(-3deg);
            }
            75% {
              transform: rotate(3deg);
            }
          }

          @keyframes pop-in {
            0% {
              transform: scale(0.8);
              opacity: 0;
            }
            100% {
              transform: scale(1);
              opacity: 1;
            }
          }

          @keyframes slide-up {
            0% {
              transform: translateY(20px);
              opacity: 0;
            }
            100% {
              transform: translateY(0);
              opacity: 1;
            }
          }

          @keyframes float {
            0%,
            100% {
              transform: translateY(0);
            }
            50% {
              transform: translateY(-10px);
            }
          }

          @keyframes sparkle {
            0%,
            100% {
              opacity: 1;
              transform: scale(1);
            }
            50% {
              opacity: 0.5;
              transform: scale(0.8);
            }
          }

          .animate-bounce-fun {
            animation: bounce-fun 0.5s ease-in-out;
          }
          .animate-wiggle {
            animation: wiggle 0.5s ease-in-out;
          }
          .animate-pop-in {
            animation: pop-in 0.3s ease-out;
          }
          .animate-slide-up {
            animation: slide-up 0.4s ease-out;
          }
          .animate-float {
            animation: float 3s ease-in-out infinite;
          }
          .animate-sparkle {
            animation: sparkle 1.5s ease-in-out infinite;
          }

          /* Fun hover effects */
          .hover-bounce:hover {
            animation: bounce-fun 0.3s ease-in-out;
          }
          .hover-wiggle:hover {
            animation: wiggle 0.3s ease-in-out;
          }

          /* Kids scrollbar */
          .kids-scrollbar::-webkit-scrollbar {
            width: 10px;
          }

          .kids-scrollbar::-webkit-scrollbar-track {
            background: #f0f0f0;
            border-radius: 10px;
          }

          .kids-scrollbar::-webkit-scrollbar-thumb {
            background: linear-gradient(
              to bottom,
              var(--kids-primary),
              var(--kids-secondary)
            );
            border-radius: 10px;
          }

          .kids-scrollbar::-webkit-scrollbar-thumb:hover {
            background: linear-gradient(
              to bottom,
              var(--kids-secondary),
              var(--kids-primary)
            );
          }

          /* Fun gradients */
          .gradient-kids {
            background: linear-gradient(
              135deg,
              var(--kids-primary),
              var(--kids-secondary)
            );
          }

          .gradient-kids-soft {
            background: linear-gradient(135deg, #f5f0ff, #fff0f7);
          }

          /* Selection color */
          ::selection {
            background: var(--kids-secondary);
            color: white;
          }
        `}</style>
        {children}
      </div>
    </ThemeProvider>
  );
}
