"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useRef } from "react";
import {
  User,
  Shield,
  Mail,
  Calendar,
  Camera,
  Save,
  Lock,
  Loader2,
  CheckCircle2,
  AlertCircle,
  Clock,
  Activity,
  ChevronRight,
  UserCheck,
  Building2,
  Database
} from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { 
  updateProfile as updateProfileAction, 
  changePassword as changePasswordAction 
} from "@/store/slices/authSlice";
import { showToast } from "@/store/slices/toastSlice";
import SuperAdminLayout from "@/components/layout/super_admin/layout";
import Image from "next/image";

const StatItem = ({ icon: Icon, label, value, color }) => (
  <div className="flex items-center gap-4 p-4 bg-secondary/20 rounded-2xl border border-border/50 group hover:border-button/30 transition-all">
    <div className={`w-10 h-10 rounded-xl bg-linear-to-br ${color} flex items-center justify-center text-white shadow-lg shadow-button/10 group-hover:scale-110 transition-transform`}>
      <Icon size={20} />
    </div>
    <div>
      <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">{label}</p>
      <p className="text-sm font-bold text-foreground">{value}</p>
    </div>
  </div>
);

const SectionHeading = ({ children, icon: Icon }) => (
  <div className="flex items-center gap-3 mb-8">
    <div className="w-10 h-10 bg-button/10 rounded-xl flex items-center justify-center text-button">
      <Icon size={20} />
    </div>
    <h3 className="text-xl font-bold tracking-tight text-foreground">{children}</h3>
  </div>
);

