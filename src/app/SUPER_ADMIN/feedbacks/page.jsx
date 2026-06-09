"use client";

import React, { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import {
  Search,
  Loader2,
  ThumbsUp,
  ThumbsDown,
  Filter,
  RefreshCw,
  MessageSquare,
  Bug,
  Zap,
  Star,
  Phone,
  Monitor,
  Smartphone,
  Globe,
  ChevronDown,
  AlertCircle,
  CheckCircle2,
  X,
  Mail,
  Calendar,
  Tag,
  Layers,
  Cpu,
  ArrowUpRight,
  Clock,
} from "lucide-react";
import SuperAdminLayout from "@/components/layout/super_admin/layout";

const formatDate = (dateString) => {
  if (!dateString) return "—";
  const d = new Date(dateString);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
};

const CATEGORY_CONFIG = {
  bug: {
    label: "Bug Report",
    icon: Bug,
    color: "text-red-500",
    bg: "bg-red-500/10 border-red-500/20",
    glow: "shadow-red-500/20",
  },
  enhancement: {
    label: "Enhancement",
    icon: Zap,
    color: "text-amber-500",
    bg: "bg-amber-500/10 border-amber-500/20",
    glow: "shadow-amber-500/20",
  },
  feature: {
    label: "Feature Request",
    icon: Star,
    color: "text-purple-500",
    bg: "bg-purple-500/10 border-purple-500/20",
    glow: "shadow-purple-500/20",
  },
  contact: {
    label: "Contact",
    icon: Phone,
    color: "text-blue-500",
    bg: "bg-blue-500/10 border-blue-500/20",
    glow: "shadow-blue-500/20",
  },
};

const ENV_CONFIG = {
  mobile: { label: "Mobile App", icon: Smartphone },
  web: { label: "Web App", icon: Globe },
  desktop: { label: "Desktop App", icon: Monitor },
};

// ─── Detail Modal ──────────────────────────────────────────────────────────────
function FeedbackDetailModal({ item, onClose, onUpdate }) {
  const dispatch = useAppDispatch();
  const [solving, setSolving] = useState(false);
  if (!item) return null;

  const isComplain = item.type === "complain";
  const isSolved = item.status === "solved";
  const catConf = CATEGORY_CONFIG[item.category];
  const envConf = ENV_CONFIG[item.environment];

  const handleSolve = async () => {
    setSolving(true);
    try {
      const backendUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const authToken = localStorage.getItem("authToken");
      const response = await fetch(`${backendUrl}/feedback/${item.id}/mark_as_solved/`, {
        method: "POST",
        headers: { Authorization: `Token ${authToken}` },
      }).then(r => r.json());

      if (response.email_status === "sent") {
        dispatch(
          showToast({
            message: "Complaint solved and email sent!",
            type: "success",
          }),
        );
      } else {
        const errorMsg = response.email_error
          ? `: ${response.email_error}`
          : "";
        dispatch(
          showToast({
            message: `Complaint solved, but email failed${errorMsg}`,
            type: "warning",
          }),
        );
      }

      onUpdate();
      onClose();
    } catch (error) {
      console.error("Error solving complaint:", error);
    } finally {
      setSolving(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[200] flex items-center justify-center p-4 bg-background/70 backdrop-blur-md animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-xl bg-card border border-border rounded-3xl shadow-2xl overflow-hidden animate-in zoom-in-95 slide-in-from-bottom-4 duration-300"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Gradient accent strip */}
        <div
          className={`h-1.5 w-full ${isSolved ? "bg-emerald-500" : isComplain ? "bg-linear-to-r from-red-500 to-rose-400" : "bg-linear-to-r from-emerald-500 to-teal-400"}`}
        />

        {/* Header */}
        <div className="flex items-start justify-between p-6 border-b border-border">
          <div className="flex items-center gap-4">
            {/* Avatar */}
            <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-button to-teal-400 flex items-center justify-center text-white text-xl font-bold shadow-lg shadow-button/20 shrink-0">
              {item.user_name ? item.user_name.charAt(0).toUpperCase() : "?"}
            </div>
            <div>
              <p className="font-bold text-lg text-foreground leading-tight">
                {item.user_name || "Unknown User"}
              </p>
              <div className="flex items-center gap-1.5 mt-0.5">
                <Mail className="w-3 h-3 text-secondary-foreground/50" />
                <p className="text-xs text-secondary-foreground/60">
                  {item.user_email || "—"}
                </p>
              </div>
            </div>
          </div>

          <div className="flex items-center gap-3">
            {/* Status pill */}
            {isSolved ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                <CheckCircle2 className="w-3 h-3" />
                Solved
              </span>
            ) : isComplain ? (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-red-500/10 border border-red-500/20 text-red-500">
                <ThumbsDown className="w-3 h-3" />
                Complaint
              </span>
            ) : (
              <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                <ThumbsUp className="w-3 h-3" />
                Feedback
              </span>
            )}
            <button
              onClick={onClose}
              className="p-2 rounded-xl hover:bg-secondary border border-transparent hover:border-border text-secondary-foreground/60 hover:text-foreground transition-all"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Meta grid */}
        {isComplain && (
          <div className="grid grid-cols-3 divide-x divide-border border-b border-border">
            {/* Category */}
            <div className="px-5 py-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">
                <Tag className="w-3 h-3" />
                Category
              </div>
              {catConf ? (
                <span
                  className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border w-fit ${catConf.bg} ${catConf.color}`}
                >
                  <catConf.icon className="w-3 h-3" />
                  {catConf.label}
                </span>
              ) : (
                <span className="text-sm text-secondary-foreground/40">—</span>
              )}
            </div>

            {/* Environment */}
            <div className="px-5 py-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">
                <Layers className="w-3 h-3" />
                Environment
              </div>
              {envConf ? (
                <span className="inline-flex items-center gap-1.5 text-sm font-semibold text-foreground">
                  <envConf.icon className="w-4 h-4 text-button" />
                  {envConf.label}
                </span>
              ) : (
                <span className="text-sm text-secondary-foreground/40">—</span>
              )}
            </div>

            {/* Platform */}
            <div className="px-5 py-4 flex flex-col gap-1.5">
              <div className="flex items-center gap-1.5 text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">
                <Cpu className="w-3 h-3" />
                Platform
              </div>
              {item.platform ? (
                <span className="text-sm font-semibold text-foreground capitalize">
                  {item.platform === "ios"
                    ? "iOS"
                    : item.platform === "mac"
                      ? "macOS"
                      : item.platform}
                </span>
              ) : (
                <span className="text-sm text-secondary-foreground/40">—</span>
              )}
            </div>
          </div>
        )}

        {/* Message */}
        <div className="p-6 space-y-3">
          <div className="flex items-center gap-1.5 text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">
            <MessageSquare className="w-3 h-3" />
            Message
          </div>
          <div className="relative">
            <div className="absolute left-0 top-0 bottom-0 w-0.5 bg-linear-to-b from-button to-button/0 rounded-full" />
            <p className="pl-4 text-sm text-foreground leading-relaxed whitespace-pre-wrap">
              {item.message || "No message provided."}
            </p>
          </div>
        </div>

        {/* Action Button for Complaints */}
        {isComplain && !isSolved && (
          <div className="px-6 py-4 bg-secondary/10 border-t border-border">
            <button
              onClick={handleSolve}
              disabled={solving}
              className="w-full flex items-center justify-center gap-2 py-3 bg-button hover:bg-button/90 disabled:opacity-50 text-white rounded-2xl font-bold transition-all shadow-lg shadow-button/20"
            >
              {solving ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <CheckCircle2 className="w-4 h-4" />
              )}
              Mark as Solved & Send Confirmation
            </button>
          </div>
        )}

        {/* Footer */}
        <div className="px-6 py-4 border-t border-border bg-secondary/20 flex items-center justify-between">
          <div className="flex items-center gap-1.5 text-xs text-secondary-foreground/50">
            <Calendar className="w-3.5 h-3.5" />
            Submitted on {formatDate(item.created_at)}
          </div>
          <div className="flex items-center gap-1.5 text-xs text-secondary-foreground/40">
            <span className="text-[10px] font-bold uppercase tracking-widest">
              ID #{item.id}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}

// ─── Main Page ─────────────────────────────────────────────────────────────────
export default function FeedbacksPage() {
  const dispatch = useAppDispatch();
  const { user } = useAppSelector((state) => state.auth);
  const [feedbacks, setFeedbacks] = useState([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchTerm, setSearchTerm] = useState("");
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");
  const [selectedItem, setSelectedItem] = useState(null);
  const [stats, setStats] = useState({ total: 0, feedbacks: 0, complaints: 0 });

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  useEffect(() => {
    if (user?.is_superuser) {
      fetchFeedbacks(currentPage);
      fetchStats();
    }
  }, [user, currentPage]);

  // Effect to handle filter changes
  useEffect(() => {
    if (user?.is_superuser) {
      setCurrentPage(1);
      fetchFeedbacks(1);
    }
  }, [searchTerm, filterType, filterCategory]);

  const fetchStats = async () => {
    try {
      const backendUrl =
        process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
      const authToken = localStorage.getItem("authToken");
      const response = await fetch(`${backendUrl}/api/feedback/stats/`, {
        headers: { Authorization: `Token ${authToken}` },
      }).then(r => r.json());
      setStats({
        total: response.total_count || 0,
        feedbacks: response.feedback_count || 0,
        complaints: response.complaint_count || 0,
      });
    } catch (error) {
      console.error("Error fetching stats:", error);
    }
  };

  const fetchFeedbacks = async (page = 1, isRefresh = false) => {
    if (isRefresh) {
      setRefreshing(true);
      fetchStats();
    } else setLoading(true);
    try {
      const backendUrl =
        process.env.NEXT_PUBLIC_BACKEND_URL || "http://localhost:8000";
      const authToken = localStorage.getItem("authToken");

      // Build query params
      let url = `${backendUrl}/api/feedback/?page=${page}`;
      if (searchTerm) url += `&search=${encodeURIComponent(searchTerm)}`;
      if (filterType !== "all") url += `&type=${filterType}`;
      if (filterCategory !== "all") url += `&category=${filterCategory}`;

      const response = await fetch(url, {
        headers: { Authorization: `Token ${authToken}` },
      }).then(r => r.json());

      // DRF paginated response contains: count, next, previous, results
      setFeedbacks(response.results || []);
      setTotalCount(response.count || 0);
      setHasNext(!!response.next);
      setHasPrev(!!response.previous);
    } catch (error) {
      console.error("Error fetching feedbacks:", error);
      dispatch(
        showToast({ message: "Failed to fetch feedbacks", type: "error" }),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  if (!user?.is_superuser) {
    return (
      <SuperAdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <div className="text-center space-y-4">
            <AlertCircle className="w-16 h-16 text-red-500 mx-auto" />
            <p className="text-xl font-bold text-foreground">Access Denied</p>
            <p className="text-secondary-foreground/60">
              You do not have permission to view this page.
            </p>
          </div>
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <div className="max-w-[1720px] mx-auto px-6 pt-32 pb-20 space-y-8">
        {/* Page Header */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div>
            <div className="flex items-center gap-3 mb-2">
              <div className="w-10 h-10 bg-button/10 border border-button/20 rounded-xl flex items-center justify-center">
                <MessageSquare className="w-5 h-5 text-button" />
              </div>
              <span className="text-xs font-bold text-button uppercase tracking-widest">
                User Reports
              </span>
            </div>
            <h1 className="text-3xl font-bold text-foreground">
              Feedbacks &amp; Complaints
            </h1>
            <p className="text-secondary-foreground/60 mt-1">
              Monitor and manage user feedback, complaints and reported issues.
            </p>
          </div>
          <button
            onClick={() => fetchFeedbacks(true)}
            disabled={refreshing}
            className="flex items-center gap-2 px-5 py-2.5 bg-secondary/60 hover:bg-secondary border border-border rounded-xl text-sm font-semibold text-foreground transition-all group"
          >
            <RefreshCw
              className={`w-4 h-4 text-button ${refreshing ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`}
            />
            {refreshing ? "Refreshing..." : "Refresh"}
          </button>
        </div>

        {/* Stats Cards */}
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          {[
            {
              label: "Total Submissions",
              value: stats.total,
              icon: MessageSquare,
              gradient: "from-button to-teal-400",
              shadow: "shadow-button/20",
            },
            {
              label: "Positive Feedbacks",
              value: stats.feedbacks,
              icon: ThumbsUp,
              gradient: "from-emerald-500 to-green-400",
              shadow: "shadow-emerald-500/20",
            },
            {
              label: "Complaints Filed",
              value: stats.complaints,
              icon: ThumbsDown,
              gradient: "from-red-500 to-rose-400",
              shadow: "shadow-red-500/20",
            },
          ].map((stat) => (
            <div
              key={stat.label}
              className="bg-card border border-border rounded-2xl p-6 flex items-center gap-4 hover:border-button/30 transition-all"
            >
              <div
                className={`w-14 h-14 rounded-2xl bg-linear-to-br ${stat.gradient} flex items-center justify-center shadow-lg ${stat.shadow} shrink-0`}
              >
                <stat.icon className="w-6 h-6 text-white" />
              </div>
              <div>
                <p className="text-3xl font-bold text-foreground">
                  {stat.value}
                </p>
                <p className="text-sm text-secondary-foreground/60">
                  {stat.label}
                </p>
              </div>
            </div>
          ))}
        </div>

        {/* Filters */}
        <div className="bg-card border border-border rounded-2xl p-4">
          <div className="flex flex-col sm:flex-row gap-4">
            <div className="relative flex-1">
              <Search className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-foreground/40" />
              <input
                type="text"
                placeholder="Search by user, email or message..."
                value={searchTerm}
                onChange={(e) => setSearchTerm(e.target.value)}
                className="w-full pl-11 pr-4 py-2.5 bg-secondary/40 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-button/50 text-foreground placeholder:text-secondary-foreground/40 transition-all"
              />
            </div>
            <div className="relative">
              <Filter className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-foreground/40 pointer-events-none" />
              <select
                value={filterType}
                onChange={(e) => setFilterType(e.target.value)}
                className="pl-9 pr-9 py-2.5 bg-secondary/40 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-button/50 text-foreground appearance-none transition-all cursor-pointer"
              >
                <option value="all">All Types</option>
                <option value="feedback">Feedbacks Only</option>
                <option value="complain">Complaints Only</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-foreground/40 pointer-events-none" />
            </div>

            <div className="relative">
              <Tag className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-foreground/40 pointer-events-none" />
              <select
                value={filterCategory}
                onChange={(e) => setFilterCategory(e.target.value)}
                className="pl-9 pr-9 py-2.5 bg-secondary/40 border border-border rounded-xl text-sm focus:outline-none focus:ring-2 focus:ring-button/50 text-foreground appearance-none transition-all cursor-pointer"
              >
                <option value="all">All Categories</option>
                <option value="bug">Bug Report</option>
                <option value="enhancement">Enhancement</option>
                <option value="feature">Feature Request</option>
                <option value="contact">Contact</option>
              </select>
              <ChevronDown className="absolute right-3 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-foreground/40 pointer-events-none" />
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="bg-card border border-border rounded-2xl overflow-hidden">
          {loading ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4">
              <Loader2 className="w-10 h-10 animate-spin text-button" />
              <p className="text-sm text-secondary-foreground/60 font-medium">
                Loading feedbacks...
              </p>
            </div>
          ) : feedbacks.length === 0 ? (
            <div className="p-20 flex flex-col items-center justify-center gap-4">
              <div className="w-16 h-16 bg-secondary/60 rounded-2xl flex items-center justify-center">
                <MessageSquare className="w-8 h-8 text-secondary-foreground/30" />
              </div>
              <div className="text-center">
                <p className="font-semibold text-foreground">
                  No submissions found
                </p>
                <p className="text-sm text-secondary-foreground/60 mt-1">
                  {searchTerm || filterType !== "all"
                    ? "Try adjusting your filters."
                    : "No feedbacks have been submitted yet."}
                </p>
              </div>
            </div>
          ) : (
            <div className="divide-y divide-border">
              {/* Table Header */}
              <div className="hidden md:grid grid-cols-[140px_200px_160px_1fr_120px_160px_40px] gap-4 px-6 py-3 bg-secondary/30">
                {[
                  "Type",
                  "User",
                  "Category",
                  "Message",
                  "Status",
                  "Submitted",
                  "",
                ].map((h, i) => (
                  <p
                    key={i}
                    className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest"
                  >
                    {h}
                  </p>
                ))}
              </div>

              {/* Rows */}
              {feedbacks.map((item) => {
                const catConf = CATEGORY_CONFIG[item.category];
                const envConf = ENV_CONFIG[item.environment];
                const isComplain = item.type === "complain";

                return (
                  <div
                    key={item.id}
                    className="px-6 py-4 hover:bg-secondary/20 transition-colors cursor-pointer group"
                    onClick={() => setSelectedItem(item)}
                  >
                    <div className="grid grid-cols-1 md:grid-cols-[140px_200px_160px_1fr_120px_160px_40px] gap-4 items-center">
                      {/* Type Badge */}
                      <div>
                        {isComplain ? (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-red-500/10 border border-red-500/20 text-red-500">
                            <ThumbsDown className="w-3 h-3" />
                            Complaint
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500">
                            <ThumbsUp className="w-3 h-3" />
                            Feedback
                          </span>
                        )}
                      </div>

                      {/* User */}
                      <div className="flex items-center gap-3">
                        <div className="w-9 h-9 rounded-xl bg-linear-to-br from-button to-teal-400 flex items-center justify-center text-white text-xs font-bold shrink-0">
                          {item.user_name
                            ? item.user_name.charAt(0).toUpperCase()
                            : "?"}
                        </div>
                        <div className="min-w-0">
                          <p className="text-sm font-semibold text-foreground truncate">
                            {item.user_name || "Unknown"}
                          </p>
                          <p className="text-xs text-secondary-foreground/50 truncate">
                            {item.user_email}
                          </p>
                        </div>
                      </div>

                      {/* Category / Env */}
                      <div className="flex flex-col gap-1.5">
                        {catConf ? (
                          <span
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold border ${catConf.bg} ${catConf.color} w-fit`}
                          >
                            <catConf.icon className="w-3 h-3" />
                            {catConf.label}
                          </span>
                        ) : (
                          <span className="text-xs text-secondary-foreground/40">
                            —
                          </span>
                        )}
                        {envConf && (
                          <span className="inline-flex items-center gap-1.5 text-xs text-secondary-foreground/60">
                            <envConf.icon className="w-3 h-3" />
                            {envConf.label}
                            {item.platform && (
                              <span className="text-secondary-foreground/40">
                                · {item.platform.toUpperCase()}
                              </span>
                            )}
                          </span>
                        )}
                      </div>

                      {/* Message preview */}
                      <p className="text-sm text-foreground leading-relaxed line-clamp-2">
                        {item.message}
                      </p>

                      {/* Status */}
                      <div>
                        {item.status === "solved" ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 uppercase tracking-wider">
                            <CheckCircle2 className="w-3 h-3" />
                            Solved
                          </span>
                        ) : isComplain ? (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-[10px] font-bold bg-amber-500/10 border border-amber-500/20 text-amber-500 uppercase tracking-wider">
                            <Clock className="w-3 h-3" />
                            Pending
                          </span>
                        ) : (
                          <span className="text-xs text-secondary-foreground/40 font-medium">
                            —
                          </span>
                        )}
                      </div>

                      {/* Date */}
                      <div className="text-xs text-secondary-foreground/50 whitespace-nowrap">
                        {formatDate(item.created_at)}
                      </div>

                      {/* Arrow */}
                      <div className="hidden md:flex justify-end">
                        <ArrowUpRight className="w-4 h-4 text-secondary-foreground/30 group-hover:text-button transition-colors" />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}

          {/* Footer & Pagination */}
          {!loading && feedbacks.length > 0 && (
            <div className="px-6 py-4 border-t border-border bg-secondary/20 flex flex-col sm:flex-row items-center justify-between gap-4">
              <p className="text-xs text-secondary-foreground/50 order-2 sm:order-1">
                Showing{" "}
                <span className="font-bold text-foreground">
                  {feedbacks.length}
                </span>{" "}
                of{" "}
                <span className="font-bold text-foreground">{totalCount}</span>{" "}
                submissions
              </p>

              <div className="flex items-center gap-2 order-1 sm:order-2">
                <button
                  onClick={() =>
                    setCurrentPage((prev) => Math.max(1, prev - 1))
                  }
                  disabled={!hasPrev || loading}
                  className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary disabled:opacity-30 text-xs font-bold transition-all"
                >
                  Previous
                </button>

                <div className="flex items-center gap-1">
                  {[...Array(Math.ceil(totalCount / 10))].map((_, i) => {
                    const pageNum = i + 1;
                    // Only show a few pages if there are many
                    if (
                      pageNum === 1 ||
                      pageNum === Math.ceil(totalCount / 10) ||
                      (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                    ) {
                      return (
                        <button
                          key={pageNum}
                          onClick={() => setCurrentPage(pageNum)}
                          className={`w-8 h-8 rounded-lg text-xs font-bold transition-all ${
                            currentPage === pageNum
                              ? "bg-button text-white shadow-lg shadow-button/20"
                              : "hover:bg-secondary text-secondary-foreground"
                          }`}
                        >
                          {pageNum}
                        </button>
                      );
                    }
                    if (
                      pageNum === currentPage - 2 ||
                      pageNum === currentPage + 2
                    ) {
                      return (
                        <span
                          key={pageNum}
                          className="text-secondary-foreground/30 px-1"
                        >
                          ...
                        </span>
                      );
                    }
                    return null;
                  })}
                </div>

                <button
                  onClick={() => setCurrentPage((prev) => prev + 1)}
                  disabled={!hasNext || loading}
                  className="px-3 py-1.5 rounded-lg border border-border bg-card hover:bg-secondary disabled:opacity-30 text-xs font-bold transition-all"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </div>
      </div>

      {/* Detail Modal */}
      {selectedItem && (
        <FeedbackDetailModal
          item={selectedItem}
          onClose={() => setSelectedItem(null)}
          onUpdate={fetchFeedbacks}
        />
      )}
    </SuperAdminLayout>
  );
}
