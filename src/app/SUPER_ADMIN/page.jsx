"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect, useRef } from "react";
import {
  Users,
  Database,
  CreditCard,
  Search,
  MoreVertical,
  Edit2,
  UserPlus,
  ArrowUpRight,
  Bell,
  Settings,
  Calendar,
  ShieldCheck,
  Activity,
  Filter,
  Sun,
  Moon,
  Eye,
  UserCheck,
  Ban,
  Download,
  Loader2,
  Globe,
  Check,
  X,
  Plus,
  AlertTriangle,
  ChevronRight,
  CheckCircle2,
  AlertCircle,
} from "lucide-react";
import { useTheme } from "next-themes";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { superAdminService } from "@/lib/superAdminService";
import { useAppSelector } from "@/store/hooks";
import SuperAdminLayout from "@/components/layout/super_admin/layout";
import dynamic from "next/dynamic";
const StorageDonutChart = dynamic(() => import("@/components/charts/StorageDonutChart"), { ssr: false });
const RevenueLineChart = dynamic(() => import("@/components/charts/RevenueLineChart"), { ssr: false });

const ActionDropdown = ({ user, onClose, onAction }) => {
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-12 w-56 bg-card border border-border rounded-2xl shadow-2xl py-2 z-[100] animate-in fade-in zoom-in duration-200"
    >
      <div className="px-4 py-2 border-b border-border mb-1">
        <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">
          User Actions
        </p>
      </div>
      <Link
        href={`/SUPER_ADMIN/user/${user.id}`}
        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-secondary transition-colors"
      >
        <Eye size={16} className="text-button" />
        View Profile
      </Link>
      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-secondary transition-colors">
        <Edit2 size={16} className="text-amber-500" />
        Edit User Details
      </button>
      <button
        onClick={() => onAction(user, "change_subscription")}
        className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-secondary transition-colors"
      >
        <CreditCard size={16} className="text-blue-500" />
        Change Subscription
      </button>
      <div className="h-[1px] bg-border my-1" />
      <button className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-foreground hover:bg-secondary transition-colors">
        <Download size={16} />
        Download Audit Report
      </button>
      <div className="h-[1px] bg-border my-1" />
      {user.status === "Active" ? (
        <button
          onClick={() => onAction(user.id, "suspend")}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-red-500 hover:bg-red-500/10 transition-colors"
        >
          <Ban size={16} />
          Suspend Account
        </button>
      ) : (
        <button
          onClick={() => onAction(user.id, "activate")}
          className="w-full flex items-center gap-3 px-4 py-2.5 text-sm text-emerald-500 hover:bg-emerald-500/10 transition-colors"
        >
          <UserCheck size={16} />
          Activate Account
        </button>
      )}
      <div className="h-[1px] bg-border my-1" />
      <button
        onClick={() => onAction(user.id, "toggle_management")}
        className={`w-full flex items-center gap-3 px-4 py-2.5 text-sm transition-colors ${user.is_management ? 'text-purple-500 hover:bg-purple-500/10' : 'text-foreground hover:bg-secondary'}`}
      >
        <ShieldCheck size={16} />
        {user.is_management ? 'Remove Management' : 'Mark as Management'}
      </button>
      <div className="group/sub relative">
        <button className="w-full flex items-center justify-between px-4 py-2.5 text-sm text-foreground hover:bg-secondary transition-colors">
          <div className="flex items-center gap-3">
            <Database size={16} className="text-blue-400" />
            <span>Set Storage</span>
          </div>
          <ChevronRight size={14} className="opacity-50" />
        </button>
        <div className="absolute left-[-100%] top-0 hidden group-hover/sub:block w-48 bg-card border border-border rounded-xl shadow-2xl py-2 animate-in fade-in slide-in-from-right-1 duration-200">
          <button 
            onClick={() => onAction(user.id, "set_storage_provider", { storage_provider: "contabo" })}
            className={`w-full text-left px-4 py-2 text-xs hover:bg-secondary ${user.storage_provider === 'contabo' ? 'text-button font-bold' : 'text-foreground'}`}
          >
            Contabo (Standard)
          </button>
          <button 
            onClick={() => onAction(user.id, "set_storage_provider", { storage_provider: "backblaze" })}
            className={`w-full text-left px-4 py-2 text-xs hover:bg-secondary ${user.storage_provider === 'backblaze' ? 'text-button font-bold' : 'text-foreground'}`}
          >
            Backblaze (Premium)
          </button>
          <button 
            onClick={() => onAction(user.id, "set_storage_provider", { storage_provider: "management" })}
            className={`w-full text-left px-4 py-2 text-xs hover:bg-secondary ${user.storage_provider === 'management' ? 'text-button font-bold' : 'text-foreground'}`}
          >
            Management Bucket
          </button>
          <div className="h-[1px] bg-border my-1" />
          <button 
            onClick={() => onAction(user.id, "set_storage_provider", { storage_provider: null })}
            className={`w-full text-left px-4 py-2 text-xs hover:bg-secondary ${!user.storage_provider ? 'text-button font-bold' : 'text-foreground'}`}
          >
            Auto (Default)
          </button>
        </div>
      </div>
    </div>
  );
};

const CustomizeViewDropdown = ({ visibleColumns, onToggle, onClose }) => {
  const dropdownRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        onClose();
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [onClose]);

  const columns = [
    { id: "userDetails", label: "User Details" },
    { id: "planType", label: "Plan Type" },
    { id: "status", label: "Status" },
    { id: "storageUsed", label: "Storage Used" },
    // { id: "publicIp", label: "Public IP" },
    { id: "location", label: "Location" },
    // { id: "joinedDate", label: "Joined Date" },
    { id: "subscriptionPlan", label: "Plan Tier" },
  ];

  return (
    <div
      ref={dropdownRef}
      className="absolute right-0 top-14 w-64 bg-card border border-border rounded-2xl shadow-2xl py-3 z-100 animate-in fade-in zoom-in duration-200"
    >
      <div className="px-4 pb-2 border-b border-border mb-2">
        <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">
          Toggle Columns
        </p>
      </div>
      <div className="space-y-1">
        {columns.map((col) => (
          <button
            key={col.id}
            onClick={() => onToggle(col.id)}
            className="w-full flex items-center justify-between px-4 py-2 text-sm text-foreground hover:bg-secondary transition-colors"
          >
            <span>{col.label}</span>
            {visibleColumns[col.id] && (
              <Check size={16} className="text-button" />
            )}
          </button>
        ))}
      </div>
    </div>
  );
};

