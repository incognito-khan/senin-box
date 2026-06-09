"use client";

import React, { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector } from "@/store/hooks";
import { Loader2, Shield } from "lucide-react";

export default function SuperAdminAuthLayout({ children }) {
  const router = useRouter();
  const { user, isLoading: authLoading } = useAppSelector((state) => state.auth);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    if (mounted && !authLoading) {
      if (!user) {
        router.push("/auth/login");
      } else if (!user.is_superuser) {
        router.push("/dashboard");
      }
    }
  }, [mounted, user, authLoading, router]);

  if (!mounted || authLoading || !user || !user.is_superuser) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <div className="relative w-16 h-16">
          <Loader2 className="w-16 h-16 animate-spin text-button" />
          <div className="absolute inset-0 flex items-center justify-center">
            <Shield className="w-6 h-6 text-button" />
          </div>
        </div>
        <p className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-[0.2em] animate-pulse">
          Initializing Secure Admin Session...
        </p>
      </div>
    );
  }

  return <>{children}</>;
}
