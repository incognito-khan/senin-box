"use client";

import React, { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import {
  AlertCircle,
  CheckCircle2,
  Clock,
  MessageSquare,
  Search,
  Filter,
  RefreshCw,
  ChevronDown,
  ArrowRight,
  Bug,
  Zap,
  Star,
  Phone,
  Smartphone,
  Globe,
  Monitor,
  Tag,
  Layers,
  Cpu,
  Calendar,
  Shield,
  ChevronRight,
} from "lucide-react";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

const CATEGORY_CONFIG = {
  bug: {
    label: "Bug Report",
    icon: Bug,
    color: "text-red-500",
    bg: "bg-red-500/10 border-red-500/20",
  },
  enhancement: {
    label: "Enhancement",
    icon: Zap,
    color: "text-amber-500",
    bg: "bg-amber-500/10 border-amber-500/20",
  },
  feature: {
    label: "Feature Request",
    icon: Star,
    color: "text-purple-500",
    bg: "bg-purple-500/10 border-purple-500/20",
  },
  contact: {
    label: "Contact",
    icon: Phone,
    color: "text-blue-500",
    bg: "bg-blue-500/10 border-blue-500/20",
  },
};

const ENV_CONFIG = {
  mobile: { label: "Mobile App", icon: Smartphone },
  web: { label: "Web App", icon: Globe },
  desktop: { label: "Desktop App", icon: Monitor },
};

const filterLabels = {
  all: { label: "All Feedback Types", icon: Layers, color: "text-teal-600" },
  pending: {
    label: "Awaiting Resolution",
    icon: Clock,
    color: "text-amber-500",
  },
  solved: {
    label: "Successfully Solved",
    icon: CheckCircle2,
    color: "text-emerald-500",
  },
};

const categoryLabels = {
  all: { label: "All Categories", icon: Layers, color: "text-teal-600" },
  bug: { label: "Bug Reports", icon: Bug, color: "text-red-500" },
  enhancement: { label: "Enhancements", icon: Zap, color: "text-amber-500" },
  feature: { label: "Feature Requests", icon: Star, color: "text-purple-500" },
  contact: { label: "Contact Issues", icon: Phone, color: "text-blue-500" },
};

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
function ComplaintsContent() {
  const dispatch = useAppDispatch();
  const [complaints, setComplaints] = useState([]);
  const [stats, setStats] = useState({
    total: 0,
    pending: 0,
    solved: 0,
  });
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filterType, setFilterType] = useState("all");
  const [filterCategory, setFilterCategory] = useState("all");

  // Pagination state
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  useEffect(() => {
    fetchComplaints(currentPage);
  }, [currentPage, filterType, filterCategory]);

  const fetchComplaints = async (page = 1, isRefresh = false) => {
    if (isRefresh) setRefreshing(true);
    else setLoading(true);
    try {
      const backendUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const authToken = localStorage.getItem("authToken");

      const config = { headers: { Authorization: `Token ${authToken}` } };

      // Fetch Stats
      const statsRes = await fetch(`${backendUrl}/feedback/stats/`, config).then(r => r.json());
      setStats({
        total: statsRes.complaint_count || 0,
        pending: statsRes.pending_count || 0,
        solved: statsRes.solved_count || 0,
      });

      let url = `${backendUrl}/feedback/?type=complain&page=${page}`;
      if (filterType !== "all") url += `&status=${filterType}`;
      if (filterCategory !== "all") url += `&category=${filterCategory}`;

      const response = await fetch(url, config).then(r => r.json());

      // Handle paginated response
      setComplaints(response.results || []);
      setTotalCount(response.count || 0);
      setHasNext(!!response.next);
      setHasPrev(!!response.previous);
    } catch (error) {
      console.error("Error fetching complaints:", error);
      dispatch(
        showToast({ message: "Failed to fetch complaints", type: "error" }),
      );
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Section with Decorative Background */}
      <div className="relative overflow-hidden bg-teal-900 rounded-[2.5rem] p-8 sm:p-12 text-white shadow-2xl shadow-teal-900/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-400/10 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/10 rounded-full blur-3xl -ml-20 -mb-20" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-xs font-bold tracking-widest uppercase">
              <Shield className="w-3.5 h-3.5" />
              Support Center
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
              My Complaints
            </h1>
            <p className="text-teal-100/70 max-w-lg text-lg">
              Manage your reports and track our progress in resolving your
              concerns.
            </p>
          </div>
          <button
            onClick={() => fetchComplaints(currentPage, true)}
            disabled={refreshing}
            className="flex items-center gap-3 px-8 py-4 bg-white text-teal-900 hover:bg-teal-50 rounded-2xl font-bold transition-all shadow-xl hover:scale-105 active:scale-95 group shrink-0"
          >
            <RefreshCw
              className={`w-5 h-5 ${refreshing ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`}
            />
            {refreshing ? "Refreshing..." : "Refresh Status"}
          </button>
        </div>
      </div>

      {/* Stats & Controls Section */}
      <div className="flex flex-col lg:flex-row gap-6">
        <div className="flex-1 grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-6 flex items-center gap-5 group hover:border-teal-500/30 transition-all">
            <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-teal-500 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-teal-500/20 group-hover:scale-110 transition-transform">
              <MessageSquare className="w-6 h-6" />
            </div>
            <div>
              <p className="text-3xl font-black text-foreground">
                {stats.total || 0}
              </p>
              <p className="text-xs uppercase tracking-wider text-secondary-foreground/40 font-bold">
                Total Reports
              </p>
            </div>
          </div>

          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-6 flex items-center gap-5 group hover:border-amber-500/30 transition-all">
            <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-amber-500 to-orange-400 flex items-center justify-center text-white shadow-lg shadow-amber-500/20 group-hover:scale-110 transition-transform">
              <Clock className="w-6 h-6" />
            </div>
            <div>
              <p className="text-3xl font-black text-foreground">
                {stats.pending || 0}
              </p>
              <p className="text-xs uppercase tracking-wider text-secondary-foreground/40 font-bold">
                Pending
              </p>
            </div>
          </div>

          <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-6 flex items-center gap-5 group hover:border-emerald-500/30 transition-all">
            <div className="w-14 h-14 rounded-2xl bg-linear-to-br from-emerald-500 to-green-400 flex items-center justify-center text-white shadow-lg shadow-emerald-500/20 group-hover:scale-110 transition-transform">
              <CheckCircle2 className="w-6 h-6" />
            </div>
            <div>
              <p className="text-3xl font-black text-foreground">
                {stats.solved || 0}
              </p>
              <p className="text-xs uppercase tracking-wider text-secondary-foreground/40 font-bold">
                Resolved
              </p>
            </div>
          </div>
        </div>

        <div className="flex flex-wrap gap-4 items-center">
          {/* Status Filter */}
          <div className="relative min-w-[240px]">
            <Select
              value={filterType}
              onValueChange={(value) => {
                setFilterType(value);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full h-auto pl-6 pr-8 py-4 bg-card/40 backdrop-blur-xl border border-border/50 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-teal-500/20 text-foreground transition-all hover:border-teal-500/40 hover:shadow-lg hover:shadow-teal-500/5 flex items-center justify-between group">
                <SelectValue placeholder="Status" />
              </SelectTrigger>
              <SelectContent className="rounded-3xl bg-card/95 backdrop-blur-2xl border border-border/50 shadow-2xl p-2 animate-in zoom-in-95 duration-200">
                {Object.entries(filterLabels).map(
                  ([key, { label, icon: Icon, color }]) => (
                    <SelectItem
                      key={key}
                      value={key}
                      className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all focus:bg-teal-500/10 focus:text-teal-600 ${
                        filterType === key
                          ? "bg-teal-500/10 text-teal-600 font-black"
                          : "text-foreground/70"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${color}`} />
                        <span className="text-sm font-bold">{label}</span>
                      </div>
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>

          {/* Category Filter */}
          <div className="relative min-w-[240px]">
            <Select
              value={filterCategory}
              onValueChange={(value) => {
                setFilterCategory(value);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full h-auto pl-6 pr-8 py-4 bg-card/40 backdrop-blur-xl border border-border/50 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-teal-500/20 text-foreground transition-all hover:border-teal-500/40 hover:shadow-lg hover:shadow-teal-500/5 flex items-center justify-between group">
                <SelectValue placeholder="Category" />
              </SelectTrigger>
              <SelectContent className="rounded-3xl bg-card/95 backdrop-blur-2xl border border-border/50 shadow-2xl p-2 animate-in zoom-in-95 duration-200">
                {Object.entries(categoryLabels).map(
                  ([key, { label, icon: Icon, color }]) => (
                    <SelectItem
                      key={key}
                      value={key}
                      className={`flex items-center gap-3 p-4 rounded-2xl cursor-pointer transition-all focus:bg-teal-500/10 focus:text-teal-600 ${
                        filterCategory === key
                          ? "bg-teal-500/10 text-teal-600 font-black"
                          : "text-foreground/70"
                      }`}
                    >
                      <div className="flex items-center gap-3">
                        <Icon className={`w-4 h-4 ${color}`} />
                        <span className="text-sm font-bold">{label}</span>
                      </div>
                    </SelectItem>
                  ),
                )}
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Complaints List Container */}
      <div className="space-y-6">
        {loading ? (
          <div className="py-32 flex flex-col items-center justify-center gap-6 bg-card/30 backdrop-blur-md border border-border/50 rounded-[3rem]">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-teal-500/20 border-t-teal-500 rounded-full animate-spin" />
              <Search className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-teal-500 animate-pulse" />
            </div>
            <p className="text-lg font-bold text-foreground/70 tracking-tight">
              Accessing Secure Records...
            </p>
          </div>
        ) : complaints.length === 0 ? (
          <div className="py-32 flex flex-col items-center justify-center text-center gap-6 bg-card/30 backdrop-blur-md border border-border/50 rounded-[3rem]">
            <div className="w-24 h-24 bg-secondary/50 rounded-[2rem] flex items-center justify-center shadow-inner">
              <AlertCircle className="w-12 h-12 text-secondary-foreground/20" />
            </div>
            <div className="space-y-2">
              <p className="text-2xl font-black text-foreground">
                No records found
              </p>
              <p className="text-secondary-foreground/50 max-w-md mx-auto font-medium">
                {filterType !== "all"
                  ? "We couldn't find any complaints matching your current filter selection."
                  : "You haven't submitted any complaints yet. We're here to help if you encounter issues!"}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 gap-6">
            {complaints.map((item) => {
              const catConf = CATEGORY_CONFIG[item.category];
              const envConf = ENV_CONFIG[item.environment];
              const isSolved = item.status === "solved";

              return (
                <div
                  key={item.id}
                  className="group relative bg-card/40 backdrop-blur-xl border border-border/50 rounded-[2.5rem] overflow-hidden hover:border-teal-500/40 transition-all duration-500 hover:shadow-2xl hover:shadow-teal-500/5 hover:-translate-y-1"
                >
                  <div
                    className={`absolute left-0 top-0 bottom-0 w-2 ${isSolved ? "bg-linear-to-b from-emerald-400 to-teal-500" : "bg-linear-to-b from-amber-400 to-orange-500"}`}
                  />

                  <div className="p-8 sm:p-10">
                    <div className="flex flex-col lg:flex-row gap-10">
                      <div className="flex-1 space-y-6">
                        <div className="flex flex-wrap items-center gap-4">
                          {catConf ? (
                            <div
                              className={`flex items-center gap-2.5 px-4 py-2 rounded-2xl text-xs font-black border ${catConf.bg} ${catConf.color} shadow-sm uppercase tracking-tighter`}
                            >
                              <catConf.icon className="w-4 h-4" />
                              {catConf.label}
                            </div>
                          ) : (
                            <div className="flex items-center gap-2.5 px-4 py-2 rounded-2xl text-xs font-black bg-secondary/50 border border-border text-foreground/60 shadow-sm uppercase tracking-tighter">
                              <AlertCircle className="w-4 h-4" />
                              General
                            </div>
                          )}

                          <div className="h-4 w-px bg-border/50" />

                          <span className="text-[10px] text-secondary-foreground/30 font-black uppercase tracking-[0.2em]">
                            Ticket #{item.id}
                          </span>
                        </div>

                        <div className="relative">
                          <div className="absolute left-0 top-0 bottom-0 w-1 bg-linear-to-b from-teal-500/50 to-transparent rounded-full" />
                          <p className="pl-8 text-lg text-foreground/90 font-medium leading-relaxed italic">
                            "{item.message}"
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-8 pt-4 border-t border-border/30">
                          <div className="flex items-center gap-3 text-sm font-bold text-secondary-foreground/50">
                            <Calendar className="w-4 h-4 text-teal-600" />
                            {formatDate(item.created_at)}
                          </div>
                          {envConf && (
                            <div className="flex items-center gap-3 text-sm font-bold text-secondary-foreground/50">
                              <envConf.icon className="w-4 h-4 text-teal-600" />
                              <span className="capitalize">
                                {envConf.label}
                              </span>
                              {item.platform && (
                                <span className="bg-secondary/40 px-2 py-0.5 rounded text-[10px] uppercase">
                                  {item.platform}
                                </span>
                              )}
                            </div>
                          )}
                        </div>
                      </div>

                      <div className="flex flex-row lg:flex-col items-center lg:items-end justify-between lg:justify-center gap-6 min-w-[200px]">
                        {isSolved ? (
                          <div className="flex flex-col items-end gap-3 group/status">
                            <div className="flex items-center gap-3 px-6 py-3 rounded-[1.5rem] bg-emerald-500/10 border border-emerald-500/20 text-emerald-500 shadow-lg shadow-emerald-500/5">
                              <CheckCircle2 className="w-5 h-5" />
                              <span className="text-sm font-black uppercase tracking-widest">
                                Resolved
                              </span>
                            </div>
                            <p className="text-[10px] text-emerald-500/40 font-black uppercase pr-2">
                              System Optimized
                            </p>
                          </div>
                        ) : (
                          <div className="flex flex-col items-end gap-3">
                            <div className="flex items-center gap-3 px-6 py-3 rounded-[1.5rem] bg-amber-500/10 border border-amber-500/20 text-amber-500 shadow-lg shadow-amber-500/5 animate-pulse">
                              <Clock className="w-5 h-5" />
                              <span className="text-sm font-black uppercase tracking-widest">
                                In Review
                              </span>
                            </div>
                            <p className="text-[10px] text-amber-500/40 font-black uppercase pr-2">
                              Priority Queue
                            </p>
                          </div>
                        )}

                        <div className="hidden lg:block">
                          <div className="w-10 h-10 rounded-full border border-border/50 flex items-center justify-center text-secondary-foreground/30 group-hover:text-teal-500 group-hover:border-teal-500/30 transition-all">
                            <ChevronRight className="w-5 h-5" />
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Pagination Controls */}
      {!loading && complaints.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-6 border-t border-border/30">
          <p className="text-sm font-bold text-secondary-foreground/40 order-2 sm:order-1">
            Displaying{" "}
            <span className="text-foreground">{complaints.length}</span> of{" "}
            <span className="text-foreground">{totalCount}</span> secure records
          </p>

          <div className="flex items-center gap-3 order-1 sm:order-2">
            <button
              onClick={() => setCurrentPage((prev) => Math.max(1, prev - 1))}
              disabled={!hasPrev || loading}
              className="px-6 py-3 rounded-2xl border border-border/50 bg-card/50 hover:bg-teal-500 hover:text-white disabled:opacity-20 disabled:hover:bg-card/50 disabled:hover:text-inherit text-xs font-black transition-all shadow-sm uppercase tracking-widest"
            >
              Previous
            </button>

            <div className="flex items-center gap-1.5">
              {[...Array(Math.ceil(totalCount / 10))].map((_, i) => {
                const pageNum = i + 1;
                if (
                  pageNum === 1 ||
                  pageNum === Math.ceil(totalCount / 10) ||
                  (pageNum >= currentPage - 1 && pageNum <= currentPage + 1)
                ) {
                  return (
                    <button
                      key={pageNum}
                      onClick={() => setCurrentPage(pageNum)}
                      className={`w-10 h-10 rounded-xl text-xs font-black transition-all ${
                        currentPage === pageNum
                          ? "bg-teal-600 text-white shadow-xl shadow-teal-600/20 scale-110"
                          : "hover:bg-teal-600/10 text-secondary-foreground/60"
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
                    <span key={pageNum} className="text-border px-1 font-black">
                      ···
                    </span>
                  );
                }
                return null;
              })}
            </div>

            <button
              onClick={() => setCurrentPage((prev) => prev + 1)}
              disabled={!hasNext || loading}
              className="px-6 py-3 rounded-2xl border border-border/50 bg-card/50 hover:bg-teal-600 hover:text-white disabled:opacity-20 disabled:hover:bg-card/50 disabled:hover:text-inherit text-xs font-black transition-all shadow-sm uppercase tracking-widest"
            >
              Next
            </button>
          </div>
        </div>
      )}

      {/* CTA Footer Card */}
      <div className="group relative bg-linear-to-br from-teal-600 to-teal-800 rounded-[3rem] p-8 sm:p-12 text-white overflow-hidden shadow-2xl shadow-teal-600/20 transition-all hover:scale-[1.01]">
        <div className="absolute top-0 right-0 w-96 h-96 bg-white/5 rounded-full blur-3xl -mr-32 -mt-32 transition-transform group-hover:scale-125 duration-700" />
        <div className="absolute bottom-0 left-0 w-64 h-64 bg-teal-400/10 rounded-full blur-2xl -ml-20 -mb-20" />

        <div className="relative z-10 flex flex-col md:flex-row items-center justify-between gap-10">
          <div className="flex items-center gap-8">
            <div className="w-20 h-20 rounded-[1.5rem] bg-white/10 backdrop-blur-xl border border-white/20 flex items-center justify-center text-white shadow-inner shrink-0 group-hover:rotate-12 transition-transform duration-500">
              <Zap className="w-10 h-10" />
            </div>
            <div className="space-y-2">
              <h3 className="text-2xl sm:text-3xl font-black tracking-tight">
                Facing a technical issue?
              </h3>
              <p className="text-teal-50/70 text-base sm:text-lg font-medium max-w-md leading-relaxed">
                Our support engineers prioritize your security and efficiency.
                Most issues are resolved within 48 hours.
              </p>
            </div>
          </div>
          <a
            href="/Senin-Box"
            className="inline-flex items-center gap-3 px-10 py-5 bg-white text-teal-900 rounded-[2rem] font-black text-sm uppercase tracking-widest transition-all shadow-xl hover:bg-teal-50 hover:shadow-white/10 active:scale-95 group shrink-0"
          >
            Report New Issue
            <ArrowRight className="w-5 h-5 group-hover:translate-x-2 transition-transform duration-300" />
          </a>
        </div>
      </div>
    </div>
  );
}

export default function ComplaintsPage() {
  return (
    <ProtectedRoute>
      <ComplaintsContent />
    </ProtectedRoute>
  );
}
