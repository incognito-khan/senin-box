"use client";

import React, { useState, useEffect } from "react";
import {
  ShieldCheck,
  Search,
  Filter,
  Download,
  Calendar,
  User,
  Activity,
  History,
  FileText,
  ChevronRight,
  MoreVertical,
  ArrowUpRight,
  Database,
  Users,
  Clock,
  ExternalLink,
} from "lucide-react";
import Link from "next/link";
import { superAdminService } from "@/lib/superAdminService";
import SuperAdminLayout from "@/components/layout/super_admin/layout";

export default function AuditLogsPage() {
  const [logs, setLogs] = useState([]);
  const [totalLogs, setTotalLogs] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [debouncedSearch, setDebouncedSearch] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [actionFilter, setActionFilter] = useState("");
  const [isChangingPage, setIsChangingPage] = useState(false);
  const [selectedLog, setSelectedLog] = useState(null);
  const itemsPerPage = 5;

  // Debounce search query
  useEffect(() => {
    const timer = setTimeout(() => {
      setDebouncedSearch(searchQuery);
    }, 500);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  // Reset to first page when filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [debouncedSearch, actionFilter]);

  // Fetch Logs
  useEffect(() => {
    const fetchLogs = async () => {
      try {
        setLoading(true);
        const data = await superAdminService.getAuditLogs(debouncedSearch, currentPage, actionFilter);
        setLogs(data.results || []);
        setTotalLogs(data.count || 0);
      } catch (err) {
        console.error("Failed to fetch audit logs:", err);
      } finally {
        setLoading(false);
      }
    };
    fetchLogs();
  }, [debouncedSearch, currentPage, actionFilter]);

  const totalPages = Math.ceil(totalLogs / itemsPerPage);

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

  const getActionColor = (action) => {
    if (action.includes("SUSPEND")) return "text-red-400 bg-red-400/10 border-red-400/20";
    if (action.includes("ACTIVATE")) return "text-emerald-400 bg-emerald-400/10 border-emerald-400/20";
    if (action.includes("EXPORT")) return "text-blue-400 bg-blue-400/10 border-blue-400/20";
    return "text-amber-400 bg-amber-400/10 border-amber-400/20";
  };

  const formatActionName = (action) => {
    return action.split('_').map(word => word.charAt(0) + word.slice(1).toLowerCase()).join(' ');
  };

  return (
    <SuperAdminLayout>
      <main className="max-w-[1440px] mx-auto px-6 pt-32 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        {/* Page Header */}
        <section className="mb-12 flex flex-col md:flex-row md:items-end justify-between gap-6">
          <div>
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-button/10 border border-button/20 text-button text-xs font-medium mb-4">
              <History size={14} className="animate-pulse" />
              Security & Audit System
            </div>
            <h2 className="text-4xl font-bold text-foreground tracking-tight">
              Audit Logs
            </h2>
            <p className="text-secondary-foreground/70 mt-2 text-lg">
              Track and monitor all administrative actions across the platform.
            </p>
          </div>
          <div className="flex items-center gap-3">
            <button className="flex items-center gap-2 px-5 py-2.5 bg-secondary/50 hover:bg-secondary border border-border rounded-xl text-sm font-semibold transition-all text-foreground cursor-pointer">
              <Download size={18} />
              Export Report
            </button>
          </div>
        </section>

        {/* Filters & Search */}
        <section className="bg-card border border-border rounded-[3rem] backdrop-blur-sm shadow-sm relative mb-8">
          <div className="p-8 md:p-10 border-b border-border flex flex-col lg:flex-row lg:items-center justify-between gap-6">
            <div className="flex flex-col sm:flex-row items-center gap-4 w-full lg:w-auto">
              <div className="relative w-full sm:w-80">
                <Search
                  className="absolute left-4 top-1/2 -translate-y-1/2 text-secondary-foreground/40"
                  size={18}
                />
                <input
                  type="text"
                  placeholder="Search logs..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  className="w-full bg-secondary/50 border border-border rounded-2xl py-3 pl-12 pr-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all placeholder:text-secondary-foreground/30 text-foreground"
                />
              </div>
              <select
                value={actionFilter}
                onChange={(e) => setActionFilter(e.target.value)}
                className="w-full sm:w-48 bg-secondary/50 border border-border rounded-2xl py-3 px-4 text-sm focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
              >
                <option value="">All Actions</option>
                <option value="SUSPEND_USER">Suspend User</option>
                <option value="ACTIVATE_USER">Activate User</option>
                <option value="EXPORT_USERS_CSV">Export Data</option>
              </select>
            </div>
            <div className="hidden lg:flex items-center gap-4 text-secondary-foreground/40">
              <Clock size={18} />
              <span className="text-sm font-medium">Monitoring Station</span>
            </div>
          </div>

          {/* Table Area */}
          <div
            className={`overflow-x-auto transition-all duration-300 ease-in-out min-h-[480px] ${isChangingPage || loading ? "opacity-50 scale-[0.99] translate-y-1" : "opacity-100 scale-100 translate-y-0"}`}
          >
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-secondary/20">
                  <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                    Timestamp
                  </th>
                  <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                    Administrator
                  </th>
                  <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                    Action
                  </th>
                  <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                    Target
                  </th>
                  <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider">
                    IP Address
                  </th>
                  <th className="px-8 py-6 text-secondary-foreground/60 font-semibold text-xs uppercase tracking-wider text-right">
                    Details
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {logs.length > 0 ? (
                  logs.map((log) => (
                    <tr
                      key={log.id}
                      className="group hover:bg-secondary/5 transition-colors relative"
                    >
                      <td className="px-8 py-5">
                        <div className="flex flex-col">
                          <span className="text-sm font-bold text-foreground">
                            {new Date(log.created_at).toLocaleDateString()}
                          </span>
                          <span className="text-[10px] text-secondary-foreground/60 font-medium tracking-wide">
                            {new Date(log.created_at).toLocaleTimeString()}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-full bg-button/10 flex items-center justify-center font-bold text-button text-xs border border-button/20">
                            {log.user_name?.charAt(0) || "S"}
                          </div>
                          <span className="text-sm font-medium text-foreground">
                            {log.user_name}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-5">
                        <span
                          className={`px-3 py-1 rounded-full text-[10px] font-bold uppercase tracking-wide border ${getActionColor(log.action)}`}
                        >
                          {formatActionName(log.action)}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <span className="text-sm text-secondary-foreground font-medium">
                          {log.target_user_name || "System/Platform"}
                        </span>
                      </td>
                      <td className="px-8 py-5">
                        <div className="flex items-center gap-2">
                          <Activity size={14} className="text-secondary-foreground/40" />
                          <span className="text-sm font-mono text-secondary-foreground/70">
                            {log.ip_address || "Internal"}
                          </span>
                        </div>
                      </td>
                      <td className="px-8 py-5 text-right">
                        <button 
                          onClick={() => setSelectedLog(log)}
                          className="p-2 text-secondary-foreground hover:text-foreground hover:bg-secondary rounded-lg transition-all group/btn cursor-pointer"
                        >
                          <FileText size={18} className="group-hover/btn:scale-110 transition-transform" />
                        </button>
                      </td>
                    </tr>
                  ))
                ) : (
                  <tr>
                    <td
                      colSpan="6"
                      className="px-8 py-20 text-center text-secondary-foreground/50"
                    >
                      <div className="flex flex-col items-center gap-4">
                        <div className="w-16 h-16 rounded-full bg-secondary flex items-center justify-center mb-2">
                          <History size={32} className="opacity-20" />
                        </div>
                        <p className="text-lg font-medium">
                          {loading
                            ? "Loading logs..."
                            : `No audit logs found`}
                        </p>
                      </div>
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>

          {/* Pagination */}
          <div className="p-8 bg-secondary/5 border-t border-border flex flex-col sm:flex-row items-center justify-between gap-6">
            <p className="text-sm text-secondary-foreground/60 font-medium whitespace-nowrap">
              Showing{" "}
              <span className="text-foreground">{logs.length}</span> of{" "}
              <span className="text-foreground">{totalLogs}</span> logs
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

      {/* Log Details Modal */}
      {selectedLog && (
        <div className="fixed inset-0 z-100 flex items-center justify-center p-4 bg-background/80 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="bg-card border border-border w-full max-w-2xl rounded-4xl shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="p-8 border-b border-border flex items-center justify-between bg-secondary/20">
              <div className="flex items-center gap-4">
                <div className={`w-12 h-12 rounded-2xl flex items-center justify-center border ${getActionColor(selectedLog.action)}`}>
                  <FileText size={24} />
                </div>
                <div>
                  <h3 className="text-2xl font-bold text-foreground">Log Details</h3>
                  <p className="text-sm text-secondary-foreground/60">
                    {formatActionName(selectedLog.action)} • {new Date(selectedLog.created_at).toLocaleString()}
                  </p>
                </div>
              </div>
              <button 
                onClick={() => setSelectedLog(null)}
                className="p-2 hover:bg-secondary rounded-full transition-colors cursor-pointer"
              >
                <ChevronRight className="rotate-90 w-6 h-6" />
              </button>
            </div>

            <div className="p-8 space-y-8 max-h-[60vh] overflow-y-auto custom-scrollbar">
              <div className="grid grid-cols-2 gap-8">
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">Administrator</p>
                  <p className="text-sm font-semibold text-foreground">{selectedLog.user_name}</p>
                  <p className="text-xs text-secondary-foreground/60">{selectedLog.user_email}</p>
                </div>
                <div className="space-y-1">
                  <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">IP Address</p>
                  <p className="text-sm font-mono font-semibold text-foreground">{selectedLog.ip_address || "Internal System"}</p>
                </div>
                {selectedLog.target_user_name && (
                  <div className="space-y-1">
                    <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">Target User</p>
                    <p className="text-sm font-semibold text-foreground">{selectedLog.target_user_name}</p>
                    <p className="text-xs text-secondary-foreground/60">{selectedLog.target_user_email}</p>
                  </div>
                )}
              </div>

              <div className="space-y-3">
                <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-widest">Payload Details</p>
                <div className="bg-secondary/30 border border-border rounded-2xl p-6 overflow-x-auto">
                  <pre className="text-xs font-mono text-foreground leading-relaxed">
                    {JSON.stringify(selectedLog.details, null, 2)}
                  </pre>
                </div>
              </div>
            </div>

            <div className="p-8 bg-secondary/10 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-8 py-3 bg-secondary hover:bg-border rounded-xl font-bold text-sm transition-all text-foreground cursor-pointer"
              >
                Close Details
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Footer */}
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
            Security Policy
          </Link>
          <Link
            href="#"
            className="text-xs font-bold text-secondary-foreground/60 hover:text-foreground transition-colors uppercase tracking-widest"
          >
            System Logs
          </Link>
        </div>
        <p className="text-xs font-medium text-secondary-foreground/40">
          © {new Date().getFullYear()} Global Infrastructure Unit
        </p>
      </footer>
    </SuperAdminLayout>
  );
}
