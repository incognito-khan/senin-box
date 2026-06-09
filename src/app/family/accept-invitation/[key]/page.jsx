"use client";

import { useState, useEffect } from "react";
import { useRouter, useParams } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { familyService } from "@/lib/familyService";
import { showToast } from "@/store/slices/toastSlice";
import { fetchUserProfile } from "@/store/slices/authSlice";
import { Users as HiOutlineUserGroup, Check as HiOutlineCheck, AlertTriangle as HiOutlineExclamation } from "lucide-react";
import Link from "next/link";

export default function AcceptFamilyInvitationPage() {
  const router = useRouter();
  const params = useParams();
  const dispatch = useAppDispatch();
  const invitationKey = params.key;

  const [invitation, setInvitation] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAccepting, setIsAccepting] = useState(false);
  const [error, setError] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    setIsAuthenticated(!!token);
    fetchInvitationDetails();
  }, [invitationKey]);

  const fetchInvitationDetails = async () => {
    try {
      const result = await familyService.getInvitationDetails(invitationKey);
      setInvitation(result);
    } catch (error) {
      setError(error.message || "Invalid or expired invitation");
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccept = async () => {
    if (!isAuthenticated) {
      // Redirect to login with invitation key and type as parameters
      router.push(`/auth/login?invitation=${invitationKey}&type=family`);
      return;
    }

    setIsAccepting(true);
    try {
      const result = await familyService.acceptInvitation(invitationKey);
      dispatch(
        showToast({
          message: result.message || "Successfully joined family",
          type: "success",
        }),
      );

      // Update user profile to reflect the new active family
      dispatch(fetchUserProfile());
      router.push("/dashboard/family");
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to accept invitation",
          type: "error",
        }),
      );
      setError(error.message);
    } finally {
      setIsAccepting(false);
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-teal-600"></div>
      </div>
    );
  }

  if (error && !invitation) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
        <div className="max-w-md w-full mx-4">
          <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
            <div className="w-16 h-16 mx-auto mb-6 bg-red-100 rounded-full flex items-center justify-center">
              <HiOutlineExclamation className="w-8 h-8 text-red-600" />
            </div>
            <h2 className="text-xl font-semibold text-gray-800 mb-2">
              Invalid Invitation
            </h2>
            <p className="text-gray-500 mb-6">{error}</p>
            <Link
              href="/"
              className="inline-block bg-teal-900 text-white py-3 px-6 rounded-lg shadow-md hover:opacity-95 transition"
            >
              Go to Home
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex items-center justify-center bg-gradient-to-br from-gray-50 to-gray-100">
      <div className="max-w-md w-full mx-4">
        <div className="bg-white rounded-2xl shadow-xl p-8 text-center">
          <div className="w-16 h-16 mx-auto mb-6 bg-teal-100 rounded-full flex items-center justify-center">
            <HiOutlineUserGroup className="w-8 h-8 text-teal-600" />
          </div>

          <div className="flex items-center justify-center gap-3 mb-4">
            <img src="/logo.png" alt="logo" className="w-8 object-contain" />
            <h1 className="text-2xl font-semibold text-gray-800">Senin Box</h1>
          </div>

          <h2 className="text-xl font-semibold text-gray-800 mb-2">
            You&apos;re Invited to Join a Family!
          </h2>
          <p className="text-gray-500 mb-6">
            <span className="font-medium text-gray-700">
              {invitation?.invited_by_name}
            </span>{" "}
            has invited you to join their family group.
          </p>

          <div className="bg-teal-50 rounded-lg p-4 mb-6">
            <p className="text-lg font-semibold text-teal-800">
              {invitation?.family_name}
            </p>
          </div>

          <p className="text-sm text-gray-400 mb-6">
            This invitation expires on{" "}
            {invitation?.expires_at
              ? new Date(invitation.expires_at).toLocaleDateString()
              : "N/A"}
          </p>

          {error && (
            <div className="bg-red-50 border border-red-200 rounded-lg p-3 mb-6">
              <p className="text-sm text-red-600">{error}</p>
            </div>
          )}

          <div className="space-y-3">
            <button
              onClick={handleAccept}
              disabled={isAccepting}
              className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
            >
              <HiOutlineCheck size={20} />
              {isAccepting ? "Accepting..." : "Accept Invitation"}
            </button>

            <Link
              href="/"
              className="w-full inline-block text-gray-500 hover:text-gray-700 py-2 transition"
            >
              Decline
            </Link>
          </div>

          {!isAuthenticated && (
            <div className="mt-4 p-4 bg-gray-50 rounded-lg border border-gray-100 text-left">
              <p className="text-xs text-gray-500 leading-relaxed">
                <span className="font-semibold text-gray-700 block mb-1">
                  New to Senin Box?
                </span>
                If you don&apos;t have an account yet, check your invitation
                email for temporary login credentials. Please log in first, then
                return here to accept the invitation.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
