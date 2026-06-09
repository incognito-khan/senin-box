"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useMemo } from "react";
import { useParams, useRouter } from "next/navigation";
/* eslint-disable react-hooks/exhaustive-deps */
import {
  Lock,
  Globe,
  User,
  Calendar,
  Loader2,
  AlertCircle,
  LogIn,
  ExternalLink,
  Folder,
  MessageCircle,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield } from "lucide-react";
import Link from "next/link";

export default function SharedFolderPage() {
  const params = useParams();
  const router = useRouter();
  const { filename, key } = params;

  const [file, setFile] = useState(null);
  const [shareType, setShareType] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState(null);
  const [requiresAuth, setRequiresAuth] = useState(false);
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [profilePictureLoading, setProfilePictureLoading] = useState(false);
  const [signedUrlCache, setSignedUrlCache] = useState(new Map());

  const [password, setPassword] = useState("");
  const [requiresPassword, setRequiresPassword] = useState(false);
  const [passwordHint, setPasswordHint] = useState("");
  const [verifyLoading, setVerifyLoading] = useState(false);

  useEffect(() => {
    if (key) {
      loadSharedFile();
    }
  }, [key]);

  useEffect(() => {
    const generateSignedUrl = async () => {
      if (file?.shared_by?.profile_picture) {
        // Check if we already have a cached signed URL for this profile picture
        if (signedUrlCache.has(file?.shared_by?.profile_picture)) {
          setSignedProfilePictureUrl(
            signedUrlCache.get(file?.shared_by?.profile_picture),
          );
          return;
        }

        setProfilePictureLoading(true);
        try {
          let fileKey = file?.shared_by?.profile_picture;

          // If it's a full URL, extract the file key
          if (file?.shared_by?.profile_picture.includes("contabostorage.com")) {
            const urlParts =
              file?.shared_by?.profile_picture.split("/seninbox/");
            if (urlParts.length > 1) {
              fileKey = urlParts[1];
            }
          }

          const signedUrl = await getSignedUrlBatched(fileKey);

          // Cache the signed URL
          setSignedUrlCache((prev) =>
            new Map(prev).set(file?.shared_by?.profile_picture, signedUrl),
          );
          setSignedProfilePictureUrl(signedUrl);
        } catch (error) {
          console.error("Failed to generate signed URL for header:", error);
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
  }, [file?.shared_by?.profile_picture, signedUrlCache]);

  const loadSharedFile = async (providedPassword = null) => {
    try {
      if (providedPassword) setVerifyLoading(true);
      else setIsLoading(true);

      setError(null);

      // Get auth token if exists
      const token =
        typeof window !== "undefined"
          ? localStorage.getItem("authToken")
          : null;

      const headers = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers["Authorization"] = `Token ${token}`;
      }

      const pwd = providedPassword || password;
      if (pwd) {
        headers["X-Share-Password"] = pwd;
      }

      const response = await fetch(
        `${
          process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"
        }/folders/${key}/`,
        { headers },
      );

      const data = await response.json();
      console.log(data, "data");

      if (data.success) {
        setFile(data.folder);
        setShareType(data.share_type);
        setRequiresPassword(false);
      } else {
        if (data.requires_auth) {
          setRequiresAuth(true);
        } else if (data.requires_password) {
          setRequiresPassword(true);
          setPasswordHint(data.password_hint);
          if (providedPassword) {
            setError("Incorrect password. Please try again.");
          }
        } else {
          setError(data.message);
        }
      }
    } catch (err) {
      setError("Failed to load shared file");
      console.error(err);
    } finally {
      setIsLoading(false);
      setVerifyLoading(false);
    }
  };

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center">
        <Loader2 className="w-12 h-12 animate-spin text-blue-500" />
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="min-h-screen bg-gray-50 dark:bg-gray-900 flex items-center justify-center p-4">
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-yellow-100 dark:bg-yellow-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <Lock size={32} className="text-yellow-600 dark:text-yellow-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Private File</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
            This file is private. Please log in to access it.
          </p>
          <Link href="/auth/login">
            <Button className="w-full">
              <LogIn size={18} className="mr-2" />
              Log in to continue
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (error && !requiresPassword) {
    return (
      <div className="min-h-screen bg-secondary/10 flex items-center justify-center p-4">
        <div className="bg-border/50 rounded-2xl shadow-xl p-8 max-w-md w-full text-center">
          <div className="w-16 h-16 bg-red-100 dark:bg-red-900 rounded-full flex items-center justify-center mx-auto mb-4">
            <AlertCircle size={32} className="text-red-600 dark:text-red-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2 text-foreground">
            Access Denied
          </h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">{error}</p>
          <Link href="/">
            <Button className="w-full bg-button hover:bg-button/70">
              Go to Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="min-h-screen bg-secondary/10 flex items-center justify-center p-4 text-foreground">
        <div className="bg-card rounded-2xl shadow-xl p-8 max-w-md w-full text-center border border-border">
          <div className="w-16 h-16 bg-blue-100 dark:bg-blue-900/30 rounded-full flex items-center justify-center mx-auto mb-6">
            <Shield size={32} className="text-blue-600 dark:text-blue-400" />
          </div>
          <h1 className="text-2xl font-bold mb-2">Password Protected</h1>
          <p className="text-gray-500 dark:text-gray-400 mb-6">
             This shared folder is protected with a password.
          </p>

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              loadSharedFile(password);
            }} 
            className="space-y-4"
          >
            <div className="text-left">
              <label className="text-sm font-medium mb-1.5 block">Password</label>
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-secondary-background border-border"
                autoFocus
                required
              />
              {passwordHint && (
                <p className="mt-2 text-xs text-gray-500 italic">
                  Hint: {passwordHint}
                </p>
              )}
              {error && (
                <p className="mt-2 text-xs text-red-500">
                  {error}
                </p>
              )}
            </div>
            
            <Button 
              type="submit" 
              className="w-full bg-button" 
              disabled={verifyLoading}
            >
              {verifyLoading ? (
                <Loader2 size={18} className="mr-2 animate-spin" />
              ) : (
                <Lock size={18} className="mr-2" />
              )}
              Unlock Folder
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-secondary/10 text-foreground py-12 px-4">
      <div className="max-w-2xl mx-auto">
        {/* Header */}
        <div className="text-center mb-8">
          <div className="inline-flex items-center gap-2 bg-white dark:bg-gray-800 px-4 py-2 rounded-full shadow-sm mb-4">
            {shareType === "public" ? (
              <>
                <Globe size={16} className="text-green-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Public link
                </span>
              </>
            ) : (
              <>
                <Lock size={16} className="text-yellow-500" />
                <span className="text-sm text-gray-600 dark:text-gray-400">
                  Private link
                </span>
              </>
            )}
          </div>
        </div>

        {/* File Card */}
        <div className="bg-card rounded-2xl shadow-xl overflow-hidden">
          {/* File Preview Area */}
          <div className="bg-border p-12 flex items-center justify-center">
            <Folder size={64} className="text-blue-500" />
          </div>

          {/* File Info */}
          <div className="p-6">
            <h1 className="text-2xl font-bold mb-4 break-all">{file?.name}</h1>

            <div className="space-y-3">
              {file?.shared_by && (
                <div className="flex items-center gap-3">
                  {/* <User size={18} /> */}
                  <div className="w-[20px] h-[20px] rounded-full overflow-hidden">
                    {profilePictureLoading ? (
                      <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
                    ) : signedProfilePictureUrl ? (
                      <img
                        src={signedProfilePictureUrl}
                        alt="Profile"
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          console.error(
                            "Header profile image failed to load:",
                            e.target.src,
                          );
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
                  <span>
                    Shared by {file.shared_by.first_name}{" "}
                    {file.shared_by.last_name}
                  </span>
                </div>
              )}
              {file?.comment && (
                <div className="flex items-start gap-3">
                  <MessageCircle size={18} className="shrink-0 mt-1" />
                  <span>Comment: {file.comment}</span>
                </div>
              )}
              <div className="flex items-center gap-3">
                <Calendar size={18} />
                <span>Uploaded on {formatDate(file?.created_at)}</span>
              </div>
            </div>

            {/* Download Button */}
            <Button
              onClick={() => router.push(`/dashboard/folder/${file.id}`)}
              className="w-full mt-6 py-6 text-lg bg-button hover:bg-button/70"
              size="lg"
            >
              <ExternalLink size={20} className="mr-2" />
              Open
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-8 text-gray-500 dark:text-gray-400 text-sm">
          <p>Powered by Senin Box</p>
        </div>
      </div>
    </div>
  );
}