export default function SuperAdminProfile() {
  const dispatch = useAppDispatch();
  const { user, isLoading: authLoading } = useAppSelector((state) => state.auth);
  const [activeTab, setActiveTab] = useState("overview"); // overview, security
  const [loading, setLoading] = useState(false);
  const [uploading, setUploading] = useState(false);
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [profilePictureLoading, setProfilePictureLoading] = useState(false);
  const fileInputRef = useRef(null);

  // Form States
  const [formData, setFormData] = useState({
    first_name: "",
    last_name: "",
  });

  const [passwordData, setPasswordData] = useState({
    old_password: "",
    new_password: "",
    confirm_new_password: "",
  });

  useEffect(() => {
    if (user) {
      setFormData({
        first_name: user.first_name || "",
        last_name: user.last_name || "",
      });
      generateSignedUrl(user.profile_picture);
    }
  }, [user]);

  const generateSignedUrl = async (picturePath) => {
    if (!picturePath) {
      setSignedProfilePictureUrl(null);
      return;
    }
    setProfilePictureLoading(true);
    try {
      let fileKey = picturePath;
      if (picturePath.includes("contabostorage.com")) {
        const urlParts = picturePath.split("/seninbox/");
        if (urlParts.length > 1) fileKey = urlParts[1];
      }
      const signedUrl = await getSignedUrlBatched(fileKey);
      setSignedProfilePictureUrl(signedUrl);
    } catch (error) {
      console.error("Failed to sign profile picture:", error);
    } finally {
      setProfilePictureLoading(false);
    }
  };

  const handleInfoUpdate = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      const resultAction = await dispatch(updateProfileAction(formData));
      if (updateProfileAction.fulfilled.match(resultAction)) {
        dispatch(showToast({ message: "Profile updated successfully!", type: "success" }));
      } else {
        dispatch(showToast({ message: resultAction.payload?.message || "Update failed", type: "error" }));
      }
    } catch (err) {
      dispatch(showToast({ message: "An unexpected error occurred", type: "error" }));
    } finally {
      setLoading(false);
    }
  };

  const handlePasswordUpdate = async (e) => {
    e.preventDefault();
    if (passwordData.new_password !== passwordData.confirm_new_password) {
      dispatch(showToast({ message: "New passwords do not match", type: "error" }));
      return;
    }
    setLoading(true);
    try {
      const resultAction = await dispatch(changePasswordAction(passwordData));
      if (changePasswordAction.fulfilled.match(resultAction)) {
        dispatch(showToast({ message: "Password changed successfully!", type: "success" }));
        setPasswordData({ old_password: "", new_password: "", confirm_new_password: "" });
      } else {
        dispatch(showToast({ message: resultAction.payload?.message || "Password change failed", type: "error" }));
      }
    } finally {
      setLoading(false);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    
    setUploading(true);
    try {
      const fileName = `profile-pictures/sa-${user.id}-${Date.now()}.${file.name.split('.').pop()}`;
      const uploadForm = new FormData();
      uploadForm.append("file", file);
      uploadForm.append("fileName", fileName);
      const uploadRes = await fetch("/api/upload-file", { method: "POST", body: uploadForm });
      const uploadResult = await uploadRes.json();
      
      if (uploadResult.success) {
        const resultAction = await dispatch(updateProfileAction({ profile_picture: uploadResult.publicUrl }));
        if (updateProfileAction.fulfilled.match(resultAction)) {
          dispatch(showToast({ message: "Profile picture updated!", type: "success" }));
          generateSignedUrl(uploadResult.publicUrl);
        }
      }
    } catch (err) {
      dispatch(showToast({ message: "Upload failed", type: "error" }));
    } finally {
      setUploading(false);
    }
  };

  if (authLoading && !user) {
    return (
      <SuperAdminLayout>
        <div className="min-h-screen flex items-center justify-center">
          <Loader2 className="w-12 h-12 text-button animate-spin" />
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <main className="max-w-[1440px] mx-auto px-6 pt-32 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        {/* Header Section */}
        <section className="mb-12">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-button/10 border border-button/20 text-button text-xs font-medium mb-4">
                <Shield size={14} className="animate-pulse" />
                Administrative Account
              </div>
              <h2 className="text-4xl font-bold text-foreground tracking-tight">
                Profile Settings
              </h2>
              <p className="text-secondary-foreground/70 mt-2 text-lg">
                Manage your administrator identity and security parameters.
              </p>
            </div>
          </div>
        </section>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12">
          {/* Left Sidebar - Profile Summary */}
          <aside className="lg:col-span-4 space-y-8 animate-in fade-in slide-in-from-left-4 duration-700">
            <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-10 relative overflow-hidden group">
              <div className="absolute top-0 right-0 w-32 h-32 bg-button/5 blur-[60px]" />
              
              <div className="flex flex-col items-center text-center">
                <div className="relative group/avatar">
                  <div className="absolute inset-0 bg-button blur-3xl opacity-10 scale-150" />
                  <div className="w-32 h-32 rounded-[2.5rem] bg-secondary border-2 border-border/50 overflow-hidden relative z-10 p-1 group-hover/avatar:border-button/50 transition-colors">
                    {profilePictureLoading ? (
                      <div className="w-full h-full flex items-center justify-center bg-secondary/50">
                        <Loader2 className="w-8 h-8 text-button animate-spin" />
                      </div>
                    ) : signedProfilePictureUrl ? (
                      <Image 
                        src={signedProfilePictureUrl} 
                        alt="Profile" 
                        fill 
                        className="object-cover rounded-[2.2rem]" 
                      />
                    ) : (
                      <div className="w-full h-full bg-linear-to-br from-button to-primary/80 flex items-center justify-center text-3xl font-black text-white">
                        {user?.first_name?.charAt(0) || "S"}
                      </div>
                    )}
                    
                    {/* Upload Overlay */}
                    <button 
                      onClick={() => fileInputRef.current?.click()}
                      disabled={uploading}
                      className="absolute inset-0 bg-black/40 flex items-center justify-center opacity-0 group-hover/avatar:opacity-100 transition-all cursor-pointer backdrop-blur-[2px]"
                    >
                      {uploading ? (
                        <Loader2 className="w-8 h-8 text-white animate-spin" />
                      ) : (
                        <Camera className="w-8 h-8 text-white" />
                      )}
                    </button>
                    <input 
                      type="file" 
                      ref={fileInputRef} 
                      onChange={handleFileUpload} 
                      className="hidden" 
                      accept="image/*" 
                    />
                  </div>
                </div>

                <div className="mt-8">
                  <h3 className="text-2xl font-black text-foreground tracking-tight">
                    {user?.first_name} {user?.last_name}
                  </h3>
                  <div className="flex items-center justify-center gap-2 mt-2">
                    <span className="px-3 py-1 bg-button/10 text-button text-[10px] font-bold uppercase tracking-widest rounded-full border border-button/20">
                      System Administrator
                    </span>
                    <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse shadow-lg shadow-emerald-500/20" />
                  </div>
                </div>
              </div>

              <div className="mt-12 space-y-4 pt-12 border-t border-border/50">
                <button 
                  onClick={() => setActiveTab("overview")}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${activeTab === 'overview' ? 'bg-button text-white shadow-lg shadow-button/20' : 'hover:bg-secondary/50 text-secondary-foreground'}`}
                >
                  <div className="flex items-center gap-3">
                    <User size={18} />
                    <span className="text-sm font-bold">General Info</span>
                  </div>
                  <ChevronRight size={16} className={`transition-transform ${activeTab === 'overview' ? 'rotate-90' : ''}`} />
                </button>
                <button 
                  onClick={() => setActiveTab("security")}
                  className={`w-full flex items-center justify-between p-4 rounded-2xl transition-all group ${activeTab === 'security' ? 'bg-button text-white shadow-lg shadow-button/20' : 'hover:bg-secondary/50 text-secondary-foreground'}`}
                >
                  <div className="flex items-center gap-3">
                    <Lock size={18} />
                    <span className="text-sm font-bold">Security & Access</span>
                  </div>
                  <ChevronRight size={16} className={`transition-transform ${activeTab === 'security' ? 'rotate-90' : ''}`} />
                </button>
              </div>
            </div>

            {/* Quick Stats Module */}
            <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-10">
              <h4 className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-[0.2em] mb-8">System Metadata</h4>
              <div className="space-y-4">
                <StatItem icon={Clock} label="Account Age" value="Direct Entry" color="from-blue-500 to-indigo-600" />
                <StatItem icon={Activity} label="Trust Level" value="Level 10 (Root)" color="from-emerald-500 to-teal-600" />
                <StatItem icon={UserCheck} label="Verification" value="System Verified" color="from-amber-500 to-orange-600" />
              </div>
            </div>
          </aside>

          {/* Right Content Area */}
          <div className="lg:col-span-8 animate-in fade-in slide-in-from-right-4 duration-700">
            {activeTab === "overview" ? (
              <div className="space-y-8">
                <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-10 overflow-hidden relative">
                  <SectionHeading icon={User}>Personal Information</SectionHeading>
                  
                  <form onSubmit={handleInfoUpdate} className="space-y-8">
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                      <div className="space-y-3">
                        <label className="text-[10px] font-bold text-secondary-foreground/50 uppercase tracking-[0.2em] ml-1">First Name</label>
                        <div className="relative">
                          <input 
                            type="text"
                            value={formData.first_name}
                            onChange={(e) => setFormData({...formData, first_name: e.target.value})}
                            placeholder="Enter first name"
                            className="w-full bg-secondary/30 border border-border/50 rounded-2xl py-4 px-6 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
                          />
                        </div>
                      </div>
                      <div className="space-y-3">
                        <label className="text-[10px] font-bold text-secondary-foreground/50 uppercase tracking-[0.2em] ml-1">Last Name</label>
                        <div className="relative">
                          <input 
                            type="text"
                            value={formData.last_name}
                            onChange={(e) => setFormData({...formData, last_name: e.target.value})}
                            placeholder="Enter last name"
                            className="w-full bg-secondary/30 border border-border/50 rounded-2xl py-4 px-6 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="space-y-3">
                      <label className="text-[10px] font-bold text-secondary-foreground/50 uppercase tracking-[0.2em] ml-1">Email Address</label>
                      <div className="relative group">
                        <div className="absolute left-6 top-1/2 -translate-y-1/2 text-secondary-foreground/30">
                          <Mail size={18} />
                        </div>
                        <input 
                          type="email"
                          value={user?.email || ""}
                          disabled
                          className="w-full bg-secondary/10 border border-border/30 rounded-2xl py-4 pl-14 pr-6 text-sm font-semibold text-secondary-foreground/50 cursor-not-allowed italic"
                        />
                        <div className="absolute right-6 top-1/2 -translate-y-1/2 opacity-0 group-hover:opacity-100 transition-opacity">
                          <span className="text-[10px] bg-secondary/50 text-secondary-foreground px-2 py-1 rounded-md border border-border ml-2 whitespace-nowrap">ID: {user?.id}</span>
                        </div>
                      </div>
                      <p className="text-[10px] text-secondary-foreground/40 ml-1 font-medium italic">Administrative emails are system-locked for security audit integrity.</p>
                    </div>

                    <div className="pt-6 border-t border-border/30 flex justify-end">
                      <button 
                        type="submit"
                        disabled={loading}
                        className="flex items-center gap-3 px-10 py-4 bg-button hover:opacity-90 rounded-2xl text-sm font-black text-white transition-all shadow-xl shadow-button/20 active:scale-95 disabled:opacity-50"
                      >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
                        Synchronize Profile
                      </button>
                    </div>
                  </form>
                </div>

                <div className="bg-linear-to-r from-secondary/30 to-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-10 flex flex-col md:flex-row items-center justify-between gap-8">
                  <div className="flex items-center gap-6">
                    <div className="w-16 h-16 bg-button/10 rounded-[1.5rem] flex items-center justify-center text-button">
                      <Shield size={32} />
                    </div>
                    <div>
                      <h4 className="text-xl font-black text-foreground tracking-tight">System Integrity</h4>
                      <p className="text-sm text-secondary-foreground/60 mt-1 max-w-sm">Every change to your administrative identity is logged in the permanent audit trail.</p>
                    </div>
                  </div>
                  <div className="flex gap-4">
                    <StatItem icon={Database} label="Assigned Files" value="7.2 TB" color="from-purple-500 to-pink-600" />
                    <StatItem icon={Building2} label="Network" value="Global" color="from-blue-400 to-cyan-500" />
                  </div>
                </div>
              </div>
            ) : (
              <div className="space-y-8 animate-in slide-in-from-right-8 duration-500">
                <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-10">
                  <SectionHeading icon={Lock}>Security & Access Keys</SectionHeading>
                  
                  <form onSubmit={handlePasswordUpdate} className="space-y-8">
                    <div className="space-y-6">
                      <div className="space-y-3">
                        <label className="text-[10px] font-bold text-secondary-foreground/50 uppercase tracking-[0.2em] ml-1">Current Password</label>
                        <input 
                          required
                          type="password"
                          value={passwordData.old_password}
                          onChange={(e) => setPasswordData({...passwordData, old_password: e.target.value})}
                          placeholder="••••••••••••"
                          className="w-full bg-secondary/30 border border-border/50 rounded-2xl py-4 px-6 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
                        />
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 gap-8 pt-4">
                        <div className="space-y-3">
                          <label className="text-[10px] font-bold text-secondary-foreground/50 uppercase tracking-[0.2em] ml-1">New System Password</label>
                          <input 
                            required
                            type="password"
                            value={passwordData.new_password}
                            onChange={(e) => setPasswordData({...passwordData, new_password: e.target.value})}
                            placeholder="New secure password"
                            className="w-full bg-secondary/30 border border-border/50 rounded-2xl py-4 px-6 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
                          />
                        </div>
                        <div className="space-y-3">
                          <label className="text-[10px] font-bold text-secondary-foreground/50 uppercase tracking-[0.2em] ml-1">Confirm Identity Key</label>
                          <input 
                            required
                            type="password"
                            value={passwordData.confirm_new_password}
                            onChange={(e) => setPasswordData({...passwordData, confirm_new_password: e.target.value})}
                            placeholder="Repeat new password"
                            className="w-full bg-secondary/30 border border-border/50 rounded-2xl py-4 px-6 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
                          />
                        </div>
                      </div>
                    </div>

                    <div className="bg-amber-500/5 border border-amber-500/20 rounded-2xl p-6 flex items-start gap-4">
                      <AlertCircle className="text-amber-500 mt-1 shrink-0" size={18} />
                      <div>
                        <p className="text-xs font-bold text-amber-500 uppercase tracking-widest mb-1">Security Protocol</p>
                        <p className="text-xs text-secondary-foreground/70 leading-relaxed font-semibold">Updating your password will immediately terminate all other active administrative sessions across all devices for your security.</p>
                      </div>
                    </div>

                    <div className="pt-6 border-t border-border/30 flex justify-end">
                      <button 
                        type="submit"
                        disabled={loading}
                        className="flex items-center gap-3 px-10 py-4 bg-button hover:opacity-90 rounded-2xl text-sm font-black text-white transition-all shadow-xl shadow-button/20 active:scale-95 disabled:opacity-50"
                      >
                        {loading ? <Loader2 className="animate-spin" size={20} /> : <CheckCircle2 size={20} />}
                        Rotate Access Key
                      </button>
                    </div>
                  </form>
                </div>

                <div className="bg-secondary/20 border border-border/50 rounded-[3rem] p-10 flex items-center justify-between">
                  <div className="flex items-center gap-4">
                    <div className="w-12 h-12 bg-emerald-500/10 rounded-2xl flex items-center justify-center text-emerald-500">
                      <Shield size={24} />
                    </div>
                    <div>
                      <h4 className="text-base font-bold text-foreground">Multi-Factor Authentication</h4>
                      <p className="text-xs text-secondary-foreground/60 mt-0.5">Currently managed via SSO integration.</p>
                    </div>
                  </div>
                  <button className="px-6 py-2.5 bg-secondary text-xs font-bold rounded-xl border border-border hover:bg-border transition-all cursor-not-allowed italic">
                    Configure SSO
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {/* Background Accents */}
      <div className="fixed top-[-10%] right-[-10%] w-[50%] h-[50%] bg-button/5 rounded-full blur-[140px] pointer-events-none -z-10 animate-pulse" />
      <div className="fixed bottom-[-10%] left-[-10%] w-[40%] h-[40%] bg-primary/5 rounded-full blur-[120px] pointer-events-none -z-10" />
    </SuperAdminLayout>
  );
}

