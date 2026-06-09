"use client";

import { useAppSelector } from "@/store/hooks";
import { useRouter, usePathname } from "next/navigation";
import { useEffect } from "react";

export const AuthGuard = ({ children }) => {
  const { isAuthenticated, isLoading, user } = useAppSelector(
    (state) => state.auth
  );
  const router = useRouter();
  const pathname = usePathname();

  useEffect(() => {
    if (!isLoading && isAuthenticated) {
      // If on setup page and not completed setup, allow access
      if (pathname?.startsWith('/auth/setup')) {
        if (user?.has_completed_setup) {
          // Already completed setup, redirect to dashboard
          if (user?.start_page === "my_box") {
            router.push("/dashboard/my-box");
          } else {
            router.push("/dashboard");
          }
        }
        return; // Allow access to setup pages
      }
      
      // If user hasn't completed setup, redirect to setup
      if (!user?.has_completed_setup) {
        router.push("/auth/setup");
        return;
      }
      
      // User is authenticated and completed setup, redirect to dashboard
      if (user?.start_page === "home") {
        router.push("/dashboard");
      } else if (user?.start_page === "my_box") {
        router.push("/dashboard/my-box");
      } else {
        router.push("/dashboard");
      }
    }
  }, [isAuthenticated, isLoading, router, user, pathname]);

  if (isLoading) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-700 rounded-full animate-spin"></div>
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  if (isAuthenticated && !pathname?.startsWith('/auth/setup')) {
    return null; // Don't render anything while redirecting
  }

  return children;
};
