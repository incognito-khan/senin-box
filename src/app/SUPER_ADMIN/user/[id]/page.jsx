"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect } from "react";
import { useParams, useRouter } from "next/navigation";
import {
  User,
  Mail,
  Calendar,
  Shield,
  HardDrive,
  Building2,
  Users,
  ChevronLeft,
  CreditCard,
  Activity,
  ArrowUpRight,
  Database,
  Clock,
  ExternalLink,
  Loader2,
  AlertCircle,
  Settings,
  MapPin,
  Globe
} from "lucide-react";
import { superAdminService } from "@/lib/superAdminService";
import { useAppSelector } from "@/store/hooks";
import Image from "next/image";
import Link from "next/link";
import SuperAdminLayout from "@/components/layout/super_admin/layout";

const StatCard = ({ icon: Icon, label, value, subValue, color, delay }) => (
  <div
    className="group bg-card/40 backdrop-blur-xl border border-border/50 rounded-[2.5rem] p-8 hover:bg-secondary/30 transition-all duration-500 hover:scale-[1.02] relative overflow-hidden"
    style={{ animationDelay: `${delay}ms` }}
  >
    <div className={`absolute top-0 right-0 w-32 h-32 bg-linear-to-br ${color} opacity-0 group-hover:opacity-10 blur-[60px] transition-opacity`} />
    <div className="flex items-start justify-between mb-8">
      <div className={`w-14 h-14 rounded-2xl bg-linear-to-br ${color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
        <Icon size={28} className="text-white" />
      </div>
    </div>
    <div>
      <p className="text-secondary-foreground/60 font-medium text-sm mb-1 uppercase tracking-widest">{label}</p>
      <h3 className="text-3xl font-black text-foreground">{value}</h3>
      {subValue && <p className="text-xs text-secondary-foreground/40 mt-2 font-medium">{subValue}</p>}
    </div>
  </div>
);

const DetailRow = ({ icon: Icon, label, value, status }) => (
  <div className="flex items-center justify-between py-4 border-b border-border/50 last:border-0 group">
    <div className="flex items-center gap-4">
      <div className="w-10 h-10 rounded-xl bg-secondary/50 flex items-center justify-center text-secondary-foreground group-hover:bg-button/10 group-hover:text-button transition-colors">
        <Icon size={18} />
      </div>
      <div>
        <p className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-widest">{label}</p>
        <p className="text-sm font-semibold text-foreground mt-0.5">{value}</p>
      </div>
    </div>
    {status && (
      <span className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${status === 'Active' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
        }`}>
        {status}
      </span>
    )}
  </div>
);

