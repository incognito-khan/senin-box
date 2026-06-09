"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { familyService } from "@/lib/familyService";
import { showToast } from "@/store/slices/toastSlice";
import { fetchUserProfile, setUser } from "@/store/slices/authSlice";
import { Users as HiOutlineUserGroup } from "lucide-react";
import { Button } from "@/components/ui/button";

export default function FamilySetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [familyName, setFamilyName] = useState("");

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    const userStr = localStorage.getItem("user");

    if (!token) {
      router.push("/auth/login");
      return;
    }

    // Check if user has already completed setup
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.has_completed_setup) {
          router.push("/dashboard");
          return;
        }
      } catch (e) {
        console.error("Error parsing user data:", e);
      }
    }

    setIsCheckingAuth(false);
  }, [router]);

  const handleSetup = async () => {
    if (!familyName.trim()) {
      dispatch(
        showToast({
          message: "Please enter a family name",
          type: "error",
        }),
      );
      return;
    }

    setIsLoading(true);
    try {
      // Create family - backend returns { family, user, success }
      const response = await familyService.createFamily(familyName.trim());

      if (response && (response.success || response.family)) {
        // Update localStorage immediately with the returned user (has has_completed_setup: true)
        const updatedUser = response.user;
        if (updatedUser) {
          localStorage.setItem("user", JSON.stringify(updatedUser));
          // Update Redux state directly — avoids relying on fetchUserProfile
          dispatch(setUser(updatedUser));
        }

        dispatch(
          showToast({
            message: "Family created successfully!",
            type: "success",
          }),
        );

        // Check if there's an invitation to accept
        const invitationKey = searchParams.get("invitation");
        if (invitationKey) {
          router.push(`/auth/accept-invitation/${invitationKey}`);
        } else {
          router.push("/dashboard/pricing?q=setup&type=family");
        }
      } else {
        throw new Error("Failed to create family. Please try again.");
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Family setup failed",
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
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-xl p-8">
          <div className="w-16 h-16 mx-auto mb-6 bg-teal-100 rounded-full flex items-center justify-center">
            <HiOutlineUserGroup className="w-8 h-8 text-teal-600" />
          </div>

          <div className="flex items-center justify-center gap-3 mb-4">
            <img src="/logo.png" alt="logo" className="w-8 object-contain" />
            <h1 className="text-2xl font-semibold text-gray-800">Senin Box</h1>
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mb-2 text-center">
            Create Your Family
          </h2>
          <p className="text-gray-500 mb-8 text-center">
            Give your family a name and start sharing files securely with your
            family members.
          </p>

          <div className="mb-6">
            <label className="block text-sm font-medium text-gray-700 mb-2">
              Family Name
            </label>
            <input
              type="text"
              value={familyName}
              onChange={(e) => setFamilyName(e.target.value)}
              placeholder="e.g., The Smiths"
              className="w-full px-4 py-3 text-black border border-gray-300 rounded-lg focus:outline-none focus:ring-2 focus:ring-teal-500"
              disabled={isLoading}
            />
          </div>

          <div className="space-y-3 text-left mb-8 bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-teal-500 rounded-full" />
              <span className="text-sm text-gray-600">
                Share files with family members
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-teal-500 rounded-full" />
              <span className="text-sm text-gray-600">
                Invite unlimited members
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-teal-500 rounded-full" />
              <span className="text-sm text-gray-600">
                Shared storage space
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-teal-500 rounded-full" />
              <span className="text-sm text-gray-600">
                Manage access easily
              </span>
            </div>
          </div>

          <Button
            onClick={handleSetup}
            disabled={isLoading || !familyName.trim()}
            className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Creating Family..." : "Create Family"}
          </Button>

          <button
            onClick={() => router.push("/auth/setup")}
            className="w-full mt-3 text-gray-600 py-2 hover:text-gray-800 transition text-sm"
            disabled={isLoading}
          >
            Go Back
          </button>
        </div>
      </div>
    </div>
  );
}

