"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { contactService } from "@/lib/contactService";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import {
  BookUser,
  Plus,
  Search,
  RefreshCw,
  Mail,
  Phone,
  Building2,
  StickyNote,
  Trash2,
  Pencil,
  User,
  Users,
  Link2,
  X,
  ChevronRight,
  Sparkles,
} from "lucide-react";

const formatDate = (dateString) => {
  if (!dateString) return "—";
  const d = new Date(dateString);
  return d.toLocaleDateString("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
  });
};

function ContactsContent() {
  const dispatch = useAppDispatch();

  // State
  const [contacts, setContacts] = useState([]);
  const [stats, setStats] = useState({ total_contacts: 0, linked_contacts: 0, google_connected: false, outlook_connected: false });
  const [googleSyncing, setGoogleSyncing] = useState(false);
  const [googleDisconnecting, setGoogleDisconnecting] = useState(false);
  const [disconnectDialogOpen, setDisconnectDialogOpen] = useState(false);
  const [outlookSyncing, setOutlookSyncing] = useState(false);
  const [outlookDisconnecting, setOutlookDisconnecting] = useState(false);
  const [outlookDisconnectDialogOpen, setOutlookDisconnectDialogOpen] = useState(false);

  const handleConnectGoogle = async () => {
    try {
      const data = await contactService.getGoogleAuthUrl();
      if (data.auth_url) {
        window.location.href = data.auth_url;
      } else {
        dispatch(
          showToast({ message: "Google auth URL was not returned from server", type: "error" })
        );
      }
    } catch (error) {
      console.error("Error connecting Google:", error);
      dispatch(
        showToast({ message: error.message || "Failed to initiate Google OAuth flow", type: "error" })
      );
    }
  };

  const handleSyncGoogle = async () => {
    setGoogleSyncing(true);
    try {
      const data = await contactService.syncGoogle();
      dispatch(
        showToast({ message: data.message || "Google contacts synced successfully!", type: "success" })
      );
      fetchContacts(currentPage, true);
    } catch (error) {
      console.error("Error syncing Google contacts:", error);
      dispatch(
        showToast({ message: error.message || "Failed to sync Google contacts", type: "error" })
      );
    } finally {
      setGoogleSyncing(false);
    }
  };

  const handleDisconnectGoogle = () => {
    setDisconnectDialogOpen(true);
  };

  const confirmDisconnectGoogle = async () => {
    setDisconnectDialogOpen(false);
    setGoogleDisconnecting(true);
    try {
      const data = await contactService.disconnectGoogle();
      dispatch(
        showToast({ message: data.message || "Google account disconnected", type: "success" })
      );
      fetchContacts(currentPage, true);
    } catch (error) {
      console.error("Error disconnecting Google:", error);
      dispatch(
        showToast({ message: error.message || "Failed to disconnect Google account", type: "error" })
      );
    } finally {
      setGoogleDisconnecting(false);
    }
  };

  const handleConnectOutlook = async () => {
    try {
      const data = await contactService.getOutlookAuthUrl();
      if (data.auth_url) {
        window.location.href = data.auth_url;
      } else {
        dispatch(
          showToast({ message: "Outlook auth URL was not returned from server", type: "error" })
        );
      }
    } catch (error) {
      console.error("Error connecting Outlook:", error);
      dispatch(
        showToast({ message: error.message || "Failed to initiate Outlook OAuth flow", type: "error" })
      );
    }
  };

  const handleSyncOutlook = async () => {
    setOutlookSyncing(true);
    try {
      const data = await contactService.syncOutlook();
      dispatch(
        showToast({ message: data.message || "Outlook contacts synced successfully!", type: "success" })
      );
      fetchContacts(currentPage, true);
    } catch (error) {
      console.error("Error syncing Outlook contacts:", error);
      dispatch(
        showToast({ message: error.message || "Failed to sync Outlook contacts", type: "error" })
      );
    } finally {
      setOutlookSyncing(false);
    }
  };

  const handleDisconnectOutlook = () => {
    setOutlookDisconnectDialogOpen(true);
  };

  const confirmDisconnectOutlook = async () => {
    setOutlookDisconnectDialogOpen(false);
    setOutlookDisconnecting(true);
    try {
      const data = await contactService.disconnectOutlook();
      dispatch(
        showToast({ message: data.message || "Outlook account disconnected", type: "success" })
      );
      fetchContacts(currentPage, true);
    } catch (error) {
      console.error("Error disconnecting Outlook:", error);
      dispatch(
        showToast({ message: error.message || "Failed to disconnect Outlook account", type: "error" })
      );
    } finally {
      setOutlookDisconnecting(false);
    }
  };

  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const [providerFilter, setProviderFilter] = useState("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasNext, setHasNext] = useState(false);
  const [hasPrev, setHasPrev] = useState(false);

  // Modal state
  const [formOpen, setFormOpen] = useState(false);
  const [deleteDialogOpen, setDeleteDialogOpen] = useState(false);
  const [contactToDelete, setContactToDelete] = useState(null);
  const [editingContact, setEditingContact] = useState(null);
  const [saving, setSaving] = useState(false);
  const [selectedContact, setSelectedContact] = useState(null);

  // Form state
  const [formData, setFormData] = useState({
    full_name: "",
    email: "",
    notes: "",
    phone_numbers: [{ number: "", label: "Mobile" }],
  });

  const fetchContacts = useCallback(
    async (page = 1, isRefresh = false) => {
      if (isRefresh) setRefreshing(true);
      else setLoading(true);
      try {
        const data = await contactService.getContacts(searchQuery, statusFilter, providerFilter, page);
        setContacts(data.results || []);
        setTotalCount(data.count || 0);
        setHasNext(!!data.next);
        setHasPrev(!!data.previous);

        const statsData = await contactService.getStats();
        setStats(statsData);
      } catch (error) {
        console.error("Error fetching contacts:", error);
        dispatch(
          showToast({ message: "Failed to fetch contacts", type: "error" })
        );
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [searchQuery, statusFilter, providerFilter, dispatch]
  );

  useEffect(() => {
    fetchContacts(currentPage);
  }, [currentPage, statusFilter, providerFilter, fetchContacts]);

  useEffect(() => {
    const timer = setTimeout(() => {
      setCurrentPage(1);
      fetchContacts(1);
    }, 400);
    return () => clearTimeout(timer);
  }, [searchQuery]);

  const openCreateForm = () => {
    setEditingContact(null);
    setFormData({
      full_name: "",
      email: "",
      notes: "",
      phone_numbers: [{ number: "", label: "Mobile" }],
    });
    setFormOpen(true);
  };

  const openEditForm = (contact) => {
    setEditingContact(contact);
    setFormData({
      full_name: contact.full_name,
      email: contact.email,
      notes: contact.notes || "",
      phone_numbers:
        contact.phone_numbers?.length > 0
          ? contact.phone_numbers.map((p) => ({
              number: p.number,
              label: p.label,
            }))
          : [{ number: "", label: "Mobile" }],
    });
    setFormOpen(true);
    setSelectedContact(null);
  };

  const handleSave = async () => {
    if (!formData.full_name.trim() || !formData.email.trim()) {
      dispatch(
        showToast({
          message: "Full Name and Email are required",
          type: "error",
        })
      );
      return;
    }
    setSaving(true);
    try {
      const payload = {
        ...formData,
        phone_numbers: formData.phone_numbers.filter((p) => p.number.trim()),
      };

      if (editingContact) {
        await contactService.updateContact(editingContact.id, payload);
        dispatch(
          showToast({ message: "Contact updated successfully", type: "success" })
        );
      } else {
        await contactService.createContact(payload);
        dispatch(
          showToast({ message: "Contact created successfully", type: "success" })
        );
      }
      setFormOpen(false);
      fetchContacts(currentPage, true);
    } catch (error) {
      const msg =
        error?.email?.[0] ||
        error?.message ||
        error?.detail ||
        "Failed to save contact";
      dispatch(showToast({ message: msg, type: "error" }));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!contactToDelete) return;
    try {
      await contactService.deleteContact(contactToDelete.id);
      dispatch(
        showToast({ message: "Contact deleted", type: "success" })
      );
      setDeleteDialogOpen(false);
      setContactToDelete(null);
      setSelectedContact(null);
      fetchContacts(currentPage, true);
    } catch (error) {
      dispatch(
        showToast({ message: "Failed to delete contact", type: "error" })
      );
    }
  };

  const addPhoneField = () => {
    setFormData((prev) => ({
      ...prev,
      phone_numbers: [...prev.phone_numbers, { number: "", label: "Mobile" }],
    }));
  };

  const removePhoneField = (index) => {
    setFormData((prev) => ({
      ...prev,
      phone_numbers: prev.phone_numbers.filter((_, i) => i !== index),
    }));
  };

  const updatePhone = (index, field, value) => {
    setFormData((prev) => ({
      ...prev,
      phone_numbers: prev.phone_numbers.map((p, i) =>
        i === index ? { ...p, [field]: value } : p
      ),
    }));
  };

  // Generate avatar color from name
  const getAvatarColor = (name) => {
    const colors = [
      "from-teal-500 to-emerald-400",
      "from-blue-500 to-indigo-400",
      "from-purple-500 to-pink-400",
      "from-amber-500 to-orange-400",
      "from-rose-500 to-red-400",
      "from-cyan-500 to-teal-400",
    ];
    let hash = 0;
    for (let i = 0; i < (name || "").length; i++) {
      hash = name.charCodeAt(i) + ((hash << 5) - hash);
    }
    return colors[Math.abs(hash) % colors.length];
  };

  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  return (
    <div className="max-w-6xl mx-auto px-4 py-8 sm:py-12 space-y-10 animate-in fade-in slide-in-from-bottom-4 duration-700">
      {/* Header Section */}
      <div className="relative overflow-hidden bg-teal-900 rounded-[2.5rem] p-8 sm:p-12 text-white shadow-2xl shadow-teal-900/20">
        <div className="absolute top-0 right-0 w-64 h-64 bg-teal-400/10 rounded-full blur-3xl -mr-20 -mt-20" />
        <div className="absolute bottom-0 left-0 w-48 h-48 bg-blue-400/10 rounded-full blur-3xl -ml-20 -mb-20" />

        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-white/10 backdrop-blur-md border border-white/10 text-xs font-bold tracking-widest uppercase">
              <BookUser className="w-3.5 h-3.5" />
              Address Book
            </div>
            <h1 className="text-4xl sm:text-5xl font-extrabold tracking-tight">
              My Contacts
            </h1>
            <p className="text-teal-100/70 max-w-lg text-lg">
              Manage your personal and professional contacts all in one place.
            </p>
          </div>
          <div className="flex gap-3 shrink-0">
            <button
              onClick={() => fetchContacts(currentPage, true)}
              disabled={refreshing}
              className="flex items-center gap-3 px-6 py-4 bg-white/10 backdrop-blur-md border border-white/20 text-white hover:bg-white/20 rounded-2xl font-bold transition-all group"
            >
              <RefreshCw
                className={`w-5 h-5 ${refreshing ? "animate-spin" : "group-hover:rotate-180 transition-transform duration-500"}`}
              />
              <span className="hidden sm:inline">
                {refreshing ? "Refreshing..." : "Refresh"}
              </span>
            </button>
            <button
              onClick={openCreateForm}
              className="flex items-center gap-3 px-8 py-4 bg-white text-teal-900 hover:bg-teal-50 rounded-2xl font-bold transition-all shadow-xl hover:scale-105 active:scale-95 group"
            >
              <Plus className="w-5 h-5" />
              Add Contact
            </button>
          </div>
        </div>
      </div>

      {/* Stats Cards Section */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
        <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-5 flex items-center gap-4 group hover:border-teal-500/30 transition-all">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-teal-500 to-emerald-400 flex items-center justify-center text-white shadow-lg shadow-teal-500/20 group-hover:scale-110 transition-transform shrink-0">
            <Users className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-black text-foreground truncate">
              {stats.total_contacts || 0}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-secondary-foreground/40 font-bold truncate">
              Total Contacts
            </p>
          </div>
        </div>

        <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-5 flex items-center gap-4 group hover:border-blue-500/30 transition-all">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-blue-500 to-indigo-400 flex items-center justify-center text-white shadow-lg shadow-blue-500/20 group-hover:scale-110 transition-transform shrink-0">
            <Link2 className="w-5 h-5" />
          </div>
          <div className="min-w-0 flex-1">
            <p className="text-2xl font-black text-foreground truncate">
              {stats.linked_contacts || 0}
            </p>
            <p className="text-[10px] uppercase tracking-wider text-secondary-foreground/40 font-bold truncate">
              Linked Users
            </p>
          </div>
        </div>

        {/* Google Contacts Card */}
        <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-5 flex items-center justify-between gap-3 group hover:border-red-500/30 transition-all">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-110 shrink-0 ${
              stats.google_connected 
                ? "bg-gradient-to-br from-red-500 via-yellow-500 to-green-500 shadow-red-500/20" 
                : "bg-gradient-to-br from-secondary-foreground/20 to-secondary-foreground/10 shadow-black/5"
            }`}>
              <svg className="w-5 h-5 text-white" viewBox="0 0 24 24">
                <path
                  fill="currentColor"
                  d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.275 4.114-3.488 0-6.314-2.825-6.314-6.313 0-3.488 2.826-6.314 6.314-6.314 1.582 0 3.018.583 4.133 1.542l3.075-3.076C18.995 2.213 15.836 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c6.478 0 11.753-5.275 11.753-11.753 0-.793-.075-1.564-.216-2.314l-11.533-.128z"
                />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm sm:text-base font-black text-foreground truncate" title="Google Contacts">
                Google Contacts
              </p>
              <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-wider truncate">
                {stats.google_connected ? "Connected" : "Not Linked"}
              </p>
            </div>
          </div>

          <div className="flex gap-1.5 shrink-0">
            {stats.google_connected ? (
              <>
                <button
                  onClick={handleSyncGoogle}
                  disabled={googleSyncing}
                  title="Sync Google Contacts"
                  className="p-2 bg-teal-500/10 text-teal-500 hover:bg-teal-500 hover:text-white rounded-xl font-bold transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${googleSyncing ? "animate-spin" : ""}`} />
                </button>
                <button
                  onClick={handleDisconnectGoogle}
                  disabled={googleDisconnecting}
                  title="Disconnect Google Contacts"
                  className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl font-bold transition-all disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={handleConnectGoogle}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95"
              >
                Link
              </button>
            )}
          </div>
        </div>

        {/* Outlook Contacts Card */}
        <div className="bg-card/50 backdrop-blur-sm border border-border/50 rounded-3xl p-5 flex items-center justify-between gap-3 group hover:border-blue-500/30 transition-all">
          <div className="flex items-center gap-3 min-w-0 flex-1">
            <div className={`w-12 h-12 rounded-2xl flex items-center justify-center text-white shadow-lg transition-transform group-hover:scale-110 shrink-0 ${
              stats.outlook_connected 
                ? "bg-gradient-to-br from-blue-600 to-blue-500 shadow-blue-600/20" 
                : "bg-gradient-to-br from-secondary-foreground/20 to-secondary-foreground/10 shadow-black/5"
            }`}>
              <svg className="w-6 h-6 text-white" viewBox="0 0 23 23" fill="currentColor">
                <rect x="0" y="0" width="10.5" height="10.5" />
                <rect x="11.5" y="0" width="10.5" height="10.5" />
                <rect x="0" y="11.5" width="10.5" height="10.5" />
                <rect x="11.5" y="11.5" width="10.5" height="10.5" />
              </svg>
            </div>
            <div className="min-w-0 flex-1">
              <p className="text-sm sm:text-base font-black text-foreground truncate" title="Outlook Contacts">
                Outlook Contacts
              </p>
              <p className="text-[10px] font-bold text-secondary-foreground/40 uppercase tracking-wider truncate">
                {stats.outlook_connected ? "Connected" : "Not Linked"}
              </p>
            </div>
          </div>

          <div className="flex gap-1.5 shrink-0">
            {stats.outlook_connected ? (
              <>
                <button
                  onClick={handleSyncOutlook}
                  disabled={outlookSyncing}
                  title="Sync Outlook Contacts"
                  className="p-2 bg-teal-500/10 text-teal-500 hover:bg-teal-500 hover:text-white rounded-xl font-bold transition-all disabled:opacity-50"
                >
                  <RefreshCw className={`w-4 h-4 ${outlookSyncing ? "animate-spin" : ""}`} />
                </button>
                <button
                  onClick={handleDisconnectOutlook}
                  disabled={outlookDisconnecting}
                  title="Disconnect Outlook Contacts"
                  className="p-2 bg-red-500/10 text-red-500 hover:bg-red-500 hover:text-white rounded-xl font-bold transition-all disabled:opacity-50"
                >
                  <X className="w-4 h-4" />
                </button>
              </>
            ) : (
              <button
                onClick={handleConnectOutlook}
                className="px-3 py-1.5 bg-teal-600 hover:bg-teal-700 text-white rounded-xl text-xs font-bold transition-all shadow-md active:scale-95"
              >
                Link
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Search & Filter Section */}
      <div className="flex flex-col sm:flex-row gap-4 items-center justify-between w-full">
        <div className="relative w-full sm:max-w-md">
          <Search className="absolute left-5 top-1/2 -translate-y-1/2 w-5 h-5 text-secondary-foreground/30" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search by name or email..."
            className="w-full h-full pl-14 pr-6 py-4 bg-card/40 backdrop-blur-xl border border-border/50 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-teal-500/20 text-foreground transition-all hover:border-teal-500/40 hover:shadow-lg hover:shadow-teal-500/5 placeholder:text-secondary-foreground/30 outline-none"
          />
        </div>

        <div className="flex flex-col sm:flex-row gap-3 w-full sm:w-auto shrink-0">
          {/* Link Status Filter */}
          <div className="relative w-full sm:w-[200px]">
            <Select
              value={statusFilter}
              onValueChange={(value) => {
                setStatusFilter(value);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full h-full pl-4 pr-4 py-4 bg-card/40 backdrop-blur-xl border border-border/50 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-teal-500/20 text-foreground transition-all hover:border-teal-500/40 hover:shadow-lg hover:shadow-teal-500/5">
                <div className="flex items-center gap-2 min-w-0">
                  {statusFilter === "linked" ? (
                    <Link2 className="w-4 h-4 text-blue-500 shrink-0" />
                  ) : statusFilter === "unlinked" ? (
                    <User className="w-4 h-4 text-secondary-foreground/50 shrink-0" />
                  ) : (
                    <Users className="w-4 h-4 text-teal-600 shrink-0" />
                  )}
                  <span className="truncate">
                    {statusFilter === "linked" ? "Linked Users" : statusFilter === "unlinked" ? "Unlinked Only" : "All Link Status"}
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-3xl bg-card/95 backdrop-blur-2xl border border-border/50 shadow-2xl p-2 animate-in zoom-in-95 duration-200">
                <SelectItem value="all" className="p-4 rounded-2xl cursor-pointer text-sm font-bold focus:bg-teal-500/10 focus:text-teal-600">
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-teal-600" />
                    All Link Status
                  </div>
                </SelectItem>
                <SelectItem value="linked" className="p-4 rounded-2xl cursor-pointer text-sm font-bold focus:bg-teal-500/10 focus:text-teal-600">
                  <div className="flex items-center gap-3">
                    <Link2 className="w-4 h-4 text-blue-500" />
                    Linked Users
                  </div>
                </SelectItem>
                <SelectItem value="unlinked" className="p-4 rounded-2xl cursor-pointer text-sm font-bold focus:bg-teal-500/10 focus:text-teal-600">
                  <div className="flex items-center gap-3">
                    <User className="w-4 h-4 text-secondary-foreground/50" />
                    Unlinked Only
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>

          {/* Source / Provider Filter */}
          <div className="relative w-full sm:w-[200px]">
            <Select
              value={providerFilter}
              onValueChange={(value) => {
                setProviderFilter(value);
                setCurrentPage(1);
              }}
            >
              <SelectTrigger className="w-full h-full pl-4 pr-4 py-4 bg-card/40 backdrop-blur-xl border border-border/50 rounded-2xl text-sm font-bold focus:ring-2 focus:ring-teal-500/20 text-foreground transition-all hover:border-teal-500/40 hover:shadow-lg hover:shadow-teal-500/5">
                <div className="flex items-center gap-2 min-w-0">
                  {providerFilter === "google" ? (
                    <svg className="w-4 h-4 text-red-500 shrink-0" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.275 4.114-3.488 0-6.314-2.825-6.314-6.313 0-3.488 2.826-6.314 6.314-6.314 1.582 0 3.018.583 4.133 1.542l3.075-3.076C18.995 2.213 15.836 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c6.478 0 11.753-5.275 11.753-11.753 0-.793-.075-1.564-.216-2.314l-11.533-.128z" />
                    </svg>
                  ) : providerFilter === "outlook" ? (
                    <svg className="w-4 h-4 text-blue-500 shrink-0" viewBox="0 0 23 23" fill="currentColor">
                      <rect x="0" y="0" width="10.5" height="10.5" />
                      <rect x="11.5" y="0" width="10.5" height="10.5" />
                      <rect x="0" y="11.5" width="10.5" height="10.5" />
                      <rect x="11.5" y="11.5" width="10.5" height="10.5" />
                    </svg>
                  ) : providerFilter === "custom" ? (
                    <User className="w-4 h-4 text-teal-500 shrink-0" />
                  ) : (
                    <Users className="w-4 h-4 text-teal-600 shrink-0" />
                  )}
                  <span className="truncate">
                    {providerFilter === "google" ? "Google Contacts" : providerFilter === "outlook" ? "Outlook Contacts" : providerFilter === "custom" ? "Custom Contacts" : "All Sources"}
                  </span>
                </div>
              </SelectTrigger>
              <SelectContent className="rounded-3xl bg-card/95 backdrop-blur-2xl border border-border/50 shadow-2xl p-2 animate-in zoom-in-95 duration-200">
                <SelectItem value="all" className="p-4 rounded-2xl cursor-pointer text-sm font-bold focus:bg-teal-500/10 focus:text-teal-600">
                  <div className="flex items-center gap-3">
                    <Users className="w-4 h-4 text-teal-600" />
                    All Sources
                  </div>
                </SelectItem>
                <SelectItem value="custom" className="p-4 rounded-2xl cursor-pointer text-sm font-bold focus:bg-teal-500/10 focus:text-teal-600">
                  <div className="flex items-center gap-3">
                    <User className="w-4 h-4 text-teal-500" />
                    Custom Contacts
                  </div>
                </SelectItem>
                <SelectItem value="google" className="p-4 rounded-2xl cursor-pointer text-sm font-bold focus:bg-teal-500/10 focus:text-teal-600">
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 text-red-500" viewBox="0 0 24 24" fill="currentColor">
                      <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.275 4.114-3.488 0-6.314-2.825-6.314-6.313 0-3.488 2.826-6.314 6.314-6.314 1.582 0 3.018.583 4.133 1.542l3.075-3.076C18.995 2.213 15.836 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c6.478 0 11.753-5.275 11.753-11.753 0-.793-.075-1.564-.216-2.314l-11.533-.128z" />
                    </svg>
                    Google Contacts
                  </div>
                </SelectItem>
                <SelectItem value="outlook" className="p-4 rounded-2xl cursor-pointer text-sm font-bold focus:bg-teal-500/10 focus:text-teal-600">
                  <div className="flex items-center gap-3">
                    <svg className="w-4 h-4 text-blue-500" viewBox="0 0 23 23" fill="currentColor">
                      <rect x="0" y="0" width="10.5" height="10.5" />
                      <rect x="11.5" y="0" width="10.5" height="10.5" />
                      <rect x="0" y="11.5" width="10.5" height="10.5" />
                      <rect x="11.5" y="11.5" width="10.5" height="10.5" />
                    </svg>
                    Outlook Contacts
                  </div>
                </SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>
      </div>

      {/* Contacts Grid */}
      <div className="space-y-6">
        {loading ? (
          <div className="py-32 flex flex-col items-center justify-center gap-6 bg-card/30 backdrop-blur-md border border-border/50 rounded-[3rem]">
            <div className="relative">
              <div className="w-16 h-16 border-4 border-teal-500/20 border-t-teal-500 rounded-full animate-spin" />
              <BookUser className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-6 h-6 text-teal-500 animate-pulse" />
            </div>
            <p className="text-lg font-bold text-foreground/70 tracking-tight">
              Loading contacts...
            </p>
          </div>
        ) : contacts.length === 0 ? (
          <div className="py-32 flex flex-col items-center justify-center text-center gap-6 bg-card/30 backdrop-blur-md border border-border/50 rounded-[3rem]">
            <div className="w-24 h-24 bg-secondary/50 rounded-[2rem] flex items-center justify-center shadow-inner">
              <BookUser className="w-12 h-12 text-secondary-foreground/20" />
            </div>
            <div className="space-y-2">
              <p className="text-2xl font-black text-foreground">
                {searchQuery ? "No contacts found" : "No contacts yet"}
              </p>
              <p className="text-secondary-foreground/50 max-w-md mx-auto font-medium">
                {searchQuery
                  ? "Try adjusting your search query to find what you're looking for."
                  : "Start building your address book by adding your first contact."}
              </p>
            </div>
            {!searchQuery && (
              <button
                onClick={openCreateForm}
                className="mt-4 flex items-center gap-3 px-8 py-4 bg-teal-600 text-white rounded-2xl font-bold transition-all shadow-xl hover:bg-teal-700 hover:scale-105 active:scale-95"
              >
                <Plus className="w-5 h-5" />
                Add Your First Contact
              </button>
            )}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-5">
            {contacts.map((contact) => (
              <div
                key={contact.id}
                onClick={() => setSelectedContact(contact)}
                className="group relative bg-card/40 backdrop-blur-xl border border-border/50 rounded-[2rem] overflow-hidden hover:border-teal-500/40 transition-all duration-500 hover:shadow-2xl hover:shadow-teal-500/5 hover:-translate-y-1 cursor-pointer"
              >
                <div className="p-6 sm:p-7">
                  <div className="flex items-start gap-4">
                    {/* Avatar */}
                    <div
                      className={`w-14 h-14 rounded-2xl bg-gradient-to-br ${getAvatarColor(contact.full_name)} flex items-center justify-center text-white font-black text-lg shadow-lg shrink-0 group-hover:scale-110 transition-transform duration-300`}
                    >
                      {getInitials(contact.full_name)}
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <h3 className="font-black text-foreground text-lg truncate">
                          {contact.full_name}
                        </h3>
                        {contact.linked_user && (
                          <div className="shrink-0 w-5 h-5 rounded-full bg-teal-500/20 flex items-center justify-center" title="Linked Seninbox User">
                            <Link2 className="w-3 h-3 text-teal-500" />
                          </div>
                        )}
                      </div>
                      <p className="text-sm text-secondary-foreground/50 font-medium truncate mt-0.5">
                        {contact.email}
                      </p>
                    </div>

                    <ChevronRight className="w-5 h-5 text-secondary-foreground/20 group-hover:text-teal-500 transition-colors shrink-0 mt-1" />
                  </div>

                  {/* Quick info */}
                  <div className="flex flex-wrap items-center gap-3 mt-5 pt-4 border-t border-border/30">
                    {/* Source badge */}
                    {(() => {
                      const providers = contact.sync_states?.map(s => s.provider) || [];
                      if (providers.includes('google')) return (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-red-500 bg-red-500/10 px-2.5 py-1 rounded-full">
                          <svg className="w-3 h-3" viewBox="0 0 24 24" fill="currentColor">
                            <path d="M12.24 10.285V14.4h6.887c-.648 2.41-2.519 4.114-5.275 4.114-3.488 0-6.314-2.825-6.314-6.313 0-3.488 2.826-6.314 6.314-6.314 1.582 0 3.018.583 4.133 1.542l3.075-3.076C18.995 2.213 15.836 1 12.24 1 6.033 1 1 6.033 1 12.24s5.033 11.24 11.24 11.24c6.478 0 11.753-5.275 11.753-11.753 0-.793-.075-1.564-.216-2.314l-11.533-.128z" />
                          </svg>
                          Google
                        </div>
                      );
                      if (providers.includes('outlook')) return (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-blue-500 bg-blue-500/10 px-2.5 py-1 rounded-full">
                          <svg className="w-3 h-3" viewBox="0 0 23 23" fill="currentColor">
                            <rect x="0" y="0" width="10.5" height="10.5" />
                            <rect x="11.5" y="0" width="10.5" height="10.5" />
                            <rect x="0" y="11.5" width="10.5" height="10.5" />
                            <rect x="11.5" y="11.5" width="10.5" height="10.5" />
                          </svg>
                          Outlook
                        </div>
                      );
                      return (
                        <div className="flex items-center gap-1.5 text-xs font-bold text-teal-600 bg-teal-500/10 px-2.5 py-1 rounded-full">
                          <User className="w-3 h-3" />
                          Custom
                        </div>
                      );
                    })()}

                    {contact.phone_numbers?.length > 0 && (
                      <div className="flex items-center gap-1.5 text-xs text-secondary-foreground/40 font-bold">
                        <Phone className="w-3.5 h-3.5 text-teal-600" />
                        {contact.phone_numbers.length} number
                        {contact.phone_numbers.length !== 1 ? "s" : ""}
                      </div>
                    )}
                    {contact.notes && (
                      <div className="flex items-center gap-1.5 text-xs text-secondary-foreground/40 font-bold">
                        <StickyNote className="w-3.5 h-3.5 text-amber-500" />
                        Has notes
                      </div>
                    )}
                    <div className="ml-auto text-[10px] text-secondary-foreground/25 font-bold uppercase tracking-wider">
                      {formatDate(contact.created_at)}
                    </div>
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Pagination */}
      {!loading && contacts.length > 0 && (
        <div className="flex flex-col sm:flex-row items-center justify-between gap-6 pt-6 border-t border-border/30">
          <p className="text-sm font-bold text-secondary-foreground/40 order-2 sm:order-1">
            Showing{" "}
            <span className="text-foreground">{contacts.length}</span> of{" "}
            <span className="text-foreground">{totalCount}</span> contacts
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
              {[...Array(Math.ceil(totalCount / 20))].map((_, i) => {
                const pageNum = i + 1;
                if (
                  pageNum === 1 ||
                  pageNum === Math.ceil(totalCount / 20) ||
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
                    <span
                      key={pageNum}
                      className="text-border px-1 font-black"
                    >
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

      {/* ===== Contact Detail Drawer/Dialog ===== */}
      <Dialog
        open={!!selectedContact}
        onOpenChange={(open) => {
          if (!open) setSelectedContact(null);
        }}
      >
        <DialogContent className="sm:max-w-lg bg-card rounded-[2rem] p-0 overflow-hidden border border-border/50">
          {selectedContact && (
            <>
              {/* Header with gradient */}
              <div className="relative bg-teal-900 p-8 pb-12 text-white">
                <div className="absolute top-0 right-0 w-40 h-40 bg-teal-400/10 rounded-full blur-3xl -mr-10 -mt-10" />
                <div className="relative z-10 flex items-start gap-5">
                  <div
                    className={`w-16 h-16 rounded-2xl bg-gradient-to-br ${getAvatarColor(selectedContact.full_name)} flex items-center justify-center text-white font-black text-xl shadow-xl`}
                  >
                    {getInitials(selectedContact.full_name)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <h2 className="text-2xl font-black truncate">
                      {selectedContact.full_name}
                    </h2>
                    <p className="text-teal-100/70 text-sm font-medium mt-1">
                      Added {formatDate(selectedContact.created_at)}
                    </p>
                    {selectedContact.linked_user && (
                      <div className="inline-flex items-center gap-2 mt-2 px-3 py-1 rounded-full bg-white/10 border border-white/20 text-xs font-bold">
                        <Link2 className="w-3.5 h-3.5" />
                        Linked Seninbox User
                      </div>
                    )}
                  </div>
                </div>
              </div>

              {/* Details */}
              <div className="p-8 space-y-6 -mt-4">
                <div className="bg-card/80 border border-border/50 rounded-2xl p-5 space-y-4">
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center">
                      <Mail className="w-5 h-5 text-teal-500" />
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-[10px] uppercase tracking-widest text-secondary-foreground/30 font-black">
                        Email
                      </p>
                      <p className="text-sm font-bold text-foreground truncate">
                        {selectedContact.email}
                      </p>
                    </div>
                  </div>

                  {selectedContact.phone_numbers?.map((phone, i) => (
                    <div key={i} className="flex items-center gap-4">
                      <div className="w-10 h-10 rounded-xl bg-blue-500/10 flex items-center justify-center">
                        <Phone className="w-5 h-5 text-blue-500" />
                      </div>
                      <div className="flex-1 min-w-0">
                        <p className="text-[10px] uppercase tracking-widest text-secondary-foreground/30 font-black">
                          {phone.label}
                        </p>
                        <p className="text-sm font-bold text-foreground">
                          {phone.number}
                        </p>
                      </div>
                    </div>
                  ))}
                </div>

                {selectedContact.notes && (
                  <div className="bg-card/80 border border-border/50 rounded-2xl p-5">
                    <div className="flex items-center gap-3 mb-3">
                      <StickyNote className="w-4 h-4 text-amber-500" />
                      <p className="text-[10px] uppercase tracking-widest text-secondary-foreground/30 font-black">
                        Notes
                      </p>
                    </div>
                    <p className="text-sm text-foreground/80 font-medium leading-relaxed whitespace-pre-wrap">
                      {selectedContact.notes}
                    </p>
                  </div>
                )}

                {/* Actions */}
                <div className="flex gap-3 pt-2">
                  <button
                    onClick={() => openEditForm(selectedContact)}
                    className="flex-1 flex items-center justify-center gap-2 px-6 py-3.5 bg-teal-600 text-white rounded-2xl font-bold transition-all hover:bg-teal-700 active:scale-95"
                  >
                    <Pencil className="w-4 h-4" />
                    Edit
                  </button>
                  <button
                    onClick={() => {
                      setContactToDelete(selectedContact);
                      setDeleteDialogOpen(true);
                    }}
                    className="flex items-center justify-center gap-2 px-6 py-3.5 bg-red-500/10 text-red-500 border border-red-500/20 rounded-2xl font-bold transition-all hover:bg-red-500/20 active:scale-95"
                  >
                    <Trash2 className="w-4 h-4" />
                    Delete
                  </button>
                </div>
              </div>
            </>
          )}
        </DialogContent>
      </Dialog>

      {/* ===== Create / Edit Form Dialog ===== */}
      <Dialog open={formOpen} onOpenChange={setFormOpen}>
        <DialogContent className="sm:max-w-lg bg-card rounded-[2rem] p-8 border border-border/50">
          <DialogHeader>
            <DialogTitle className="text-2xl font-black text-foreground flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-teal-500/10 flex items-center justify-center">
                {editingContact ? (
                  <Pencil className="w-5 h-5 text-teal-500" />
                ) : (
                  <Sparkles className="w-5 h-5 text-teal-500" />
                )}
              </div>
              {editingContact ? "Edit Contact" : "New Contact"}
            </DialogTitle>
          </DialogHeader>

          <div className="mt-6 space-y-5">
            {/* Full Name */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-secondary-foreground/40 font-black mb-2 block">
                Full Name *
              </label>
              <div className="relative">
                <User className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-foreground/30" />
                <input
                  type="text"
                  value={formData.full_name}
                  onChange={(e) =>
                    setFormData({ ...formData, full_name: e.target.value })
                  }
                  placeholder="e.g. John Doe"
                  className="w-full pl-12 pr-4 py-3.5 bg-secondary/30 border border-border/50 rounded-xl text-sm font-bold text-foreground placeholder:text-secondary-foreground/25 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500/40 transition-all"
                />
              </div>
            </div>

            {/* Email */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-secondary-foreground/40 font-black mb-2 block">
                Email Address *
              </label>
              <div className="relative">
                <Mail className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-foreground/30" />
                <input
                  type="email"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="e.g. john@example.com"
                  className="w-full pl-12 pr-4 py-3.5 bg-secondary/30 border border-border/50 rounded-xl text-sm font-bold text-foreground placeholder:text-secondary-foreground/25 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500/40 transition-all"
                />
              </div>
            </div>

            {/* Phone Numbers */}
            <div>
              <div className="flex items-center justify-between mb-2">
                <label className="text-[10px] uppercase tracking-widest text-secondary-foreground/40 font-black">
                  Phone Numbers
                </label>
                <button
                  onClick={addPhoneField}
                  className="text-xs text-teal-600 font-bold hover:text-teal-700 transition-colors flex items-center gap-1"
                >
                  <Plus className="w-3.5 h-3.5" />
                  Add
                </button>
              </div>
              <div className="space-y-3">
                {formData.phone_numbers.map((phone, index) => (
                  <div key={index} className="flex gap-2">
                    <select
                      value={phone.label}
                      onChange={(e) =>
                        updatePhone(index, "label", e.target.value)
                      }
                      className="w-28 px-3 py-3.5 bg-secondary/30 border border-border/50 rounded-xl text-xs font-bold text-foreground outline-none focus:ring-2 focus:ring-teal-500/20 transition-all"
                    >
                      <option value="Mobile">Mobile</option>
                      <option value="Work">Work</option>
                      <option value="Home">Home</option>
                      <option value="Other">Other</option>
                    </select>
                    <div className="relative flex-1">
                      <Phone className="absolute left-4 top-1/2 -translate-y-1/2 w-4 h-4 text-secondary-foreground/30" />
                      <input
                        type="tel"
                        value={phone.number}
                        onChange={(e) =>
                          updatePhone(index, "number", e.target.value)
                        }
                        placeholder="+1 234 567 8900"
                        className="w-full pl-12 pr-4 py-3.5 bg-secondary/30 border border-border/50 rounded-xl text-sm font-bold text-foreground placeholder:text-secondary-foreground/25 outline-none focus:ring-2 focus:ring-teal-500/20 transition-all"
                      />
                    </div>
                    {formData.phone_numbers.length > 1 && (
                      <button
                        onClick={() => removePhoneField(index)}
                        className="w-11 h-11 shrink-0 flex items-center justify-center rounded-xl bg-red-500/10 text-red-500 hover:bg-red-500/20 transition-all self-center"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </div>

            {/* Notes */}
            <div>
              <label className="text-[10px] uppercase tracking-widest text-secondary-foreground/40 font-black mb-2 block">
                Notes
              </label>
              <textarea
                value={formData.notes}
                onChange={(e) =>
                  setFormData({ ...formData, notes: e.target.value })
                }
                placeholder="Any additional notes about this contact..."
                rows={3}
                className="w-full px-4 py-3.5 bg-secondary/30 border border-border/50 rounded-xl text-sm font-bold text-foreground placeholder:text-secondary-foreground/25 outline-none focus:ring-2 focus:ring-teal-500/20 focus:border-teal-500/40 transition-all resize-none"
              />
            </div>
          </div>

          <DialogFooter className="mt-8 flex gap-3">
            <Button
              variant="ghost"
              onClick={() => setFormOpen(false)}
              className="rounded-xl text-foreground"
            >
              Cancel
            </Button>
            <Button
              onClick={handleSave}
              disabled={saving}
              className="px-8 py-3 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold shadow-lg transition-all"
            >
              {saving
                ? "Saving..."
                : editingContact
                  ? "Update Contact"
                  : "Create Contact"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* ===== Delete Confirmation ===== */}
      <AlertDialog open={deleteDialogOpen} onOpenChange={setDeleteDialogOpen}>
        <AlertDialogContent className="bg-card rounded-[2rem] border border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-foreground">
              Delete Contact
            </AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-foreground/60 font-medium">
              Are you sure you want to delete{" "}
              <span className="font-black text-foreground">
                {contactToDelete?.full_name}
              </span>
              ? This action cannot be undone.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={handleDelete}
              className="bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold"
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===== Google Disconnect Confirmation ===== */}
      <AlertDialog open={disconnectDialogOpen} onOpenChange={setDisconnectDialogOpen}>
        <AlertDialogContent className="bg-card rounded-[2rem] border border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-foreground">
              Disconnect Google Contacts
            </AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-foreground/60 font-medium animate-in fade-in duration-300">
              Are you sure you want to disconnect Google Contacts? Synced contacts will remain, but will no longer update.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDisconnectGoogle}
              className="bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold"
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* ===== Outlook Disconnect Confirmation ===== */}
      <AlertDialog open={outlookDisconnectDialogOpen} onOpenChange={setOutlookDisconnectDialogOpen}>
        <AlertDialogContent className="bg-card rounded-[2rem] border border-border/50">
          <AlertDialogHeader>
            <AlertDialogTitle className="text-xl font-black text-foreground">
              Disconnect Outlook Contacts
            </AlertDialogTitle>
            <AlertDialogDescription className="text-secondary-foreground/60 font-medium animate-in fade-in duration-300">
              Are you sure you want to disconnect Outlook Contacts? Synced contacts will remain, but will no longer update.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel className="rounded-xl">Cancel</AlertDialogCancel>
            <AlertDialogAction
              onClick={confirmDisconnectOutlook}
              className="bg-red-500 hover:bg-red-600 text-white rounded-xl font-bold"
            >
              Disconnect
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

export default function ContactsPage() {
  return (
    <ProtectedRoute>
      <ContactsContent />
    </ProtectedRoute>
  );
}