const FileTypeDistribution = ({ data }) => {
  if (!data) return null;
  const categories = Object.entries(data);
  const totalSize = categories.reduce((acc, [_, cat]) => acc + cat.size, 0);

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-bold uppercase tracking-wider">File Composition</h4>
        <span className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest px-2 py-0.5 bg-secondary rounded-md">By Size</span>
      </div>
      <div className="h-4 w-full bg-secondary rounded-full overflow-hidden flex shadow-inner">
        {categories.map(([name, cat]) => {
          const percent = totalSize > 0 ? (cat.size / totalSize) * 100 : 0;
          if (percent === 0) return null;
          return (
            <div
              key={name}
              className="h-full transition-all duration-1000 group relative"
              style={{ width: `${percent}%`, backgroundColor: cat.color }}
            >
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-background border border-border rounded-lg text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl font-bold">
                {name}: {cat.formatted_size} ({percent.toFixed(1)}%)
              </div>
            </div>
          );
        })}
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-4">
        {categories.map(([name, cat]) => (
          <div key={name} className="flex items-center gap-2 group cursor-help">
            <div className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: cat.color }} />
            <div>
              <p className="text-[10px] font-bold text-secondary-foreground/60 uppercase tracking-tighter">{name}</p>
              <p className="text-xs font-black text-foreground">{cat.count} <span className="text-[9px] font-medium text-secondary-foreground/40 lowercase">files</span></p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};

const UsageHeatmap = ({ activity = {} }) => {
  const today = new Date();
  const days = [];
  for (let i = 89; i >= 0; i--) {
    const d = new Date();
    d.setDate(today.getDate() - i);
    const dateStr = d.toISOString().split('T')[0];
    days.push({
      date: dateStr,
      count: activity[dateStr] || 0
    });
  }

  const getColor = (count) => {
    if (count === 0) return 'bg-secondary/40 hover:bg-secondary/60';
    if (count < 3) return 'bg-button/20 hover:bg-button/30';
    if (count < 7) return 'bg-button/40 hover:bg-button/50';
    if (count < 15) return 'bg-button/70 hover:bg-button/80';
    return 'bg-button hover:opacity-90';
  };

  return (
    <div className="space-y-6">
      <div className="flex items-center justify-between mb-2">
        <h4 className="text-sm font-bold uppercase tracking-wider">Upload Frequency</h4>
        <div className="flex items-center gap-1.5 overflow-hidden">
          <span className="text-[9px] font-bold text-secondary-foreground/40 uppercase">Less</span>
          {[0, 2, 6, 14, 20].map(c => (
            <div key={c} className={`w-2 h-2 rounded-sm ${getColor(c)}`} />
          ))}
          <span className="text-[9px] font-bold text-secondary-foreground/40 uppercase ml-0.5">More</span>
        </div>
      </div>
      <div className="flex flex-wrap gap-1.5">
        {days.map((day, i) => (
          <div
            key={i}
            className={`w-[11px] h-[11px] sm:w-[13px] sm:h-[13px] rounded-sm transition-all duration-300 cursor-pointer group relative ${getColor(day.count)}`}
          >
            <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 px-2 py-1 bg-background border border-border rounded-lg text-[10px] whitespace-nowrap opacity-0 group-hover:opacity-100 transition-opacity z-20 pointer-events-none shadow-xl font-bold flex flex-col items-center">
              <span>{day.count} uploads</span>
              <span className="text-secondary-foreground/50 text-[8px]">{new Date(day.date).toLocaleDateString()}</span>
            </div>
          </div>
        ))}
      </div>
      <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest flex items-center gap-2">
        <Activity size={12} className="text-button" />
        Activity tracked over the last 90 days
      </p>
    </div>
  );
};

export default function UserProfilePage() {
  const { id } = useParams();
  const router = useRouter();
  const [userData, setUserData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [updatingSub, setUpdatingSub] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState("");
  const [expiryDate, setExpiryDate] = useState("");
  const { user: currentUser, isLoading: authLoading } = useAppSelector((state) => state.auth);

  const handleUpdateSubscription = async () => {
    try {
      setUpdatingSub(true);
      await superAdminService.userAction(id, "change_subscription", {
        subscription_plan: selectedPlan,
        subscription_expires_at: expiryDate || null,
      });
      
      // Refresh data
      const updatedData = await superAdminService.getUserDetail(id);
      setUserData(updatedData);
      setIsSubModalOpen(false);
    } catch (err) {
      alert(err.message || "Failed to update subscription");
    } finally {
      setUpdatingSub(false);
    }
  };

  useEffect(() => {
    const fetchUser = async () => {
      try {
        setLoading(true);
        const data = await superAdminService.getUserDetail(id);
        setUserData(data);

        // Handle Profile Picture signed URL
        if (data.profile_picture) {
          let fileKey = data.profile_picture;
          if (data.profile_picture.includes("contabostorage.com")) {
            const urlParts = data.profile_picture.split("/seninbox/");
            if (urlParts.length > 1) fileKey = urlParts[1];
          }
          try {
            const signedUrl = await getSignedUrlBatched(fileKey);
            setSignedProfilePictureUrl(signedUrl);
          } catch (e) {
            console.error("Failed to sign profile picture:", e);
          }
        }
      } catch (err) {
        setError(err.message || "Failed to load user profile");
      } finally {
        setLoading(false);
      }
    };

    if (id) fetchUser();
  }, [id]);

  useEffect(() => {
    if (userData) {
      setSelectedPlan(userData.subscription_plan);
      if (userData.subscription_expires_at) {
        setExpiryDate(new Date(userData.subscription_expires_at).toISOString().split('T')[0]);
      }
    }
  }, [userData]);

  if (loading) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center gap-4">
        <Loader2 className="w-12 h-12 animate-spin text-button" />
        <p className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-widest animate-pulse">
          Fetching User Profile...
        </p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
        <div className="w-20 h-20 bg-red-500/10 rounded-[2rem] flex items-center justify-center mb-6 border border-red-500/20">
          <AlertCircle size={40} className="text-red-500" />
        </div>
        <h2 className="text-2xl font-bold text-foreground">Access Error</h2>
        <p className="text-secondary-foreground/60 mt-2 max-w-md">{error}</p>
        <button
          onClick={() => router.back()}
          className="mt-8 px-8 py-3 bg-secondary hover:bg-secondary/80 rounded-2xl font-bold text-sm transition-all"
        >
          Return to Dashboard
        </button>
      </div>
    );
  }

  if (!userData) return null;

  return (
    <SuperAdminLayout>

      {/* Header */}
      <nav className="pt-24 bg-background/60 backdrop-blur-xl pb-4">
        <div className="max-w-[1440px] mx-auto px-6 flex items-center justify-between">
          <button
            onClick={() => router.back()}
            className="group flex items-center gap-3 px-4 py-2 bg-secondary/50 hover:bg-secondary rounded-xl transition-all border border-border cursor-pointer"
          >
            <ChevronLeft size={20} className="group-hover:-translate-x-1 transition-transform" />
            <span className="text-sm font-bold uppercase tracking-wider">Back</span>
          </button>
        </div>
      </nav>

      <main className="max-w-[1440px] mx-auto px-6 pt-10 pb-20">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">

          {/* Left Column: Profile Card */}
          <div className="lg:col-span-4 space-y-8 animate-in fade-in slide-in-from-left-4 duration-700">
            <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-8 relative overflow-hidden">
              <div className="absolute top-0 right-0 w-32 h-32 bg-button opacity-5 blur-[60px]" />

              <div className="flex flex-col items-center text-center">
                <div className="relative group">
                  <div className="absolute inset-0 bg-button blur-3xl opacity-20 scale-150 group-hover:opacity-40 transition-opacity" />
                  <div className="w-32 h-32 rounded-[2.5rem] bg-secondary border-2 border-border overflow-hidden relative z-10 p-1">
                    {signedProfilePictureUrl ? (
                      <Image src={signedProfilePictureUrl} alt={userData.name} fill className="object-cover rounded-[2.2rem]" />
                    ) : (
                      <div className="w-full h-full bg-linear-to-br from-button to-primary flex items-center justify-center text-3xl font-black text-white">
                        {userData.name.charAt(0)}
                      </div>
                    )}
                  </div>
                </div>

                <h1 className="text-2xl font-black text-foreground mt-8 tracking-tight">{userData.name}</h1>
                <p className="text-secondary-foreground/60 font-medium">{userData.email}</p>

                <div className="flex gap-2 mt-6">
                  <span className="px-4 py-1.5 bg-button/10 text-button text-[10px] font-bold uppercase tracking-widest rounded-full border border-button/20">
                    {userData.user_type.replace('_', ' ')}
                  </span>
                  <span className={`px-4 py-1.5 border rounded-full text-[10px] font-bold uppercase tracking-widest ${userData.status === 'Active' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-400' : 'bg-red-500/10 border-red-500/20 text-red-400'
                    }`}>
                    {userData.status}
                  </span>
                </div>
              </div>

              <div className="mt-12 space-y-2">
                <DetailRow icon={Mail} label="Contact Email" value={userData.email} />
                <DetailRow icon={Calendar} label="Member Since" value={userData.joined} />
                <DetailRow icon={Activity} label="Account Status" value={userData.status} status={userData.status} />
              </div>
            </div>

            {/* Organizations & Family */}
            <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-8">
              <h3 className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-[0.2em] mb-8">Affiliations</h3>
              <div className="space-y-6">
                {userData.organization_info && (
                  <>
                    <div className="space-y-4">
                      <div className="flex items-center gap-3 text-sm font-bold">
                        <Building2 className="text-button" size={18} />
                        Organization
                      </div>
                      <div className="p-4 bg-secondary/30 rounded-2xl border border-border/50 group hover:border-button/30 transition-all">
                        <p className="text-foreground font-bold">{userData.organization_info.name}</p>
                        <p className="text-xs text-secondary-foreground/60 mt-1 uppercase tracking-wider">{userData.organization_info.role} Access</p>
                      </div>
                    </div>

                    {userData.family_info && <div className="w-full h-px bg-border/50" />}
                  </>
                )}

                <div className="space-y-4">
                  <div className="flex items-center gap-3 text-sm font-bold">
                    <Users className="text-button" size={18} />
                    Family Group
                  </div>
                  {userData.family_info ? (
                    <div className="p-4 bg-secondary/30 rounded-2xl border border-border/50 group hover:border-button/30 transition-all">
                      <p className="text-foreground font-bold">{userData.family_info.name}</p>
                      <p className="text-xs text-secondary-foreground/60 mt-1 uppercase tracking-wider">{userData.family_info.role}</p>
                    </div>
                  ) : (
                    <p className="text-sm text-secondary-foreground/40 font-medium italic">Not in a family group</p>
                  )}
                </div>
              </div>
            </div>

            {/* Security & Activity */}
            <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-8">
              <h3 className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-[0.2em] mb-8">Security & Activity</h3>
              <div className="space-y-2">
                <DetailRow 
                  icon={Globe} 
                  label="Last Login IP" 
                  value={userData.last_login_ip || "Unknown"} 
                />
                <DetailRow 
                  icon={MapPin} 
                  label="Last Known Location" 
                  value={userData.last_login_city && userData.last_login_country ? 
                    `${userData.last_login_city}, ${userData.last_login_country}` : 
                    (userData.last_login_city || userData.last_login_country || "Unknown")} 
                />
              </div>
            </div>
          </div>

          {/* Right Column: Analytics & Usage */}
          <div className="lg:col-span-8 space-y-8 animate-in fade-in slide-in-from-right-4 duration-700">

            {/* Stats Overview */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <StatCard
                icon={CreditCard}
                label="Current Subscription"
                value={userData.subscription_plan.toUpperCase()}
                subValue={userData.subscription_expires_at ? `Expires: ${new Date(userData.subscription_expires_at).toLocaleDateString()}` : "Lifetime/Free Tier"}
                color="from-blue-500 to-indigo-600 shadow-blue-500/10"
                delay={100}
              />
              <StatCard
                icon={Database}
                label="Total Storage Used"
                value={userData.storage_breakdown.total.formatted}
                subValue={`Calculated across all contexts`}
                color="from-button to-primary shadow-button/10"
                delay={200}
              />
            </div>

            {/* Storage Breakdown */}
            <div className="bg-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-10 overflow-hidden relative">
              <div className="flex flex-col md:flex-row items-start md:items-center justify-between gap-6 mb-12">
                <div>
                  <h3 className="text-2xl font-black text-foreground tracking-tight">Storage Breakdown</h3>
                  <p className="text-secondary-foreground/50 text-sm mt-1 uppercase tracking-widest font-bold">Comprehensive environment analysis</p>
                </div>
                <div className="px-4 py-2 bg-secondary rounded-xl text-xs font-bold text-foreground flex items-center gap-2">
                  <Clock size={14} />
                  Last Updated: Just now
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-12">
                {['personal', 'organization', 'family'].map((key, i) => {
                  const data = userData.storage_breakdown[key];
                  const total = userData.storage_breakdown.total.raw;
                  const percent = total > 0 ? (data.raw / total) * 100 : 0;

                  return (
                    <div key={key} className="space-y-6">
                      <div className="flex items-center gap-3">
                        <div className={`w-3 h-3 rounded-full ${i === 0 ? 'bg-button' : i === 1 ? 'bg-primary' : 'bg-secondary-foreground/30'}`} />
                        <span className="text-sm font-bold uppercase tracking-wider">{key}</span>
                      </div>
                      <div className="space-y-4">
                        <h4 className="text-3xl font-black text-foreground">{data.formatted}</h4>
                        <div className="h-1.5 w-full bg-secondary rounded-full overflow-hidden">
                          <div
                            className={`h-full bg-button transition-all duration-1000 ease-out`}
                            style={{ width: `${percent}%` }}
                          />
                        </div>
                        <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">
                          {percent.toFixed(1)}% of total usage
                        </p>
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="mt-16 space-y-12 bg-secondary/10 p-10 rounded-[2.5rem] border border-border/40 backdrop-blur-sm self-stretch">
                <FileTypeDistribution data={userData.file_type_breakdown} />
                <div className="w-full h-px bg-border/30" />
                <UsageHeatmap activity={userData.upload_activity} />
              </div>
            </div>

            {/* Quick Actions */}
            <div className="bg-linear-to-r from-secondary/40 to-card/40 backdrop-blur-xl border border-border/50 rounded-[3rem] p-10 flex flex-col md:flex-row items-center justify-between gap-8">
              <div>
                <h4 className="text-xl font-bold tracking-tight">Administrative Controls</h4>
                <p className="text-sm text-secondary-foreground/60 mt-1">Direct overrides and infrastructure management.</p>
              </div>
              <div className="flex flex-wrap gap-4">
                <button 
                  onClick={() => {
                    console.log("Opening Subscription Modal");
                    setIsSubModalOpen(true);
                  }}
                  className="px-6 py-3 bg-button text-white hover:opacity-90 rounded-2xl text-sm font-bold transition-all shadow-lg shadow-button/20 active:scale-95 flex items-center gap-2"
                >
                  <CreditCard size={18} />
                  Change Subscription
                </button>
              </div>
            </div>

          </div>
        </div>
      </main>

      {/* Footer Branding */}
      <footer className="max-w-[1440px] mx-auto px-6 py-12 border-t border-border mt-12 opacity-30 hover:opacity-100 transition-opacity">
        <div className="flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <div className="w-8 h-8 bg-button rounded-lg flex items-center justify-center">
              <Shield size={16} className="text-white" />
            </div>
            <span className="text-xs font-bold uppercase tracking-widest">Senin Box Core Engine</span>
          </div>
          <p className="text-[10px] font-bold text-secondary-foreground/40 tracking-[0.3em] uppercase">Confidential Administrator Access Only</p>
        </div>
      </footer>

      {/* Subscription Modal */}
      {isSubModalOpen && (
        <div className="fixed inset-0 z-[9999] flex items-center justify-center p-4 sm:p-6">
          <div 
            className="absolute inset-0 bg-background/80 backdrop-blur-md"
            onClick={() => setIsSubModalOpen(false)}
          />
          <div className="relative bg-card border border-border/50 rounded-[3rem] w-full max-w-xl p-8 sm:p-10 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="mb-8">
              <h3 className="text-2xl font-black text-foreground tracking-tight">Modify Subscription</h3>
              <p className="text-sm text-secondary-foreground/60 mt-1">Override user's access level and duration.</p>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-widest px-1">Access Tier</label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {['free', 'starter', 'plus', 'pro', 'ultra'].map((plan) => (
                    <button
                      key={plan}
                      onClick={() => setSelectedPlan(plan)}
                      className={`px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider border transition-all ${
                        selectedPlan === plan 
                          ? 'bg-button border-button text-white shadow-lg shadow-button/20' 
                          : 'bg-secondary/40 border-border/50 text-secondary-foreground/60 hover:bg-secondary hover:border-border'
                      }`}
                    >
                      {plan}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-widest px-1">Expiration Date</label>
                <div className="relative">
                  <input
                    type="date"
                    value={expiryDate}
                    onChange={(e) => setExpiryDate(e.target.value)}
                    className="w-full bg-secondary/40 border border-border/50 rounded-2xl px-5 py-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-button/20 focus:border-button transition-all text-foreground"
                  />
                  <Calendar size={18} className="absolute right-5 top-1/2 -translate-y-1/2 text-secondary-foreground/40 pointer-events-none" />
                </div>
                <p className="text-[10px] font-medium text-secondary-foreground/40 px-1 italic">Leave empty for lifetime access or free tier.</p>
              </div>

              <div className="pt-6 flex gap-4">
                <button
                  onClick={() => setIsSubModalOpen(false)}
                  className="flex-1 px-8 py-4 bg-secondary/50 hover:bg-secondary rounded-2xl font-bold text-sm transition-all border border-border"
                >
                  Cancel
                </button>
                <button
                  onClick={handleUpdateSubscription}
                  disabled={updatingSub}
                  className="flex-1 px-8 py-4 bg-button text-white hover:opacity-90 rounded-2xl font-bold text-sm transition-all shadow-lg shadow-button/20 active:scale-95 flex items-center justify-center gap-2 disabled:opacity-50"
                >
                  {updatingSub ? (
                    <>
                      <Loader2 size={18} className="animate-spin" />
                      Updating...
                    </>
                  ) : (
                    <>
                      <Shield size={18} />
                      Apply Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </SuperAdminLayout>
  );
}
