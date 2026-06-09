"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { organizationService } from "@/lib/organizationService";
import { showToast } from "@/store/slices/toastSlice";
import { setUser } from "@/store/slices/authSlice";
import { Check as HiOutlineCheck } from "lucide-react";

export default function PersonalSetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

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
    setIsLoading(true);
    try {
      const result = await organizationService.setupAccountType({
        user_type: "personal",
      });

      if (result.success) {
        // Update user in localStorage and Redux state directly
        localStorage.setItem("user", JSON.stringify(result.user));
        dispatch(setUser(result.user));

        dispatch(
          showToast({
            message: "Account setup completed!",
            type: "success",
          }),
        );

        // Check if there's an invitation to accept
        const invitationKey = searchParams.get("invitation");
        if (invitationKey) {
          router.push(`/auth/accept-invitation/${invitationKey}`);
        } else {
          router.push("/dashboard");
        }
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Setup failed",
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
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-6 bg-teal-100 rounded-full flex items-center justify-center">
            <HiOutlineCheck className="w-8 h-8 text-teal-600" />
          </div>

          <div className="flex items-center justify-center gap-3 mb-4">
            <img src="/logo.png" alt="logo" className="w-8 object-contain" />
            <h1 className="text-2xl font-semibold text-gray-800">Senin Box</h1>
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            You&apos;re all set!
          </h2>
          <p className="text-gray-500 mb-8">
            Your personal Senin Box account is ready. Start storing and
            organizing your files securely.
          </p>

          <div className="space-y-3 text-left mb-8 bg-gray-50 rounded-lg p-4">
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-teal-500 rounded-full" />
              <span className="text-sm text-gray-600">
                Unlimited file uploads
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-teal-500 rounded-full" />
              <span className="text-sm text-gray-600">
                Secure cloud storage
              </span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-teal-500 rounded-full" />
              <span className="text-sm text-gray-600">Easy file sharing</span>
            </div>
            <div className="flex items-center gap-3">
              <div className="w-2 h-2 bg-teal-500 rounded-full" />
              <span className="text-sm text-gray-600">
                Access from anywhere
              </span>
            </div>
          </div>

          <button
            onClick={handleSetup}
            disabled={isLoading}
            className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            {isLoading ? "Setting up..." : "Go to Dashboard"}
          </button>
        </div>
      </div>
    </div>
  );
}

