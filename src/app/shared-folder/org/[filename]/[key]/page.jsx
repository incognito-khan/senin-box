"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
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
  Building2,
  ShieldCheck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Shield } from "lucide-react";
import Link from "next/link";

export default function SharedOrgFolderPage() {
  const params = useParams();
  const router = useRouter();
  const { filename, key } = params;

  const [folder, setFolder] = useState(null);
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
      loadSharedFolder();
    }
  }, [key]);

  const loadSharedFolder = async (providedPassword = null) => {
    try {
      if (providedPassword) setVerifyLoading(true);
      else setIsLoading(true);

      setError(null);

      const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Token ${token}`;

      const pwd = providedPassword || password;
      if (pwd) {
        headers["X-Share-Password"] = pwd;
      }

      const response = await fetch(
        `${process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api"}/folders/${key}/`,
        { headers },
      );

      const data = await response.json();
      if (data.success) {
        setFolder(data.folder);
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
      setError("Failed to load shared folder");
    } finally {
      setIsLoading(false);
      setVerifyLoading(false);
    }
  };

  useEffect(() => {
    const generateSignedUrl = async () => {
      if (folder?.shared_by?.profile_picture) {
        if (signedUrlCache.has(folder?.shared_by?.profile_picture)) {
          setSignedProfilePictureUrl(signedUrlCache.get(folder?.shared_by?.profile_picture));
          return;
        }

        setProfilePictureLoading(true);
        try {
          let fileKey = folder?.shared_by?.profile_picture;
          if (folder?.shared_by?.profile_picture.includes("contabostorage.com")) {
            const urlParts = folder?.shared_by?.profile_picture.split("/seninbox/");
            if (urlParts.length > 1) fileKey = urlParts[1];
          }
          const signedUrl = await getSignedUrlBatched(fileKey);
          setSignedUrlCache((prev) => new Map(prev).set(folder?.shared_by?.profile_picture, signedUrl));
          setSignedProfilePictureUrl(signedUrl);
        } catch (error) {
          setSignedProfilePictureUrl(null);
        } finally {
          setProfilePictureLoading(false);
        }
      }
    };
    generateSignedUrl();
  }, [folder?.shared_by?.profile_picture, signedUrlCache]);

  const formatDate = (dateString) => {
    return new Date(dateString).toLocaleDateString("en-US", {
      year: "numeric",
      month: "long",
      day: "numeric",
    });
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center">
        <div className="relative">
          <div className="w-20 h-20 border-2 border-primary/20 border-t-primary rounded-full animate-spin"></div>
          <Loader2 className="w-10 h-10 animate-spin text-primary absolute inset-0 m-auto" />
        </div>
      </div>
    );
  }

  if (requiresAuth) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 bg-yellow-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-yellow-500/20">
            <Lock size={40} className="text-yellow-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Organization Access</h1>
          <p className="text-slate-400 mb-8 text-lg">
            This folder is restricted to organization members. Please sign in to verify your access.
          </p>
          <Link href="/auth/login">
            <Button className="w-full bg-primary hover:bg-primary/80 text-white py-6 text-lg rounded-2xl transition-all hover:scale-[1.02]">
              <LogIn size={20} className="mr-2" />
              Sign In to Organization
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (error && !requiresPassword) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-3xl p-8 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 bg-red-500/10 rounded-2xl flex items-center justify-center mx-auto mb-6 border border-red-500/20">
            <AlertCircle size={40} className="text-red-500" />
          </div>
          <h1 className="text-3xl font-bold text-white mb-3">Access Refused</h1>
          <p className="text-slate-400 mb-8 text-lg">{error}</p>
          <Link href="/">
            <Button className="w-full bg-slate-800 hover:bg-slate-700 text-white py-6 text-lg rounded-2xl">
              Return Home
            </Button>
          </Link>
        </div>
      </div>
    );
  }

  if (requiresPassword) {
    return (
      <div className="min-h-screen bg-[#0f172a] flex items-center justify-center p-4 text-white">
        <div className="bg-white/5 backdrop-blur-xl border border-white/10 rounded-[2.5rem] p-10 max-w-md w-full text-center shadow-2xl">
          <div className="w-20 h-20 bg-blue-500/10 rounded-2xl flex items-center justify-center mx-auto mb-8 border border-blue-500/20">
            <Shield size={40} className="text-blue-500" />
          </div>
          <h1 className="text-3xl font-bold mb-3">Password Required</h1>
          <p className="text-slate-400 mb-8 text-lg">
             This organization folder is password protected.
          </p>

          <form 
            onSubmit={(e) => {
              e.preventDefault();
              loadSharedFolder(password);
            }} 
            className="space-y-6"
          >
            <div className="text-left">
              <label className="text-sm font-bold text-slate-500 uppercase tracking-widest mb-2 block">Password</label>
              <Input
                type="password"
                placeholder="Enter password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full bg-white/5 border-white/10 py-6 text-lg rounded-2xl focus:ring-primary"
                autoFocus
                required
              />
              {passwordHint && (
                <p className="mt-3 text-sm text-slate-500 italic">
                  Hint: {passwordHint}
                </p>
              )}
              {error && (
                <p className="mt-3 text-sm text-red-500 font-medium">
                  {error}
                </p>
              )}
            </div>
            
            <Button 
              type="submit" 
              className="w-full bg-primary hover:bg-primary/80 py-8 text-xl font-bold rounded-2xl transition-all hover:scale-[1.02]" 
              disabled={verifyLoading}
            >
              {verifyLoading ? (
                <Loader2 size={24} className="mr-2 animate-spin" />
              ) : (
                <Lock size={24} className="mr-2" />
              )}
              Access Folder
            </Button>
          </form>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0f172a] text-white selection:bg-primary/30 py-16 px-4 relative overflow-hidden">
      {/* Background Orbs */}
      <div className="absolute top-[-10%] right-[-10%] w-[500px] h-[500px] bg-primary/20 rounded-full blur-[120px] pointer-events-none" />
      <div className="absolute bottom-[-10%] left-[-10%] w-[500px] h-[500px] bg-blue-600/10 rounded-full blur-[120px] pointer-events-none" />

      <div className="max-w-3xl mx-auto relative z-10">
        {/* Organization Header */}
        <div className="flex flex-col items-center mb-12">
          <div className="inline-flex items-center gap-2 bg-white/5 backdrop-blur-md border border-white/10 px-6 py-2 rounded-full mb-6">
            <Building2 size={18} className="text-primary" />
            <span className="text-sm font-medium text-slate-300 uppercase tracking-widest">
              Commercial Directory
            </span>
          </div>
          <h1 className="text-4xl md:text-5xl font-black text-center bg-clip-text text-transparent bg-gradient-to-r from-white to-slate-400 break-all mb-2">
            {folder?.name}
          </h1>
          <div className="h-1 w-20 bg-gradient-to-r from-primary to-blue-600 rounded-full" />
        </div>

        {/* Content Card */}
        <div className="bg-white/5 backdrop-blur-2xl border border-white/10 rounded-[2.5rem] shadow-2xl overflow-hidden group">
          {/* Visual Preview */}
          <div className="aspect-video w-full bg-slate-900/50 flex items-center justify-center relative overflow-hidden pt-8">
            <div className="flex flex-col items-center gap-6">
              <div className="relative">
                <div className="w-32 h-32 bg-primary/10 rounded-3xl flex items-center justify-center border border-primary/20 group-hover:scale-110 transition-transform duration-500 shadow-2xl shadow-primary/20 rotate-3 group-hover:rotate-0">
                   <Folder size={64} className="text-primary fill-primary/10" />
                </div>
                <div className="absolute -bottom-2 -right-2 bg-green-500 rounded-full p-2 border-4 border-slate-950">
                  <ShieldCheck size={16} className="text-white" />
                </div>
              </div>
              <div className="flex flex-col items-center gap-1">
                <span className="text-slate-200 text-lg font-bold">Shared Directory</span>
                <span className="text-slate-500 text-xs font-bold uppercase tracking-widest">Enterprise Access Enabled</span>
              </div>
            </div>
            
            {/* Absolute Badges */}
            <div className="absolute top-6 right-6">
               <div className="bg-black/40 backdrop-blur-md border border-white/10 px-4 py-2 rounded-xl flex items-center gap-2">
                 {shareType === "public" ? <Globe size={14} className="text-green-400" /> : <Lock size={14} className="text-yellow-400" />}
                 <span className="text-xs font-bold uppercase tracking-widest">{shareType} folder</span>
               </div>
            </div>
          </div>

          {/* Details */}
          <div className="p-8 md:p-12">
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 mb-10">
              <div className="space-y-6">
                {folder?.shared_by && (
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl border border-white/10 overflow-hidden bg-slate-800">
                      {signedProfilePictureUrl ? (
                        <img src={signedProfilePictureUrl} className="w-full h-full object-cover" />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center bg-primary/20">
                          <User size={20} className="text-primary" />
                        </div>
                      )}
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Owner</p>
                      <p className="text-lg font-semibold text-white">{folder.shared_by.first_name} {folder.shared_by.last_name}</p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl border border-white/10 flex items-center justify-center bg-slate-800">
                    <Calendar size={20} className="text-purple-400" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Creation Date</p>
                    <p className="text-lg font-semibold text-white">{formatDate(folder?.created_at)}</p>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                 {folder?.comment && (
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 rounded-2xl border border-white/10 flex items-center justify-center bg-slate-800">
                      <MessageCircle size={20} className="text-pink-400" />
                    </div>
                    <div>
                      <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Instructions</p>
                      <p className="text-slate-300 line-clamp-3">{folder.comment}</p>
                    </div>
                  </div>
                )}
                
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-2xl border border-white/10 flex items-center justify-center bg-slate-800">
                    <Building2 size={20} className="text-blue-400" />
                  </div>
                  <div>
                    <p className="text-xs text-slate-500 uppercase font-bold tracking-wider">Compliance</p>
                    <p className="text-lg font-semibold text-white">Org Regulated</p>
                  </div>
                </div>
              </div>
            </div>

            {/* Actions */}
            <Button
              onClick={() => router.push(`/dashboard/folder/${folder.id}`)}
              className="w-full bg-gradient-to-r from-primary to-blue-600 hover:opacity-90 text-white py-8 text-xl font-bold rounded-2xl shadow-lg shadow-primary/20 transition-all hover:scale-[1.01] active:scale-[0.99] group"
            >
              <ExternalLink size={24} className="mr-3 group-hover:rotate-12 transition-transform" />
              Open Secure Directory
            </Button>
          </div>
        </div>

        {/* Footer */}
        <div className="text-center mt-12 space-y-4">
          <p className="text-slate-500 font-medium">
            This repository is managed by your organization's cloud infrastructure.
          </p>
          <div className="flex items-center justify-center gap-2 opacity-50">
            <Building2 size={16} />
            <span className="text-xs uppercase tracking-[0.2em] font-bold">Softex Cloud Bucket Enterprise</span>
          </div>
        </div>
      </div>
    </div>
  );
}
