"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useRef, useEffect } from "react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAuth } from "@/context/AuthContext";
import {
  Upload,
  User,
  Lock,
  Save,
  CameraIcon,
  ChevronUp,
  ChevronDown,
  Users,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { LayoutGrid as MdApps } from "lucide-react";

function ProfileContent() {
  const { user, updateProfile, changePassword } = useAuth();
  const [profileData, setProfileData] = useState({
    first_name: user?.first_name || "",
    last_name: user?.last_name || "",
    profile_picture: user?.profile_picture || "",
  });
  const [signedUrlCache, setSignedUrlCache] = useState(new Map());
  const [profilePictureLoading, setProfilePictureLoading] = useState(false);
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [passwordData, setPasswordData] = useState({
    old_password: "",
    new_password: "",
    confirm_new_password: "",
  });
  const [uploading, setUploading] = useState(false);
  const [updating, setUpdating] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [openSection, setOpenSection] = useState(null);
  const fileInputRef = useRef(null);

  // Initialize profile data from AuthContext user data
  useEffect(() => {
    if (user) {
      setProfileData({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
        profile_picture: user.profile_picture || "",
      });
      setLoading(false);
    }
  }, [user]);

  // Optional: Load fresh profile data only if needed (e.g., if AuthContext data is incomplete)
  useEffect(() => {
    const loadFreshProfileData = async () => {
      // Only load fresh data if we have a user but the profile data seems incomplete
      if (user && !user.first_name && !user.last_name && !loading) {
        try {
          const { authService } = await import("@/lib/authService");
          const userData = await authService.getProfile();
          setProfileData({
            first_name: userData.first_name || "",
            last_name: userData.last_name || "",
            profile_picture: userData.profile_picture || "",
          });
        } catch (err) {
          console.error("Failed to load fresh profile data:", err);
        }
      }
    };

    loadFreshProfileData();
  }, [user, loading]);

  // Generate signed URL when profile picture changes (with caching)
  useEffect(() => {
    const generateSignedUrl = async () => {
      if (profileData.profile_picture) {
        // Check if we already have a cached signed URL for this profile picture
        if (signedUrlCache.has(profileData.profile_picture)) {
          setSignedProfilePictureUrl(
            signedUrlCache.get(profileData.profile_picture)
          );
          return;
        }

        setProfilePictureLoading(true);
        try {
          let fileKey = profileData.profile_picture;

          // If it's a full URL, extract the file key
          if (profileData.profile_picture.includes("contabostorage.com")) {
            const urlParts = profileData.profile_picture.split("/seninbox/");
            if (urlParts.length > 1) {
              fileKey = urlParts[1];
            }
          }

          const signedUrl = await getSignedUrlBatched(fileKey);

          // Cache the signed URL
          setSignedUrlCache((prev) =>
            new Map(prev).set(profileData.profile_picture, signedUrl)
          );
          setSignedProfilePictureUrl(signedUrl);
        } catch (error) {
          console.error("Failed to generate signed URL:", error);
          setSignedProfilePictureUrl(null);
        } finally {
          setProfilePictureLoading(false);
        }
      } else {
        setSignedProfilePictureUrl(null);
        setProfilePictureLoading(false);
      }
    };

    generateSignedUrl();
  }, [profileData.profile_picture, signedUrlCache]);

  const toggle = (section) => {
    setOpenSection(openSection === section ? null : section);
  };

  const handleProfileChange = (e) => {
    setProfileData({
      ...profileData,
      [e.target.name]: e.target.value,
    });
  };

  const handlePasswordChange = (e) => {
    setPasswordData({
      ...passwordData,
      [e.target.name]: e.target.value,
    });
  };

  const handleFileUpload = async (event) => {
    const file = event.target.files[0];
    if (!file) return;

    // Check file type
    if (!file.type.startsWith("image/")) {
      setError("Please select an image file");
      return;
    }

    // Check file size (5MB limit)
    if (file.size > 5 * 1024 * 1024) {
      setError("File size must be less than 5MB");
      return;
    }

    setUploading(true);
    setError("");

    try {
      const fileExt = file.name.split(".").pop();
      const fileName = `profile-pictures/${user.id}_${Date.now()}.${fileExt}`;

      const uploadForm = new FormData();
      uploadForm.append("file", file);
      uploadForm.append("fileName", fileName);
      const uploadRes = await fetch("/api/upload-file", { method: "POST", body: uploadForm });
      const uploadResult = await uploadRes.json();

      if (!uploadResult.success) {
        throw new Error(uploadResult.error);
      }

      setProfileData({
        ...profileData,
        profile_picture: uploadResult.publicUrl,
      });

      // Automatically save the profile picture to the backend
      try {
        console.log("Saving profile picture URL:", uploadResult.publicUrl);
        const updateResult = await updateProfile({
          ...profileData,
          profile_picture: uploadResult.publicUrl,
        });

        console.log("Update result:", updateResult);
        if (updateResult.success) {
          setMessage("Profile picture uploaded and saved successfully");
        } else {
          setMessage(
            'Profile picture uploaded but failed to save. Please click "Update Profile" to save it.'
          );
          console.error("Failed to save profile picture:", updateResult);
        }
      } catch (updateErr) {
        console.error("Error saving profile picture:", updateErr);
        setMessage(
          'Profile picture uploaded but failed to save. Please click "Update Profile" to save it.'
        );
      }
    } catch (err) {
      setError("Failed to upload image: " + err.message);
    } finally {
      setUploading(false);
    }
  };

  const handleProfileUpdate = async (e) => {
    e.preventDefault();
    setUpdating(true);
    setError("");
    setMessage("");

    try {
      const result = await updateProfile(profileData);
      if (result.success) {
        setMessage("Profile updated successfully");
      } else {
        setError(result.message || "Failed to update profile");
      }
    } catch (err) {
      setError("Failed to update profile");
    } finally {
      setUpdating(false);
    }
  };

  const handlePasswordChangeSubmit = async (e) => {
    e.preventDefault();
    setChangingPassword(true);
    setError("");
    setMessage("");

    if (passwordData.new_password !== passwordData.confirm_new_password) {
      setError("New passwords do not match");
      setChangingPassword(false);
      return;
    }

    try {
      const result = await changePassword({
        old_password: passwordData.old_password,
        new_password: passwordData.new_password,
        confirm_new_password: passwordData.confirm_new_password,
      });
      if (result.success) {
        setMessage("Password changed successfully");
        setPasswordData({
          old_password: "",
          new_password: "",
          confirm_new_password: "",
        });
      } else {
        setError(result.message || "Failed to change password");
      }
    } catch (err) {
      setError("Failed to change password");
    } finally {
      setChangingPassword(false);
    }
  };

  return (
    <div className="p-6 max-w-4xl mx-auto">
      <h1 className="text-3xl font-bold mb-8">Manage Your Account</h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Profile Information */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <User size={20} />
            Profile Information
          </h2>
          <div className="space-y-4">
            {/* Profile Picture */}
            <div className="flex flex-col items-center space-y-4">
              <div className="w-24 h-24 rounded-full overflow-hidden border-2 border-gray-300 flex items-center justify-center bg-gray-50">
                {profilePictureLoading ? (
                  <div className="w-6 h-6 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
                ) : signedProfilePictureUrl ? (
                  <img
                    src={signedProfilePictureUrl}
                    alt="Profile"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.error("Image failed to load:", e.target.src);
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  <img
                    src="https://www.svgrepo.com/show/384670/account-avatar-profile-user.svg"
                    alt="Default Profile"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
              <Button
                onClick={() => fileInputRef.current?.click()}
                disabled={uploading}
                variant="outline"
                className="flex items-center gap-2"
              >
                <Upload size={16} />
                {uploading ? "Uploading..." : "Upload Picture"}
              </Button>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={handleFileUpload}
                className="hidden"
              />
            </div>

            {/* Name Fields */}
            <form onSubmit={handleProfileUpdate} className="space-y-4">
              <div>
                <label
                  htmlFor="first_name"
                  className="block text-sm font-medium text-gray-700"
                >
                  First Name
                </label>
                <Input
                  id="first_name"
                  name="first_name"
                  value={profileData.first_name}
                  onChange={handleProfileChange}
                  placeholder="Enter your first name"
                />
              </div>
              <div>
                <label
                  htmlFor="last_name"
                  className="block text-sm font-medium text-gray-700"
                >
                  Last Name
                </label>
                <Input
                  id="last_name"
                  name="last_name"
                  value={profileData.last_name}
                  onChange={handleProfileChange}
                  placeholder="Enter your last name"
                />
              </div>
              <Button
                type="submit"
                disabled={updating}
                className="w-full flex items-center gap-2"
              >
                <Save size={16} />
                {updating ? "Updating..." : "Update Profile"}
              </Button>
            </form>
          </div>
        </div>

        {/* Change Password */}
        <div className="bg-white rounded-lg shadow-md p-6">
          <h2 className="text-xl font-semibold mb-4 flex items-center gap-2">
            <Lock size={20} />
            Change Password
          </h2>
          <form onSubmit={handlePasswordChangeSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="old_password"
                className="block text-sm font-medium text-gray-700"
              >
                Current Password
              </label>
              <Input
                id="old_password"
                name="old_password"
                type="password"
                value={passwordData.old_password}
                onChange={handlePasswordChange}
                placeholder="Enter your current password"
              />
            </div>
            <div>
              <label
                htmlFor="new_password"
                className="block text-sm font-medium text-gray-700"
              >
                New Password
              </label>
              <Input
                id="new_password"
                name="new_password"
                type="password"
                value={passwordData.new_password}
                onChange={handlePasswordChange}
                placeholder="Enter your new password"
              />
            </div>
            <div>
              <label
                htmlFor="confirm_new_password"
                className="block text-sm font-medium text-gray-700"
              >
                Confirm New Password
              </label>
              <Input
                id="confirm_new_password"
                name="confirm_new_password"
                type="password"
                value={passwordData.confirm_new_password}
                onChange={handlePasswordChange}
                placeholder="Confirm your new password"
              />
            </div>
            <Button
              type="submit"
              disabled={changingPassword}
              className="w-full flex items-center gap-2"
            >
              <Lock size={16} />
              {changingPassword ? "Changing..." : "Change Password"}
            </Button>
          </form>
        </div>
      </div>

      {/* Messages */}
      {message && (
        <div className="mt-6 p-4 bg-green-100 border border-green-400 text-green-700 rounded">
          {message}
        </div>
      )}
      {error && (
        <div className="mt-6 p-4 bg-red-100 border border-red-400 text-red-700 rounded">
          {error}
        </div>
      )}
    </div>
  );
}

export default function Profile() {
  return (
    <ProtectedRoute>
      <ProfileContent />
    </ProtectedRoute>
  );
}


