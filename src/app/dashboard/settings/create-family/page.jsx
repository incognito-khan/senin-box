"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { familyService } from "@/lib/familyService";
import { showToast } from "@/store/slices/toastSlice";
import { fetchUserProfile } from "@/store/slices/authSlice";
import { Users as HiOutlineUsers, ArrowLeft as HiOutlineArrowLeft } from "lucide-react";

export default function CreateFamilyPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const [familyName, setFamilyName] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      router.push("/auth/login");
      return;
    }

    // Check if user already has a family
    const checkFamily = async () => {
      try {
        const familyResult = await familyService.getUserFamily();
        if (familyResult.family) {
          dispatch(
            showToast({
              message: "You are already part of a family",
              type: "info",
            }),
          );
          router.push("/dashboard/family?tab=files");
          return;
        }
      } catch (error) {
        // Ignore API errors while checking
        console.error("Error checking family status:", error);
      } finally {
        setIsCheckingAuth(false);
      }
    };

    checkFamily();
  }, [router, dispatch]);

  const handleBack = () => {
    router.push("/dashboard/settings");
  };

  const handleSetup = async () => {
    if (!familyName.trim()) return;

    setIsLoading(true);
    try {
      const result = await familyService.createFamily(familyName.trim());

      dispatch(fetchUserProfile());
      dispatch(
        showToast({
          message: "Family created successfully!",
          type: "success",
        }),
      );

      router.push("/dashboard/family");
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to create family",
          type: "error",
        }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-700 rounded-full animate-spin"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-10 py-5 sm:py-7 max-w-3xl mx-auto">
      <button
        onClick={handleBack}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors cursor-pointer"
      >
        <HiOutlineArrowLeft size={20} />
        <span>Back</span>
      </button>

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-6">
          <img src="/logo.png" alt="logo" className="w-10 object-contain" />
          <h1 className="text-3xl font-semibold">Create Family</h1>
        </div>
      </div>

      <h2 className="text-2xl font-semibold mb-2">Name your family space</h2>
      <p className="text-sm text-muted-foreground mb-8">
        Create a shared space for your family members to store and organize
        files together.
      </p>

      <div className="mb-6">
        <label className="text-sm font-medium mb-2 block">Family Name</label>
        <div className="relative">
          <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
            <HiOutlineUsers size={20} />
          </span>
          <input
            type="text"
            value={familyName}
            onChange={(e) => setFamilyName(e.target.value)}
            placeholder="Enter family name"
            className="w-full border border-border rounded-lg py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-teal-700 bg-background"
          />
        </div>
      </div>

      <button
        onClick={handleSetup}
        disabled={isLoading || !familyName.trim()}
        className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
      >
        {isLoading ? "Creating Family..." : "Create Family"}
      </button>
    </div>
  );
}