const ProvisionUserModal = ({ isOpen, onClose, onSuccess }) => {
  const [formData, setFormData] = useState({
    email: "",
    first_name: "",
    last_name: "",
    user_type: "personal",
    subscription_plan: "free",
    password: "",
    is_management: false,
    storage_provider: null,
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  if (!isOpen) return null;

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const result = await superAdminService.provisionUser(formData);
      onSuccess(result);
      onClose();
    } catch (err) {
      setError(err.message || "Failed to provision user");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
      <div className="bg-card border border-border w-full max-w-lg rounded-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
        <div className="p-8 border-b border-border flex items-center justify-between bg-secondary/20">
          <div>
            <h3 className="text-2xl font-bold text-foreground">
              Provision User
            </h3>
            <p className="text-sm text-secondary-foreground/60">
              Create a new platform account manually.
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-2 hover:bg-secondary rounded-full transition-colors"
          >
            <X size={24} />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-8 space-y-6">
          {error && (
            <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-500 text-sm">
              {error}
            </div>
          )}

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/60 pl-1">
                First Name
              </label>
              <input
                required
                type="text"
                placeholder="John"
                value={formData.first_name}
                onChange={(e) =>
                  setFormData({ ...formData, first_name: e.target.value })
                }
                className="w-full bg-secondary/30 border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
              />
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/60 pl-1">
                Last Name
              </label>
              <input
                required
                type="text"
                placeholder="Doe"
                value={formData.last_name}
                onChange={(e) =>
                  setFormData({ ...formData, last_name: e.target.value })
                }
                className="w-full bg-secondary/30 border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
              />
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/60 pl-1">
              Email Address
            </label>
            <input
              required
              type="email"
              placeholder="john@example.com"
              value={formData.email}
              onChange={(e) =>
                setFormData({ ...formData, email: e.target.value })
              }
              className="w-full bg-secondary/30 border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
            />
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/60 pl-1">
                Account Type
              </label>
              <select
                value={formData.user_type}
                onChange={(e) =>
                  setFormData({ ...formData, user_type: e.target.value })
                }
                className="w-full bg-secondary/30 border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
              >
                <option value="personal">Individual</option>
                <option value="org_admin">Corporate Admin</option>
                <option value="org_member">Corporate Member</option>
              </select>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/60 pl-1">
                Initial Plan
              </label>
              <select
                value={formData.subscription_plan}
                onChange={(e) =>
                  setFormData({
                    ...formData,
                    subscription_plan: e.target.value,
                  })
                }
                className="w-full bg-secondary/30 border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
              >
                <option value="pro">Pro</option>
                <option value="ultra">Ultra</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/60 pl-1">
                Management Team
              </label>
              <div className="flex items-center gap-3 bg-secondary/30 border border-border rounded-xl py-3 px-4">
                <input
                  type="checkbox"
                  checked={formData.is_management}
                  onChange={(e) =>
                    setFormData({ ...formData, is_management: e.target.checked })
                  }
                  className="w-5 h-5 accent-button"
                />
                <span className="text-sm text-foreground">Mark as Management</span>
              </div>
            </div>
            <div className="space-y-2">
              <label className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/60 pl-1">
                Preferred Storage
              </label>
              <select
                value={formData.storage_provider || ""}
                onChange={(e) =>
                  setFormData({ ...formData, storage_provider: e.target.value || null })
                }
                className="w-full bg-secondary/30 border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
              >
                <option value="">Auto (Recommended)</option>
                <option value="contabo">Contabo (Standard)</option>
                <option value="backblaze">Backblaze (Premium)</option>
                <option value="management">Management Bucket</option>
              </select>
            </div>
          </div>

          <div className="space-y-2">
            <label className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/60 pl-1">
              Custom Password (Optional)
            </label>
            <input
              type="text"
              placeholder="Auto-generated if blank"
              value={formData.password}
              onChange={(e) =>
                setFormData({ ...formData, password: e.target.value })
              }
              className="w-full bg-secondary/30 border border-border rounded-xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
            />
          </div>

          <div className="pt-4 flex items-center gap-4">
            <button
              type="button"
              onClick={onClose}
              className="flex-1 py-4 px-6 rounded-2xl border border-border font-bold text-sm hover:bg-secondary transition-all text-foreground"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="flex-2 py-4 px-6 rounded-2xl bg-button text-white font-bold text-sm hover:shadow-lg hover:shadow-button/30 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
            >
              {loading ? (
                <Loader2 className="animate-spin" size={20} />
              ) : (
                <UserPlus size={20} />
              )}
              Provision User
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default function SuperAdminDashboard() {
  const router = useRouter();
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [isScrolled, setIsScrolled] = useState(false);
  const [signedUrlCache, setSignedUrlCache] = useState(new Map());

  // Real Data State
  const { user: currentUser, isLoading: authLoading } = useAppSelector(
    (state) => state.auth,
  );
  const [stats, setStats] = useState([]);
  const [detailedStats, setDetailedStats] = useState(null);
  const [users, setUsers] = useState([]);
  const [totalUsers, setTotalUsers] = useState(0);
  const [loading, setLoading] = useState(true);
  const [statsLoading, setStatsLoading] = useState(true);
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [profilePictureLoading, setProfilePictureLoading] = useState(false);
  const [actionLoading, setActionLoading] = useState(false);
  const [actionMessage, setActionMessage] = useState(null);

  // Component states
  const [activeDropdown, setActiveDropdown] = useState(null);
  const [showCustomizeDropdown, setShowCustomizeDropdown] = useState(false);
  const [showProvisionModal, setShowProvisionModal] = useState(false);
  const [provisionSuccess, setProvisionSuccess] = useState(null);
  const [visibleColumns, setVisibleColumns] = useState({
    userDetails: true,
    planType: true,
    status: true,
    storageUsed: true,
    // publicIp: true,
    location: true,
    // joinedDate: true,
    subscriptionPlan: true,
  });

  const [selectedPlan, setSelectedPlan] = useState("");
  const [revenueData, setRevenueData] = useState([]);
  const [loadingRevenue, setLoadingRevenue] = useState(false);

  // Subscription Edit State
  const [editingUserForSub, setEditingUserForSub] = useState(null);
  const [isSubModalOpen, setIsSubModalOpen] = useState(false);
  const [updatingSub, setUpdatingSub] = useState(false);
  const [subSelectedPlan, setSubSelectedPlan] = useState("");
  const [subExpiryDate, setSubExpiryDate] = useState("");

  // Pagination State
  const [currentPage, setCurrentPage] = useState(1);
  const [isChangingPage, setIsChangingPage] = useState(false);
  const itemsPerPage = 5;

  // Mounting and Scroll
  useEffect(() => {
    setMounted(true);
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset to first page when search or plan changes
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, selectedPlan]);

  // Generate signed URL when user profile picture changes (with caching)
  useEffect(() => {
    const generateSignedUrl = async () => {
      if (currentUser?.profile_picture) {
        // Check if we already have a cached signed URL for this profile picture
        if (signedUrlCache.has(currentUser.profile_picture)) {
          setSignedProfilePictureUrl(
            signedUrlCache.get(currentUser.profile_picture),
          );
          return;
        }

        setProfilePictureLoading(true);
        try {
          let fileKey = currentUser.profile_picture;

          // If it's a full URL, extract the file key
          if (currentUser.profile_picture.includes("contabostorage.com")) {
            const urlParts = currentUser.profile_picture.split("/seninbox/");
            if (urlParts.length > 1) {
              fileKey = urlParts[1];
            }
          }

          const signedUrl = await getSignedUrlBatched(fileKey);

          // Cache the signed URL
          setSignedUrlCache((prev) =>
            new Map(prev).set(currentUser.profile_picture, signedUrl),
          );
          setSignedProfilePictureUrl(signedUrl);
        } catch (error) {
          console.error(
            "Failed to generate signed URL for Super Admin header:",
            error,
          );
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
  }, [currentUser?.profile_picture]);

  // Fetch Stats
  const fetchStats = async () => {
    try {
      setStatsLoading(true);
      const data = await superAdminService.getStats();

      const formattedStats = [
        {
          id: 1,
          label: "Total Users",
          value: data?.total_users?.toLocaleString() || "0",
          trend: data.trend_users,
          icon: Users,
          color: "from-blue-500 to-indigo-600",
          shadow: "shadow-blue-500/20",
        },
        {
          id: 2,
          label: "Storage Used",
          value: data.storage_used,
          trend: "Optimal",
          icon: Database,
          color: "from-emerald-500 to-teal-600",
          shadow: "shadow-emerald-500/20",
        },
        {
          id: 3,
          label: "Active Subscriptions",
          value: data.active_subscriptions.toLocaleString(),
          trend: "+5.4%", // Placeholder or real from data if added
          icon: CreditCard,
          color: "from-amber-500 to-orange-600",
          shadow: "shadow-amber-500/20",
        },
      ];
      setStats(formattedStats);
      setDetailedStats(data);
    } catch (err) {
      console.error("Failed to fetch stats:", err);
    } finally {
      setStatsLoading(false);
    }
  };

  // Fetch Users
  const fetchUsers = async () => {
    try {
      setLoading(true);
      const data = await superAdminService.getUsers(
        debouncedSearch,
        currentPage,
        selectedPlan,
      );
      setUsers(data.results);
      setTotalUsers(data.count);
    } catch (err) {
      console.error("Failed to fetch users:", err);
    } finally {
      setLoading(false);
    }
  };

  const fetchRevenueData = async () => {
    try {
      setLoadingRevenue(true);
      const data = await superAdminService.getRevenueStats();
      setRevenueData(data);
    } catch (err) {
      console.error("Error fetching revenue data:", err);
    } finally {
      setLoadingRevenue(false);
    }
  };

  useEffect(() => {
    fetchUsers();
  }, [debouncedSearch, currentPage, selectedPlan]);

  useEffect(() => {
    fetchStats();
    fetchRevenueData();
  }, []);

  const handleAction = async (userIdOrUser, action, extraData = {}) => {
    if (action === "change_subscription") {
      const user = userIdOrUser;
      setEditingUserForSub(user);
      setSubSelectedPlan(user.subscription_plan || "free");
      if (user.subscription_expires_at) {
        setSubExpiryDate(
          new Date(user.subscription_expires_at).toISOString().split("T")[0],
        );
      } else {
        setSubExpiryDate("");
      }
      setIsSubModalOpen(true);
      setActiveDropdown(null);
      return;
    }

    const userId = typeof userIdOrUser === 'object' ? userIdOrUser.id : userIdOrUser;
    try {
      setActionLoading(true);
      setActionMessage({ type: 'loading', text: `Performing ${action.replace(/_/g, ' ')}...` });
      
      await superAdminService.userAction(userId, action, extraData);
      
      // Success message
      setActionMessage({ 
        type: 'success', 
        text: `Successfully ${action.endsWith('e') ? action + 'd' : action + 'ed'}`.replace(/_/g, ' ') 
      });
      
      // Refresh current page
      const data = await superAdminService.getUsers(
        debouncedSearch,
        currentPage,
        selectedPlan,
      );
      setUsers(data.results);
      setTotalUsers(data.count);
      setActiveDropdown(null);
      
      // Clear message after 3s
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err) {
      console.error(`Failed to ${action} user:`, err);
      setActionMessage({ type: 'error', text: err.message || `Failed to perform ${action}` });
      setTimeout(() => setActionMessage(null), 5000);
    } finally {
      setActionLoading(false);
    }
  };

  const handleUpdateSubscription = async () => {
    try {
      setUpdatingSub(true);
      setActionLoading(true);
      setActionMessage({ type: 'loading', text: "Updating subscription plan..." });
      
      await superAdminService.userAction(
        editingUserForSub.id,
        "change_subscription",
        {
          subscription_plan: subSelectedPlan,
          subscription_expires_at: subExpiryDate || null,
        },
      );

      // Refresh list
      fetchUsers();
      setIsSubModalOpen(false);
      
      setActionMessage({ type: 'success', text: "Subscription plan updated successfully" });
      setTimeout(() => setActionMessage(null), 3000);
    } catch (err) {
      console.error("Failed to update subscription:", err);
      setActionMessage({ type: 'error', text: err.message || "Failed to update subscription" });
      setTimeout(() => setActionMessage(null), 5000);
    } finally {
      setUpdatingSub(false);
      setActionLoading(false);
    }
  };

  const handleExport = async () => {
    try {
      await superAdminService.exportUsers();
    } catch (err) {
      console.error("Failed to export users:", err);
    }
  };

  const toggleColumn = (columnId) => {
    setVisibleColumns((prev) => ({
      ...prev,
      [columnId]: !prev[columnId],
    }));
  };

  const handleProvisionSuccess = (result) => {
    setProvisionSuccess(result);
    // Add temporary password to UI if generated
    fetchUsers(); // Refresh list
    setTimeout(() => setProvisionSuccess(null), 10000);
  };

  if (isScrolled) {
    // This is just a dummy check to satisfy some logic if needed, but the main point is the guard below
  }

  if (!mounted) return null;

  const totalPages = Math.ceil(totalUsers / itemsPerPage);
  const currentUsers = users; // Data is already paginated by backend

  const handlePageChange = (newPage) => {
    if (newPage < 1 || newPage > totalPages) return;
    setIsChangingPage(true);
    setTimeout(() => {
      setCurrentPage(newPage);
      setTimeout(() => {
        setIsChangingPage(false);
      }, 50);
    }, 200);
  };

  const toggleTheme = () => {
    setTheme(theme === "dark" ? "light" : "dark");
  };

  return (
    <SuperAdminLayout>
      {/* Separate Premium Header */}
      {/* <header
        className={`fixed top-0 left-0 right-0 z-50 transition-all duration-500 ${isScrolled
          ? "py-3 bg-background/60 backdrop-blur-xl border-b border-border/50"
          : "py-6 bg-transparent"
          }`}
      >
        <div className="max-w-[1440px] mx-auto px-6 flex items-center justify-between">
          <div className="flex items-center gap-4 group">
            <div className="w-10 h-10 bg-button rounded-xl flex items-center justify-center shadow-lg shadow-button/30 group-hover:rotate-6 transition-transform">
              <ShieldCheck className="text-white w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold tracking-tight text-foreground flex items-center gap-2">
                SUPER<span className="text-button">ADMIN</span>
                <span className="text-[10px] px-2 py-0.5 bg-button/20 text-button rounded-full font-medium tracking-normal border border-button/30">
                  SYSTEM v2.0
                </span>
              </h1>
            </div>
          </div>

              <button className="p-2 text-secondary-foreground hover:text-foreground transition-colors group">
                <Settings size={20} className="group-hover:rotate-90 transition-transform duration-500" />
              </button>
              <div className="flex items-center gap-3 pl-2 group cursor-pointer">
                <div className="w-9 h-9 rounded-full bg-secondary border border-border flex items-center justify-center overflow-hidden ring-2 ring-transparent group-hover:ring-button/50 transition-all">
                  {profilePictureLoading ? (
                    <div className="w-4 h-4 border-2 border-primary/30 border-t-primary rounded-full animate-spin" />
                  ) : signedProfilePictureUrl ? (
                    <Image
                      src={signedProfilePictureUrl}
                      alt="Admin"
                      width={36}
                      height={36}
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <div className="w-full h-full bg-linear-to-br from-button to-primary flex items-center justify-center text-xs font-bold text-white">
                      {currentUser?.first_name ? currentUser.first_name.charAt(0) : 'SA'}
                    </div>
                  )}
                </div>
                <div className="hidden lg:block leading-none">
                  <p className="text-sm font-semibold text-foreground">
                    {currentUser?.first_name ? `${currentUser.first_name} ${currentUser.last_name}` : "Super Admin"}
                  </p>
                  <p className="text-[10px] text-secondary-foreground/60 mt-1">
                    {currentUser?.is_superuser ? "System Administrator" : "Limited Access"}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <button className="md:hidden p-2 text-foreground">
            <MoreVertical />
          </button>
        </div>
      </header> */}

      {/* Main Content Area */}
      <main className="max-w-[1720px] mx-auto px-6 pt-32 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        {/* Action Status Notification */}
        {actionMessage && (
          <div className={`fixed top-24 right-6 z-100 flex items-center gap-3 px-6 py-4 rounded-2xl shadow-2xl border animate-in slide-in-from-right-8 duration-300 ${
            actionMessage.type === 'success' ? 'bg-emerald-500/10 border-emerald-500/20 text-emerald-500' : 
            actionMessage.type === 'error' ? 'bg-red-500/10 border-red-500/20 text-red-500' : 
            'bg-button/10 border-button/20 text-button'
          }`}>
            {actionMessage.type === 'loading' ? (
              <Loader2 size={18} className="animate-spin" />
            ) : actionMessage.type === 'success' ? (
              <CheckCircle2 size={18} />
            ) : (
              <AlertCircle size={18} />
            )}
            <span className="text-sm font-bold">{actionMessage.text}</span>
          </div>
        )}

        {/* Welcome Section */}
        <section className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-button/10 border border-button/20 text-button text-xs font-medium mb-4">
              <Activity size={14} className="animate-pulse" />
              System Status: Optimal
            </div>
            <h2 className="text-4xl font-bold text-foreground tracking-tight">
              System Dashboard
            </h2>
            <p className="text-secondary-foreground/70 mt-2 text-lg">
              Manage users, storage, and platform operations.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <div className="relative">
              <button
                onClick={() => setShowCustomizeDropdown(!showCustomizeDropdown)}
                className="flex items-center gap-2 px-5 py-2.5 bg-secondary/50 hover:bg-secondary border border-border rounded-xl text-sm font-semibold transition-all text-foreground"
              >
                <Filter size={18} />
                Customize View
              </button>
              {showCustomizeDropdown && (
                <CustomizeViewDropdown
                  visibleColumns={visibleColumns}
                  onToggle={toggleColumn}
                  onClose={() => setShowCustomizeDropdown(false)}
                />
              )}
            </div>
            <button
              onClick={() => setShowProvisionModal(true)}
              className="flex items-center gap-2 px-5 py-2.5 bg-button hover:opacity-90 rounded-xl text-sm font-semibold text-white transition-all shadow-lg shadow-button/20 active:scale-95"
            >
              <UserPlus size={18} />
              Force Provision User
            </button>
          </div>
        </section>

        {/* Overview Stats Grid */}
        <section className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12">
          {statsLoading
            ? Array(3)
                .fill(0)
                .map((_, i) => (
                  <div
                    key={i}
                    className="bg-card border border-border rounded-[2.5rem] p-8 h-48 animate-pulse"
                  />
                ))
            : stats.map((stat, idx) => (
                <div
                  key={stat.id}
                  className={`group bg-card border border-border rounded-[2.5rem] p-8 transition-all duration-500 hover:bg-secondary/30 hover:scale-[1.02] hover:border-button/30 relative overflow-hidden shadow-sm ${stat.shadow}`}
                  style={{ animationDelay: `${idx * 150}ms` }}
                >
                  <div
                    className={`absolute top-0 right-0 w-32 h-32 bg-linear-to-br ${stat.color} opacity-0 group-hover:opacity-10 blur-[60px] transition-opacity`}
                  />

                  <div className="flex items-start justify-between mb-8">
                    <div
                      className={`w-14 h-14 rounded-2xl bg-linear-to-br ${stat.color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}
                    >
                      <stat.icon size={28} className="text-white" />
                    </div>
                    <div className="bg-emerald-500/10 text-emerald-400 text-xs font-bold px-2.5 py-1 rounded-lg border border-emerald-500/20 flex items-center gap-1">
                      <ArrowUpRight size={14} />
                      {stat.trend}
                    </div>
                  </div>

                  <div>
                    <p className="text-secondary-foreground/60 font-medium text-sm lg:text-base mb-1 uppercase tracking-widest">
                      {stat.label}
                    </p>
                    <h3 className="text-4xl font-black text-foreground">
                      {stat.value}
                    </h3>
                  </div>
                </div>
              ))}
        </section>

        {/* Infrastructure Storage Detail Section */}
        {!statsLoading &&
          detailedStats &&
          (() => {
            const contaboUsage =
              (detailedStats.contabo_used /
                (detailedStats.contabo_total || 1)) *
              100;
            const backblazeUsage =
              (detailedStats.backblaze_used /
                (detailedStats.backblaze_total || 1)) *
              100;
            const managementUsage =
              (detailedStats.management_used /
                (detailedStats.management_total || 1)) *
              100;
            const isContaboLow = Math.round(contaboUsage) >= 85;
            const isBackblazeLow = Math.round(backblazeUsage) >= 85;
            const isManagementLow = Math.round(managementUsage) >= 85;

            return (
              <section className="mb-12 animate-in fade-in slide-in-from-bottom-4 duration-1000 delay-300">
                <div className="flex items-center gap-4 mb-8">
                  <div className="w-12 h-12 bg-button/10 rounded-2xl flex items-center justify-center text-button">
                    <Globe size={24} />
                  </div>
                  <div>
                    <h3 className="text-2xl font-bold text-foreground tracking-tight">
                      Storage Infrastructure
                    </h3>
                    <p className="text-sm text-secondary-foreground/60">
                      Real-time utilization across global storage providers.
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                  {/* Contabo Card */}
                  <div
                    className={`bg-card/50 backdrop-blur-xl border ${isContaboLow ? "border-red-500/50" : "border-border/50"} rounded-[3rem] p-10 relative overflow-hidden group transition-colors duration-500`}
                  >
                    <div
                      className={`absolute top-0 right-0 w-64 h-64 ${isContaboLow ? "bg-red-500/10" : "bg-blue-500/5"} blur-[100px] -mr-32 -mt-32 group-hover:bg-blue-500/10 transition-colors`}
                    />

                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-14 h-14 bg-linear-to-br ${isContaboLow ? "from-red-500 to-red-600" : "from-blue-500 to-indigo-600"} rounded-2xl flex items-center justify-center shadow-xl ${isContaboLow ? "shadow-red-500/20" : "shadow-blue-500/20"}`}
                        >
                          <Database size={28} className="text-white" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xl font-bold text-foreground">
                              Contabo S3
                            </h4>
                            {isContaboLow && (
                              <span className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500/20 border border-red-500/30 rounded-lg text-[10px] font-black text-red-500 uppercase tracking-wider animate-pulse">
                                <AlertTriangle size={12} />
                                Critically Low
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-secondary-foreground/60 uppercase tracking-widest font-bold">
                            Primary Storage Cluster
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-3xl font-black ${isContaboLow ? "text-red-500" : "text-foreground"}`}
                        >
                          {Math.round(contaboUsage)}%
                        </p>
                      </div>
                    </div>

                    <div className="h-44 w-full mb-6">
                      <StorageDonutChart used={detailedStats.contabo_used} total={detailedStats.contabo_total} fillColor={isContaboLow ? "#ef4444" : "#3b82f6"} />
                    </div>

                    <div className="flex justify-between text-sm font-bold">
                      <div className="flex flex-col gap-1">
                        <span className="text-secondary-foreground/40 uppercase text-[10px] tracking-widest font-black">
                          Capacity Used
                        </span>
                        <span className="text-foreground">
                          {(detailedStats.contabo_used / 1024 ** 3).toFixed(2)}{" "}
                          GB
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 text-right">
                        <span className="text-secondary-foreground/40 uppercase text-[10px] tracking-widest font-black">
                          Total Limit
                        </span>
                        <span className="text-secondary-foreground/60">
                          {detailedStats.contabo_total < 1024 ** 4
                            ? `${(detailedStats.contabo_total / 1024 ** 3).toFixed(1)} GB`
                            : `${(detailedStats.contabo_total / 1024 ** 4).toFixed(1)} TB`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Backblaze Card */}
                  <div
                    className={`bg-card/50 backdrop-blur-xl border ${isBackblazeLow ? "border-red-500/50" : "border-border/50"} rounded-[3rem] p-10 relative overflow-hidden group transition-colors duration-500`}
                  >
                    <div
                      className={`absolute top-0 right-0 w-64 h-64 bg-red-500/5 blur-[100px] -mr-32 -mt-32 group-hover:bg-red-500/10 transition-colors`}
                    />

                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <div className="w-14 h-14 bg-linear-to-br from-orange-500 to-red-600 rounded-2xl flex items-center justify-center shadow-xl shadow-red-500/20">
                          <Sun size={28} className="text-white" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xl font-bold text-foreground">
                              Backblaze B2
                            </h4>
                            {isBackblazeLow && (
                              <span className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500/20 border border-red-500/30 rounded-lg text-[10px] font-black text-red-500 uppercase tracking-wider animate-pulse">
                                <AlertTriangle size={12} />
                                Critically Low
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-secondary-foreground/60 uppercase tracking-widest font-bold">
                            Secondary Offsite storage
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-3xl font-black ${isBackblazeLow ? "text-red-500" : "text-foreground"}`}
                        >
                          {Math.round(backblazeUsage)}%
                        </p>
                      </div>
                    </div>

                    <div className="h-44 w-full mb-6">
                      <StorageDonutChart used={detailedStats.backblaze_used} total={detailedStats.backblaze_total} fillColor="#ef4444" />
                    </div>

                    <div className="flex justify-between text-sm font-bold">
                      <div className="flex flex-col gap-1">
                        <span className="text-secondary-foreground/40 uppercase text-[10px] tracking-widest font-black">
                          Capacity Used
                        </span>
                        <span className="text-foreground">
                          {(detailedStats.backblaze_used / 1024 ** 3).toFixed(
                            2,
                          )}{" "}
                          GB
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 text-right">
                        <span className="text-secondary-foreground/40 uppercase text-[10px] tracking-widest font-black">
                          Total Limit
                        </span>
                        <span className="text-secondary-foreground/60">
                          {detailedStats.backblaze_total < 1024 ** 4
                            ? `${(detailedStats.backblaze_total / 1024 ** 3).toFixed(1)} GB`
                            : `${(detailedStats.backblaze_total / 1024 ** 4).toFixed(1)} TB`}
                        </span>
                      </div>
                    </div>
                  </div>

                  {/* Management Card */}
                  <div
                    className={`bg-card/50 backdrop-blur-xl border ${isManagementLow ? "border-red-500/50" : "border-border/50"} rounded-[3rem] p-10 relative overflow-hidden group transition-colors duration-500`}
                  >
                    <div
                      className={`absolute top-0 right-0 w-64 h-64 ${isManagementLow ? "bg-red-500/10" : "bg-purple-500/5"} blur-[100px] -mr-32 -mt-32 group-hover:bg-purple-500/10 transition-colors`}
                    />

                    <div className="flex items-center justify-between mb-8">
                      <div className="flex items-center gap-4">
                        <div
                          className={`w-14 h-14 bg-linear-to-br ${isManagementLow ? "from-red-500 to-red-600" : "from-purple-500 to-fuchsia-600"} rounded-2xl flex items-center justify-center shadow-xl ${isManagementLow ? "shadow-red-500/20" : "shadow-purple-500/20"}`}
                        >
                          <ShieldCheck size={28} className="text-white" />
                        </div>
                        <div>
                          <div className="flex items-center gap-2">
                            <h4 className="text-xl font-bold text-foreground">
                              Management
                            </h4>
                            {isManagementLow && (
                              <span className="flex items-center gap-1.5 px-2.5 py-1 bg-red-500/20 border border-red-500/30 rounded-lg text-[10px] font-black text-red-500 uppercase tracking-wider animate-pulse">
                                <AlertTriangle size={12} />
                                Critically Low
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-secondary-foreground/60 uppercase tracking-widest font-bold">
                            High Security Mgmt bucket
                          </p>
                        </div>
                      </div>
                      <div className="text-right">
                        <p
                          className={`text-3xl font-black ${isManagementLow ? "text-red-500" : "text-foreground"}`}
                        >
                          {Math.round(managementUsage)}%
                        </p>
                      </div>
                    </div>

                    <div className="h-44 w-full mb-6">
                      <StorageDonutChart used={detailedStats.management_used} total={detailedStats.management_total} fillColor={isManagementLow ? "#ef4444" : "#8b5cf6"} />
                    </div>

                    <div className="flex justify-between text-sm font-bold">
                      <div className="flex flex-col gap-1">
                        <span className="text-secondary-foreground/40 uppercase text-[10px] tracking-widest font-black">
                          Capacity Used
                        </span>
                        <span className="text-foreground">
                          {(detailedStats.management_used / 1024 ** 3).toFixed(
                            2,
                          )}{" "}
                          GB
                        </span>
                      </div>
                      <div className="flex flex-col gap-1 text-right">
                        <span className="text-secondary-foreground/40 uppercase text-[10px] tracking-widest font-black">
                          Total Limit
                        </span>
                        <span className="text-secondary-foreground/60">
                          {detailedStats.management_total < 1024 ** 4
                            ? `${(detailedStats.management_total / 1024 ** 3).toFixed(1)} GB`
                            : `${(detailedStats.management_total / 1024 ** 4).toFixed(1)} TB`}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </section>
            );
          })()}

        {/* Revenue Performance Section */}
        <div className="bg-secondary/20 backdrop-blur-xl border border-border/50 rounded-[2.5rem] p-8 lg:p-12 mb-12">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 mb-12">
            <div>
              <h3 className="text-2xl font-bold text-foreground mb-2 flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-button/10 flex items-center justify-center">
                  <Activity className="text-button" size={20} />
                </div>
                Revenue Performance
              </h3>
              <p className="text-secondary-foreground/60 text-sm">
                Monthly earnings breakdown by subscription tier (USD)
              </p>
            </div>
            <div className="flex items-center gap-2 px-6 py-3 bg-secondary/30 rounded-2xl border border-border/50">
              <span className="w-2 h-2 rounded-full bg-button animate-pulse" />
              <span className="text-xs font-bold uppercase tracking-widest text-secondary-foreground/80">
                Live Projections
              </span>
            </div>
          </div>

          <div className="h-[400px] w-full">
            {loadingRevenue ? (
              <div className="h-full flex flex-col items-center justify-center gap-4">
                <Loader2 className="animate-spin text-button" size={32} />
                <p className="text-sm text-secondary-foreground/60 animate-pulse">
                  Calculating revenue matrices...
                </p>
              </div>
            ) : (
              <RevenueLineChart data={revenueData} />
            )}
          </div>

          {!loadingRevenue && revenueData.length > 0 && detailedStats && (
            <div className="mt-12 pt-8 border-t border-border/30 flex flex-wrap items-center justify-between gap-8 animate-in fade-in slide-in-from-bottom-2 duration-700">
              <div className="flex items-center gap-6">
                <div className="w-16 h-16 rounded-[2rem] bg-emerald-500/10 flex items-center justify-center text-emerald-500 shadow-lg shadow-emerald-500/10">
                  <CreditCard size={32} />
                </div>
                <div>
                  <p className="text-secondary-foreground/40 text-[10px] font-black uppercase tracking-[0.2em] mb-1">
                    Estimated Monthly Revenue
                  </p>
                  <div className="flex items-baseline gap-2">
                    <h4 className="text-4xl font-black text-foreground tracking-tighter">
                      $
                      {(() => {
                        const lastMonth = revenueData[revenueData.length - 1];
                        const total =
                          (lastMonth?.Starter || 0) +
                          (lastMonth?.Plus || 0) +
                          (lastMonth?.Pro || 0) +
                          (lastMonth?.Ultra || 0);
                        return total.toLocaleString(undefined, {
                          minimumFractionDigits: 2,
                          maximumFractionDigits: 2,
                        });
                      })()}
                    </h4>
                    <span className="text-xs font-bold text-emerald-500 bg-emerald-500/10 px-2 py-0.5 rounded-lg border border-emerald-500/20">
                      +12.5% vs Prev
                    </span>
                  </div>
                </div>
              </div>

              <div className="flex items-center gap-8">
                <div className="text-right">
                  <p className="text-secondary-foreground/40 text-[10px] font-black uppercase tracking-[0.2em] mb-1">
                    Avg. Monthly ARPU
                  </p>
                  <p className="text-lg font-bold text-foreground">
                    $
                    {(() => {
                      const lastMonth = revenueData[revenueData.length - 1];
                      const totalRev =
                        (lastMonth?.Starter || 0) +
                        (lastMonth?.Plus || 0) +
                        (lastMonth?.Pro || 0) +
                        (lastMonth?.Ultra || 0);
                      const totalUsers = detailedStats?.total_users || 1;
                      return (totalRev / totalUsers).toFixed(2);
                    })()}
                  </p>
                </div>
                <div className="w-px h-10 bg-border/50" />
                <div className="text-right">
                  <p className="text-secondary-foreground/40 text-[10px] font-black uppercase tracking-[0.2em] mb-1">
                    Growth Forecast
                  </p>
                  <p className="text-lg font-bold text-emerald-500 flex items-center justify-end gap-1">
                    <ArrowUpRight size={18} />
                    Stable Large
                  </p>
                </div>
              </div>
            </div>
          )}
        </div>

        {/* User Management Section */}
        <section className="bg-card border border-border rounded-[3rem] backdrop-blur-sm shadow-sm relative">
          <div className="p-8 md:p-10 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div>
              <h3 className="text-2xl font-bold text-foreground">
                Platform Users
              </h3>
              <p className="text-secondary-foreground/50 text-sm mt-1">
                Manage and monitor all application users across all plan types.
              </p>
            </div>

            <div className="flex flex-col sm:flex-row items-center gap-4">
              <div className="relative w-full sm:w-80">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-foreground/40"
                  size={18}
                />
                <input
                  type="text"
                  placeholder="Search by name or email..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                  }}
                  className="w-full bg-secondary/50 border border-border rounded-2xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all placeholder:text-secondary-foreground/30 text-foreground"
                />
              </div>

              <div className="relative w-full sm:w-48">
                <Filter
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-foreground/40"
                  size={18}
                />
                <select
                  value={selectedPlan}
                  onChange={(e) => setSelectedPlan(e.target.value)}
                  className="w-full bg-secondary/50 border border-border rounded-2xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground appearance-none cursor-pointer"
                >
                  <option value="">All Plans</option>
                  <option value="free">Free Tier</option>
                  <option value="starter">Starter</option>
                  <option value="plus">Plus</option>
                  <option value="pro">Pro</option>
                  <option value="ultra">Ultra</option>
                </select>
                <div className="absolute right-4 top-1/2 -translate-y-1/2 pointer-events-none">
                  <ChevronRight
                    size={16}
                    className="rotate-90 text-secondary-foreground/40"
                  />
                </div>
              </div>

              <button
                onClick={handleExport}
                className="w-full sm:w-auto px-6 py-3 bg-secondary/50 border border-border rounded-2xl text-sm font-semibold hover:bg-secondary transition-all flex items-center justify-center gap-2 text-foreground"
              >
                Export Data
                <ChevronRight size={16} />
              </button>
            </div>
          </div>

          {/* Table Area with Fade Transition */}
          <div
            className={`overflow-x-auto transition-all duration-300 ease-in-out min-h-[480px] ${isChangingPage || loading ? "opacity-50 scale-[0.99] translate-y-1" : "opacity-100 scale-100 translate-y-0"}`}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/20 whitespace-nowrap">
                  {visibleColumns.userDetails && (
                    <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                      User details
                    </th>
                  )}
                  {visibleColumns.planType && (
                    <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                      Plan Type
                    </th>
                  )}
                  {visibleColumns.subscriptionPlan && (
                    <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                      Tier
                    </th>
                  )}
                  {visibleColumns.status && (
                    <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                      Status
                    </th>
                  )}
                  {visibleColumns.storageUsed && (
                    <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider text-center">
                      Storage Used
                    </th>
                  )}
                  {visibleColumns.location && (
                    <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                      Location
                    </th>
                  )}
                  {visibleColumns.publicIp && (
                    <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                      Public IP
                    </th>
                  )}
                  {visibleColumns.joinedDate && (
                    <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                      Joined Date
                    </th>
                  )}
                  <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider text-right">
                    Actions
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {currentUsers.length > 0 ? (
                  currentUsers.map((user) => (
                    <tr
                      key={user.id}
                      className="group hover:bg-secondary/5 transition-colors relative whitespace-nowrap"
                    >
                      {visibleColumns.userDetails && (
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-4">
                            <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center font-bold text-secondary-foreground group-hover:scale-110 transition-transform">
                              {user.name.charAt(0)}
                            </div>
                            <div>
                              <p className="text-sm font-bold text-foreground">
                                {user.name}
                              </p>
                              <p className="text-xs text-secondary-foreground/60 mt-0.5">
                                {user?.email}
                              </p>
                            </div>
                          </div>
                        </td>
                      )}
                      {visibleColumns.planType && (
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`w-2 h-2 rounded-full ${
                                user.type === "Super Admin"
                                  ? "bg-purple-500"
                                  : user.type === "Corporate"
                                    ? "bg-blue-500"
                                    : user.type === "Family"
                                      ? "bg-amber-500"
                                      : user.type === "Kids"
                                        ? "bg-emerald-500"
                                        : "bg-slate-400"
                              }`}
                            />
                            <span className="text-sm font-medium text-secondary-foreground">
                              {user.type}
                            </span>
                          </div>
                        </td>
                      )}
                      {visibleColumns.subscriptionPlan && (
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2">
                            <span
                              className={`px-2.5 py-1 rounded-lg text-[10px] font-black uppercase tracking-wider border ${
                                user.subscription_plan === "ultra"
                                  ? "bg-purple-500/10 border-purple-500/20 text-purple-500"
                                  : user.subscription_plan === "pro"
                                    ? "bg-blue-500/10 border-blue-500/20 text-blue-500"
                                    : user.subscription_plan === "plus"
                                      ? "bg-teal-500/10 border-teal-500/20 text-teal-500"
                                      : user.subscription_plan === "starter"
                                        ? "bg-amber-500/10 border-amber-500/20 text-amber-500"
                                        : "bg-slate-500/10 border-slate-500/20 text-slate-500"
                              }`}
                            >
                              {user.plan_display || user.subscription_plan}
                            </span>
                          </div>
                        </td>
                      )}
                      {visibleColumns.status && (
                        <td className="px-8 py-5">
                          <span
                            className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${
                              user.status === "Active"
                                ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-400"
                                : user.status === "Pending"
                                  ? "bg-amber-500/10 border-amber-500/20 text-amber-400"
                                  : "bg-red-500/10 border-red-500/20 text-red-400"
                            }`}
                          >
                            {user.status}
                          </span>
                        </td>
                      )}
                      {visibleColumns.storageUsed && (
                        <td className="px-8 py-5 text-center">
                          <div className="flex flex-col items-center gap-2">
                            <span className="text-sm font-mono text-secondary-foreground">
                              {user.storage}
                            </span>
                          </div>
                        </td>
                      )}
                      {visibleColumns.location && (
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2">
                            <Globe size={14} className="text-button/60" />
                            <span className="text-sm font-medium text-secondary-foreground whitespace-nowrap">
                              {user.location || "Unknown"}
                            </span>
                          </div>
                        </td>
                      )}
                      {visibleColumns.publicIp && (
                        <td className="px-8 py-5">
                          <div className="flex items-center gap-2">
                            <Activity
                              size={14}
                              className="text-secondary-foreground/40"
                            />
                            <span className="text-sm font-mono text-secondary-foreground/70">
                              {user.last_login_ip || "Internal"}
                            </span>
                          </div>
                        </td>
                      )}
                      {visibleColumns.joinedDate && (
                        <td className="px-8 py-5">
                          <div className="text-sm text-secondary-foreground/80 font-medium">
                            {user.joined}
                          </div>
                        </td>
                      )}
                      <td className="px-8 py-5 text-right relative">
                        <button
                          onClick={() =>
                            setActiveDropdown(
                              activeDropdown === user.id ? null : user.id,
                            )
                          }
                          className="p-2 text-secondary-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-all cursor-pointer"
                        >
                          <MoreVertical size={20} />
                        </button>

                        {activeDropdown === user.id && (
                          <ActionDropdown
                            user={user}
                            onClose={() => setActiveDropdown(null)}
                            onAction={handleAction}
                          />
                        )}
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan={
                        Object.values(visibleColumns).filter(Boolean).length + 1
                      }
                      className="px-8 py-20 text-center text-secondary-foreground/50"
                    >
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-2">
                          <Users size={32} className="opacity-20" />
                        </div>
                        <p className="text-lg font-medium">
                          {loading
                            ? "Loading users..."
                            : `No users found matching "${searchQuery}"`}
                        </p>
                        {searchQuery && (
                          <button
                            onClick={() => setSearchQuery("")}
                            className="text-button hover:text-button/80 text-sm font-semibold underline underline-offset-4"
                          >
                            Clear search results
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          <div className="p-8 bg-secondary/5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-6">
            <p className="text-sm text-secondary-foreground/60 font-medium whitespace-nowrap">
              Showing{" "}
              <span className="text-foreground">{currentUsers.length}</span> of{" "}
              <span className="text-foreground">{totalUsers}</span> entities
            </p>
            <div className="flex items-center gap-2">
              <button
                disabled={currentPage === 1}
                onClick={() => handlePageChange(currentPage - 1)}
                className={`px-4 py-2 border border-border rounded-xl text-xs font-bold transition-all ${
                  currentPage === 1
                    ? "bg-secondary/20 text-secondary-foreground/30 cursor-not-allowed"
                    : "bg-secondary/40 text-secondary-foreground hover:bg-secondary"
                }`}
              >
                Previous
              </button>

              <div className="flex items-center gap-1">
                {Array.from({ length: totalPages }, (_, i) => i + 1).map(
                  (pageNum) => (
                    <button
                      key={pageNum}
                      onClick={() => handlePageChange(pageNum)}
                      className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                        currentPage === pageNum
                          ? "bg-button text-white border-transparent"
                          : "bg-secondary/20 text-secondary-foreground hover:bg-secondary border border-border"
                      }`}
                    >
                      {pageNum}
                    </button>
                  ),
                )}
              </div>

              <button
                disabled={currentPage === totalPages || totalPages === 0}
                onClick={() => handlePageChange(currentPage + 1)}
                className={`px-4 py-2 border border-border rounded-xl text-xs font-bold transition-all ${
                  currentPage === totalPages || totalPages === 0
                    ? "bg-secondary/20 text-secondary-foreground/30 cursor-not-allowed"
                    : "bg-secondary/40 text-secondary-foreground hover:bg-secondary"
                }`}
              >
                Next
              </button>
            </div>
          </div>
        </section>
      </main>

      {/* Provision Success Notification */}
      {provisionSuccess && (
        <div className="fixed bottom-8 right-8 z-110 bg-emerald-500 text-white p-6 rounded-4xl shadow-2xl animate-in slide-in-from-bottom duration-500 max-w-md border border-emerald-400/30 backdrop-blur-md">
          <div className="flex items-start gap-4">
            <div className="w-10 h-10 rounded-full bg-white/20 flex items-center justify-center shrink-0">
              <Check size={20} />
            </div>
            <div>
              <h4 className="font-bold text-lg">User Provisioned!</h4>
              <p className="text-sm opacity-90 mt-1">
                {provisionSuccess.message}
              </p>
              {provisionSuccess.temporary_password && (
                <div className="mt-4 p-3 bg-white/10 rounded-xl border border-white/20">
                  <p className="text-[10px] uppercase font-bold tracking-widest opacity-60">
                    Temporary Password
                  </p>
                  <p className="font-mono text-lg font-bold select-all tracking-wider">
                    {provisionSuccess.temporary_password}
                  </p>
                  <p className="text-[10px] mt-2 opacity-60 italic">
                    Please share this with the user securely.
                  </p>
                </div>
              )}
            </div>
            <button
              onClick={() => setProvisionSuccess(null)}
              className="opacity-60 hover:opacity-100 transition-opacity"
            >
              <X size={20} />
            </button>
          </div>
        </div>
      )}

      <ProvisionUserModal
        isOpen={showProvisionModal}
        onClose={() => setShowProvisionModal(false)}
        onSuccess={handleProvisionSuccess}
      />

      {/* Subscription Modal */}
      {isSubModalOpen && (
        <div className="fixed inset-0 z-[1000] flex items-center justify-center p-4 sm:p-6">
          <div
            className="absolute inset-0 bg-background/80 backdrop-blur-md"
            onClick={() => setIsSubModalOpen(false)}
          />
          <div className="relative bg-card border border-border/50 rounded-[3rem] w-full max-w-xl p-8 sm:p-10 shadow-2xl animate-in zoom-in-95 duration-300">
            <div className="mb-8">
              <h3 className="text-2xl font-black text-foreground tracking-tight">
                Modify Subscription
              </h3>
              <p className="text-sm text-secondary-foreground/60 mt-1">
                Override user's access level and duration for{" "}
                <b>{editingUserForSub?.name}</b>.
              </p>
            </div>

            <div className="space-y-6">
              <div className="space-y-3">
                <label className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-widest px-1">
                  Access Tier
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
                  {["free", "starter", "plus", "pro", "ultra"].map((plan) => (
                    <button
                      key={plan}
                      type="button"
                      onClick={() => setSubSelectedPlan(plan)}
                      className={`px-4 py-3 rounded-2xl text-xs font-bold uppercase tracking-wider border transition-all ${
                        subSelectedPlan === plan
                          ? "bg-button border-button text-white shadow-lg shadow-button/20"
                          : "bg-secondary/40 border-border/50 text-secondary-foreground/60 hover:bg-secondary hover:border-border"
                      }`}
                    >
                      {plan}
                    </button>
                  ))}
                </div>
              </div>

              <div className="space-y-3">
                <label className="text-xs font-bold text-secondary-foreground/40 uppercase tracking-widest px-1">
                  Expiration Date
                </label>
                <div className="relative">
                  <input
                    type="date"
                    value={subExpiryDate}
                    onChange={(e) => setSubExpiryDate(e.target.value)}
                    className="w-full bg-secondary/40 border border-border/50 rounded-2xl px-5 py-4 text-sm font-semibold focus:outline-none focus:ring-2 focus:ring-button/20 focus:border-button transition-all text-foreground"
                  />
                  <Calendar
                    size={18}
                    className="absolute right-5 top-1/2 -translate-y-1/2 text-secondary-foreground/40 pointer-events-none"
                  />
                </div>
                <p className="text-[10px] font-medium text-secondary-foreground/40 px-1 italic">
                  Leave empty for lifetime access or free tier.
                </p>
              </div>

              <div className="pt-6 flex gap-4">
                <button
                  type="button"
                  onClick={() => setIsSubModalOpen(false)}
                  className="flex-1 px-8 py-4 bg-secondary/50 hover:bg-secondary rounded-2xl font-bold text-sm transition-all border border-border text-foreground"
                >
                  Cancel
                </button>
                <button
                  type="button"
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
                      <ShieldCheck size={18} />
                      Apply Changes
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Aesthetic Footer */}
      <footer className="max-w-[1440px] mx-auto px-6 py-12 border-t border-border flex flex-col md:flex-row items-center justify-between gap-6 opacity-60 hover:opacity-100 transition-opacity">
        <div className="flex items-center gap-2">
          <div className="w-6 h-6 bg-secondary rounded flex items-center justify-center">
            <ShieldCheck size={14} className="text-button" />
          </div>
          <p className="text-xs font-medium text-secondary-foreground/60 tracking-wide uppercase">
            Senin Box Internal Management
          </p>
        </div>
        <div className="flex items-center gap-8">
          <Link
            href="#"
            className="text-xs font-bold text-secondary-foreground/60 hover:text-foreground transition-colors uppercase tracking-widest"
          >
            Privacy Policy
          </Link>
          <Link
            href="#"
            className="text-xs font-bold text-secondary-foreground/60 hover:text-foreground transition-colors uppercase tracking-widest"
          >
            API Documentation
          </Link>
          <Link
            href="#"
            className="text-xs font-bold text-secondary-foreground/60 hover:text-foreground transition-colors uppercase tracking-widest"
          >
            Support Core
          </Link>
        </div>
        <p className="text-xs font-medium text-secondary-foreground/40">
          © 2024 Global Infrastructure Unit
        </p>
      </footer>
    </SuperAdminLayout>
  );
}



