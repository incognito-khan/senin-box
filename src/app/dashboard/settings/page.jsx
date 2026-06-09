"use client";

import React, { useState, useEffect } from "react";
import { useTheme } from "next-themes";
import { useRouter, useSearchParams } from "next/navigation";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  changePassword as changePasswordAction,
  fetchUserProfile,
  changeSettings,
  fetchSessions,
  revokeSession,
  revokeAllOtherSessions,
  fetchActivityLogs,
} from "@/store/slices/authSlice";
import { showToast } from "@/store/slices/toastSlice";
import { authService } from "@/lib/authService";
import { backupService } from "@/lib/backupService";
import { preProcessRegistrationOptions, postProcessRegistrationResponse } from "@/lib/webauthn";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Building2 as HiOutlineOfficeBuilding, CloudUpload as HiOutlineCloudUpload, Users as HiOutlineUsers, CheckCircle as HiOutlineCheckCircle, PlusCircle as HiOutlinePlusCircle, AlertTriangle as HiOutlineExclamation, Smartphone as HiOutlineDeviceMobile } from "lucide-react"; // TODO: migrate remaining
import { 
  Clock, Monitor, Moon, Sun, ShieldCheck, ShieldAlert, Shield,
  Laptop, Smartphone, Tablet, Globe, MapPin, LogOut, Download,
  Fingerprint, Key, RefreshCw
} from "lucide-react";
import { formatBytes as formatBytesWithPrefix } from "@/lib/utils";
import { QRCodeSVG } from "qrcode.react";


// Isolated subcomponent: keeps its own input state so the massive parent
// SettingsPage does NOT re-render on every keystroke, eliminating input lag.
function PasskeyAddForm({ onRegister, isRegistering }) {
  const [name, setName] = useState("");
  const dispatch = useAppDispatch();

  const handleRegister = async (e, attachment) => {
    e.preventDefault();
    if (!name.trim()) {
      dispatch(showToast({ message: "Please enter a passkey name", type: "error" }));
      return;
    }
    await onRegister(name.trim(), attachment);
    setName("");
  };

  return (
    <div className="relative z-10 flex flex-col gap-3">
      <Input
        placeholder="e.g. My Touch ID, YubiKey"
        value={name}
        onChange={(e) => setName(e.target.value)}
        className="rounded-2xl py-6 border-border/50 bg-secondary/5"
        disabled={isRegistering}
      />
      <div className="flex gap-2">
        <Button
          type="button"
          onClick={(e) => handleRegister(e, 'platform')}
          className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl px-4 font-bold shadow-lg shadow-indigo-600/10"
          disabled={isRegistering}
        >
          {isRegistering ? "Adding..." : "Add to This Device"}
        </Button>
        <Button
          type="button"
          onClick={(e) => handleRegister(e, 'cross-platform')}
          variant="outline"
          className="flex-1 border-indigo-500/20 text-indigo-500 hover:bg-indigo-50 hover:text-indigo-600 dark:hover:bg-indigo-500/10 rounded-2xl px-4 font-bold"
          disabled={isRegistering}
          title="Use a phone (QR Code) or a USB Security Key"
        >
          Other Device (USB/Phone)
        </Button>
      </div>
    </div>
  );
}

export default function SettingsPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const currentTab = searchParams.get("tab") || "storage";

  const storage = useAppSelector((state) => state.auth.storage);
  const storageLimit = useAppSelector((state) => state.auth.storageLimit);
  const user = useAppSelector((state) => state.auth.user);
  const sessions = useAppSelector((state) => state.auth.sessions);
  const sessionsLoading = useAppSelector((state) => state.auth.sessionsLoading);
  const activityLogs = useAppSelector((state) => state.auth.activityLogs);
  const activityPagination = useAppSelector((state) => state.auth.activityPagination);
  const activityLoading = useAppSelector((state) => state.auth.activityLoading);
  const { theme, setTheme } = useTheme();
  const dispatch = useAppDispatch();

  const [passwordData, setPasswordData] = useState({
    old_password: "",
    new_password: "",
    confirm_new_password: "",
  });
  const [changingPassword, setChangingPassword] = useState(false);
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");

  const [startPage, setStartPage] = useState("");
  const [pdfOpen, setPdfOpen] = useState("");
  const [toastLocation, setToastLocation] = useState("");
  const [uploaderLocation, setUploaderLocation] = useState("");
  const [chatFontSize, setChatFontSize] = useState(14);
  const [trashRetentionDays, setTrashRetentionDays] = useState(7);
  const [isAutoBackupEnabled, setIsAutoBackupEnabled] = useState(false);
  const [autoBackupFrequency, setAutoBackupFrequency] = useState("never");
  const [aiSuggestionsEnabled, setAiSuggestionsEnabled] = useState(true);
  const [e2eEnabled, setE2eEnabled] = useState(false);
  const [twoFactorEnabled, setTwoFactorEnabled] = useState(false);
  const [is2FAModalOpen, setIs2FAModalOpen] = useState(false);
  const [isDisable2FAModalOpen, setIsDisable2FAModalOpen] = useState(false);
  const [twoFactorSetupData, setTwoFactorSetupData] = useState(null);
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [isVerifying2FA, setIsVerifying2FA] = useState(false);
  const [exportingLogs, setExportingLogs] = useState(false);

  const [passkeys, setPasskeys] = useState([]);
  const [passkeysLoading, setPasskeysLoading] = useState(false);
  const [passkeyAlreadyExistsError, setPasskeyAlreadyExistsError] = useState(false);
  const [isRegisteringPasskey, setIsRegisteringPasskey] = useState(false);
  // newPasskeyName is now local to PasskeyAddForm subcomponent
  const [passkeyToDeleteId, setPasskeyToDeleteId] = useState(null);

  const [backingUp, setBackingUp] = useState(false);
  const [showBackupDialog, setShowBackupDialog] = useState(false);
  const [backupFolderName, setBackupFolderName] = useState("");

  const [allocation, setAllocation] = useState({
    total_quota: 0,
    personal_limit: 0,
    organizations: [],
    family: null,
  });
  const [localAllocation, setLocalAllocation] = useState({
    personal: 0,
    organizations: [],
    family: 0,
  });
  const [storageUsage, setStorageUsage] = useState({
    personal: 0,
    organizations: {},
    family: 0,
  });
  const [loadingAllocation, setLoadingAllocation] = useState(false);
  const [savingAllocation, setSavingAllocation] = useState(false);

  useEffect(() => {
    if (user) {
      setStartPage(user.start_page || "home");
      setPdfOpen(user.pdf_open || "new_page");
      setToastLocation(user.toast_location || "bottom_right");
      setUploaderLocation(user.uploader_location || "bottom_right");
      setChatFontSize(user.chat_font_size || 14);
      setTrashRetentionDays(user.trash_retention_days || 7);
      setIsAutoBackupEnabled(user.is_auto_backup_enabled || false);
      setAutoBackupFrequency(user.auto_backup_frequency || "never");
      setAiSuggestionsEnabled(user.ai_suggestions_enabled !== false);
      setE2eEnabled(user.e2e_enabled || false);
      setTwoFactorEnabled(user.two_factor_enabled || false);
    }
    fetchAllocation();
  }, [user]);

  useEffect(() => {
    if (currentTab === "security" && user) {
      dispatch(fetchSessions());
      dispatch(fetchActivityLogs(1));
      fetchPasskeys();
    }
  }, [currentTab, user, dispatch]);

  const fetchAllocation = async () => {
    setLoadingAllocation(true);
    try {
      const result = await authService.getStorageAllocation();
      if (result.success) {
        setAllocation(result);
        setLocalAllocation({
          personal: result.personal_limit,
          organizations: result.organizations.map((o) => ({
            id: o.id,
            limit: o.storage_limit,
            name: o.name,
          })),
          family: result.family ? result.family.storage_limit : 0,
        });
        const orgUsage = {};
        (result.organizations || []).forEach((o) => {
          orgUsage[o.id] = o.storage_used || 0;
        });
        setStorageUsage({
          personal: result.personal_used || 0,
          organizations: orgUsage,
          family: result.family ? result.family.storage_used || 0 : 0,
        });
      }
    } catch (err) {
      console.error("Failed to fetch storage allocation", err);
    } finally {
      setLoadingAllocation(false);
    }
  };

  const handleAllocationChange = (type, value, orgId = null) => {
    setLocalAllocation((prev) => {
      let newState = { ...prev };
      const orgsTotal = prev.organizations.reduce(
        (sum, org) => sum + org.limit,
        0,
      );
      const currentTotal = prev.personal + orgsTotal + (prev.family || 0);
      const unallocated = Math.max(0, allocation.total_quota - currentTotal);
      let diff = 0;

      if (type === "personal") {
        const minPersonal = storageUsage.personal || 0;
        const increase = value - prev.personal;
        let newValue =
          increase > unallocated ? prev.personal + unallocated : value;
        newState.personal = Math.max(minPersonal, newValue);
      } else if (type === "family") {
        const minFamily = storageUsage.family || 0;
        const increase = value - prev.family;
        const availableForFamily = unallocated + prev.personal;
        let newValue =
          increase > availableForFamily
            ? prev.family + availableForFamily
            : value;
        newValue = Math.max(minFamily, newValue);
        diff = prev.family - newValue;
        newState.family = newValue;
      } else if (type === "organization") {
        const org = prev.organizations.find((o) => o.id === orgId);
        const minOrg = (storageUsage.organizations || {})[orgId] || 0;
        let newValue = value;
        if (org) {
          const increase = value - org.limit;
          const availableForOrg = unallocated + prev.personal;
          if (increase > availableForOrg)
            newValue = org.limit + availableForOrg;
          newValue = Math.max(minOrg, newValue);
          diff = org.limit - newValue;
        }
        newState.organizations = prev.organizations.map((o) =>
          o.id === orgId ? { ...o, limit: newValue } : o,
        );
      }

      if (type !== "personal") {
        newState.personal = Math.max(
          storageUsage.personal || 0,
          prev.personal + diff,
        );
      }
      return newState;
    });
  };

  const calculateTotalAllocated = () => {
    const orgsTotal = localAllocation.organizations.reduce(
      (sum, org) => sum + org.limit,
      0,
    );
    return localAllocation.personal + orgsTotal + (localAllocation.family || 0);
  };

  const handleAllocationSave = async () => {
    const total = calculateTotalAllocated();
    if (total > allocation.total_quota) {
      dispatch(
        showToast({
          message: "Total allocation exceeds plan quota",
          type: "error",
        }),
      );
      return;
    }
    setSavingAllocation(true);
    try {
      const result = await authService.updateStorageAllocation({
        personal: localAllocation.personal,
        organizations: localAllocation.organizations,
        family: localAllocation.family,
      });
      if (result.success) {
        dispatch(
          showToast({ message: "Storage allocation updated", type: "success" }),
        );
        fetchAllocation();
      }
    } catch (err) {
      dispatch(
        showToast({ message: "Failed to update allocation", type: "error" }),
      );
    } finally {
      setSavingAllocation(false);
    }
  };

  const handleSettingsChange = async () => {
    try {
      const updatedSettings = {
        start_page: startPage,
        pdf_open: pdfOpen,
        toast_location: toastLocation,
        uploader_location: uploaderLocation,
        chat_font_size: chatFontSize,
        trash_retention_days: trashRetentionDays,
        is_auto_backup_enabled: isAutoBackupEnabled,
        auto_backup_frequency: autoBackupFrequency,
        ai_suggestions_enabled: aiSuggestionsEnabled,
        e2e_enabled: e2eEnabled,
      };
      const result = await dispatch(changeSettings(updatedSettings)).unwrap();
      if (result) {
        dispatch(
          showToast({
            message: "Settings updated successfully",
            type: "success",
          }),
        );
        dispatch(fetchUserProfile());
      }
    } catch (err) {
      dispatch(
        showToast({
          message: err.message || "Failed to update settings",
          type: "error",
        }),
      );
    }
  };

  const handlePasswordSubmit = async () => {
    if (passwordData.new_password !== passwordData.confirm_new_password) {
      setError("Passwords do not match");
      return;
    }
    setChangingPassword(true);
    setMessage("");
    setError("");
    try {
      const result = await dispatch(
        changePasswordAction(passwordData),
      ).unwrap();
      if (result) {
        setMessage("Password updated successfully!");
        setPasswordData({
          old_password: "",
          new_password: "",
          confirm_new_password: "",
        });
      }
    } catch (err) {
      setError(err.message || "Failed to update password");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleAiToggle = async (enabled) => {
    setAiSuggestionsEnabled(enabled);
    try {
      await dispatch(
        changeSettings({ ai_suggestions_enabled: enabled }),
      ).unwrap();
      dispatch(
        showToast({
          message: `AI suggestions ${enabled ? "enabled" : "disabled"}`,
          type: "success",
        }),
      );
    } catch (err) {
      setAiSuggestionsEnabled(!enabled);
      dispatch(
        showToast({
          message: "Failed to toggle AI suggestions",
          type: "error",
        }),
      );
    }
  };

  const handleSetup2FA = async () => {
    try {
      const data = await authService.setup2FA();
      setTwoFactorSetupData(data);
      setTwoFactorCode("");
      setIs2FAModalOpen(true);
    } catch (err) {
      dispatch(
        showToast({
          message: err.error || "Failed to start 2FA setup",
          type: "error",
        }),
      );
    }
  };

  const handleVerify2FASetup = async () => {
    setIsVerifying2FA(true);
    try {
      const result = await authService.verify2FASetup(twoFactorCode);
      if (result.success) {
        setTwoFactorEnabled(true);
        setIs2FAModalOpen(false);
        setTwoFactorCode("");
        dispatch(
          showToast({ message: "2FA enabled successfully!", type: "success" }),
        );
        dispatch(fetchUserProfile());
      }
    } catch (err) {
      dispatch(
        showToast({
          message: err.error || "Invalid verification code",
          type: "error",
        }),
      );
    } finally {
      setIsVerifying2FA(false);
    }
  };

  const handleDisable2FA = async () => {
    setIsVerifying2FA(true);
    try {
      const result = await authService.disable2FA(twoFactorCode);
      if (result.success) {
        setTwoFactorEnabled(false);
        setIsDisable2FAModalOpen(false);
        setTwoFactorCode("");
        dispatch(
          showToast({ message: "2FA disabled successfully", type: "success" }),
        );
        dispatch(fetchUserProfile());
      }
    } catch (err) {
      dispatch(
        showToast({
          message: err.error || "Invalid verification code",
          type: "error",
        }),
      );
    } finally {
      setIsVerifying2FA(false);
    }
  };

  const handleRevokeSession = async (sessionId) => {
    try {
      await dispatch(revokeSession(sessionId)).unwrap();
      dispatch(showToast({ message: "Session revoked", type: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message || "Failed to revoke session", type: "error" }));
    }
  };

  const handleRevokeOthers = async () => {
    try {
      await dispatch(revokeAllOtherSessions()).unwrap();
      dispatch(showToast({ message: "All other sessions revoked", type: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message || "Failed to revoke sessions", type: "error" }));
    }
  };

  const handleExportLogs = async () => {
    setExportingLogs(true);
    try {
      await authService.exportActivityLogsCSV();
      dispatch(showToast({ message: "Activity logs exported successfully", type: "success" }));
    } catch (err) {
      dispatch(showToast({ message: err.message || "Failed to export logs", type: "error" }));
    } finally {
      setExportingLogs(false);
    }
  };

  const getDeviceIcon = (type) => {
    switch (type?.toLowerCase()) {
      case "mobile":
        return <Smartphone className="w-5 h-5" />;
      case "tablet":
        return <Tablet className="w-5 h-5" />;
      default:
        return <Laptop className="w-5 h-5" />;
    }
  };

  const handleBackupAll = () => {
    const defaultName = `Backup ${new Date().toLocaleString()}`;
    setBackupFolderName(defaultName);
    setShowBackupDialog(true);
  };

  const confirmBackup = async () => {
    if (!backupFolderName.trim()) {
      dispatch(
        showToast({ message: "Please enter a folder name", type: "error" }),
      );
      return;
    }
    setBackingUp(true);
    setShowBackupDialog(false);
    try {
      const result = await backupService.backupAllPersonal(backupFolderName);
      if (result.success) {
        dispatch(
          showToast({
            message: "Backup completed successfully",
            type: "success",
          }),
        );
      } else {
        dispatch(
          showToast({
            message: result.message || "Backup failed",
            type: "error",
          }),
        );
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to perform backup",
          type: "error",
        }),
      );
    } finally {
      setBackingUp(false);
    }
  };

  const fetchPasskeys = async () => {
    setPasskeysLoading(true);
    try {
      const res = await authService.getPasskeys();
      if (res.success) {
        setPasskeys(res.passkeys || []);
      }
    } catch (err) {
      console.error("Failed to fetch passkeys", err);
    } finally {
      setPasskeysLoading(false);
    }
  };

  const handleRegisterPasskey = async (name, attachment) => {
    setIsRegisteringPasskey(true);
    try {
      const beginRes = await authService.registerPasskeyBegin(attachment);
      if (!beginRes.success) {
        throw new Error(beginRes.message || "Failed to initiate passkey registration");
      }

      const options = preProcessRegistrationOptions(beginRes.options);
      const credential = await navigator.credentials.create(options);
      if (!credential) {
        throw new Error("Passkey creation was cancelled");
      }

      const postProcessedCredential = postProcessRegistrationResponse(credential);
      const completeRes = await authService.registerPasskeyComplete(
        postProcessedCredential,
        name
      );

      if (completeRes.success) {
        dispatch(showToast({ message: "Passkey registered successfully!", type: "success" }));
        fetchPasskeys();
      } else {
        throw new Error(completeRes.message || "Failed to complete passkey registration");
      }
    } catch (err) {
      console.error("Passkey registration failed", err);
      const errMessage = (err.message || "").toLowerCase();
      if (err.name === 'InvalidStateError' || errMessage.includes('already been registered') || errMessage.includes('previously registered')) {
        setPasskeyAlreadyExistsError(true);
      } else {
        dispatch(showToast({ message: err.message || "Failed to register passkey", type: "error" }));
      }
    } finally {
      setIsRegisteringPasskey(false);
    }
  };

  const handleDeletePasskey = (passkeyId) => {
    setPasskeyToDeleteId(passkeyId);
  };

  const handleConfirmDeletePasskey = async () => {
    if (!passkeyToDeleteId) return;
    const passkeyId = passkeyToDeleteId;
    setPasskeyToDeleteId(null);
    try {
      const res = await authService.deletePasskey(passkeyId);
      if (res.success) {
        dispatch(showToast({ message: "Passkey deleted successfully", type: "success" }));
        fetchPasskeys();
      } else {
        throw new Error(res.message || "Failed to delete passkey");
      }
    } catch (err) {
      console.error("Passkey deletion failed", err);
      dispatch(showToast({ message: err.message || "Failed to delete passkey", type: "error" }));
    }
  };

  return (
    <div className="px-4 sm:px-10 py-5 sm:py-7 min-h-screen">
      {currentTab === "storage" && (
        <div className="space-y-8 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="border-b pb-6 border-border w-full sm:w-[80%]">
            <h2 className="text-2xl sm:text-3xl font-bold">Storage</h2>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              Manage your storage allocation across personal and shared spaces.
            </p>
          </div>

          <div className="w-full sm:w-[80%]">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-8">
              <div>
                <h4 className="text-xl font-bold bg-linear-to-r from-teal-600 to-blue-600 bg-clip-text text-transparent">
                  Storage Management
                </h4>
                <p className="mt-1 text-sm text-muted-foreground">
                  Optimize your {formatBytesWithPrefix(allocation.total_quota)}{" "}
                  total quota.
                </p>
              </div>
              {calculateTotalAllocated() > allocation.total_quota && (
                <div className="px-4 py-2 bg-red-500/10 border border-red-500/20 text-red-500 rounded-xl text-xs font-semibold animate-pulse">
                  Exceeds Plan Quota
                </div>
              )}
            </div>

            <div className="relative h-8 w-full bg-secondary/30 rounded-2xl overflow-hidden border border-border/50 mb-10 backdrop-blur-sm shadow-inner group">
              <div className="flex h-full w-full">
                <div
                  className="h-full bg-teal-600 border-r border-white/20 transition-all duration-500"
                  style={{
                    width: `${(localAllocation.personal / (allocation.total_quota || 1)) * 100}%`,
                  }}
                />
                {localAllocation.organizations.map((org) => (
                  <div
                    key={org.id}
                    className="h-full bg-blue-800 border-r border-white/20 transition-all duration-500"
                    style={{
                      width: `${(org.limit / (allocation.total_quota || 1)) * 100}%`,
                    }}
                  />
                ))}
                {allocation.family && (
                  <div
                    className="h-full bg-sky-500 border-r border-white/20 transition-all duration-500"
                    style={{
                      width: `${(localAllocation.family / (allocation.total_quota || 1)) * 100}%`,
                    }}
                  />
                )}
              </div>
            </div>

            {loadingAllocation ? (
              <div className="flex items-center gap-3 text-sm text-muted-foreground animate-pulse py-10">
                <div className="w-5 h-5 rounded-full border-2 border-primary border-t-transparent animate-spin"></div>
                Syncing storage limits...
              </div>
            ) : (
              <div className="space-y-6">
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-6 rounded-3xl bg-secondary/10 border border-border/50 hover:border-teal-500/30 transition-all backdrop-blur-md">
                    <div className="flex items-center justify-between mb-5">
                      <div className="flex items-center gap-3">
                        <div className="p-2.5 rounded-2xl bg-teal-600/10 text-teal-600">
                          <HiOutlineUsers size={22} />
                        </div>
                        <span className="font-bold">Personal Space</span>
                      </div>
                      <span className="text-xs font-mono font-bold px-2.5 py-1 bg-teal-600/10 text-teal-600 rounded-lg">
                        {formatBytesWithPrefix(localAllocation.personal)}
                      </span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max={allocation.total_quota}
                      step={1024 * 1024 * 1024}
                      value={localAllocation.personal}
                      onChange={(e) =>
                        handleAllocationChange(
                          "personal",
                          parseInt(e.target.value),
                        )
                      }
                      className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-teal-600"
                    />
                  </div>

                  {allocation.family && (
                    <div className="p-6 rounded-3xl bg-secondary/10 border border-border/50 hover:border-sky-500/30 transition-all backdrop-blur-md">
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-2xl bg-sky-500/10 text-sky-500">
                            <HiOutlineUsers size={22} />
                          </div>
                          <span className="font-bold">Family Account</span>
                        </div>
                        <span className="text-xs font-mono font-bold px-2.5 py-1 bg-sky-500/10 text-sky-500 rounded-lg">
                          {formatBytesWithPrefix(localAllocation.family)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={allocation.total_quota}
                        step={1024 * 1024 * 1024}
                        value={localAllocation.family}
                        onChange={(e) =>
                          handleAllocationChange(
                            "family",
                            parseInt(e.target.value),
                          )
                        }
                        className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-sky-500"
                      />
                    </div>
                  )}

                  {localAllocation.organizations.map((org) => (
                    <div
                      key={org.id}
                      className="p-6 rounded-3xl bg-secondary/10 border border-border/50 hover:border-blue-800/30 transition-all backdrop-blur-md"
                    >
                      <div className="flex items-center justify-between mb-5">
                        <div className="flex items-center gap-3">
                          <div className="p-2.5 rounded-2xl bg-blue-800/10 text-blue-800">
                            <HiOutlineOfficeBuilding size={22} />
                          </div>
                          <span className="font-bold truncate max-w-[150px]">
                            {org.name}
                          </span>
                        </div>
                        <span className="text-xs font-mono font-bold px-2.5 py-1 bg-blue-800/10 text-blue-800 rounded-lg">
                          {formatBytesWithPrefix(org.limit)}
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max={allocation.total_quota}
                        step={1024 * 1024 * 1024}
                        value={org.limit}
                        onChange={(e) =>
                          handleAllocationChange(
                            "organization",
                            parseInt(e.target.value),
                            org.id,
                          )
                        }
                        className="w-full h-2 bg-secondary rounded-full appearance-none cursor-pointer accent-blue-800"
                      />
                    </div>
                  ))}

                  {/* Workspace Expansion Cards */}
                  {localAllocation.organizations.length === 0 && (
                    <div
                      onClick={() =>
                        router.push("/dashboard/settings/create-organization")
                      }
                      className="p-6 rounded-4xl bg-blue-600/5 border border-blue-600/20 hover:border-blue-600/40 hover:bg-blue-600/10 cursor-pointer transition-all backdrop-blur-md group relative overflow-hidden"
                    >
                      <div className="absolute -top-4 -right-4 text-blue-600/5 group-hover:scale-110 transition-transform">
                        <HiOutlineOfficeBuilding size={120} />
                      </div>
                      <div className="flex items-center gap-3 mb-5">
                        <div className="p-2.5 rounded-2xl bg-blue-600/10 text-blue-600">
                          <HiOutlinePlusCircle size={22} />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold">
                            Register Organization
                          </span>
                          <span className="text-[10px] uppercase font-black tracking-widest opacity-50">
                            Team Workspace
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground pr-10">
                        Expand your storage with team collaboration and group
                        policies.
                      </p>
                      <div className="mt-4 text-blue-600 font-bold text-sm group-hover:translate-x-1 transition-transform flex items-center gap-1">
                        Get Started <HiOutlinePlusCircle size={14} />
                      </div>
                    </div>
                  )}

                  {!allocation.family && (
                    <div
                      onClick={() =>
                        router.push("/dashboard/settings/create-family")
                      }
                      className="p-6 rounded-4xl bg-sky-500/5 border border-sky-500/20 hover:border-sky-500/40 hover:bg-sky-500/10 cursor-pointer transition-all backdrop-blur-md group relative overflow-hidden"
                    >
                      <div className="absolute -top-4 -right-4 text-sky-500/5 group-hover:scale-110 transition-transform">
                        <HiOutlineUsers size={120} />
                      </div>
                      <div className="flex items-center gap-3 mb-5">
                        <div className="p-2.5 rounded-2xl bg-sky-500/10 text-sky-500">
                          <HiOutlinePlusCircle size={22} />
                        </div>
                        <div className="flex flex-col">
                          <span className="font-bold">Setup Family Hub</span>
                          <span className="text-[10px] uppercase font-black tracking-widest opacity-50">
                            Group Account
                          </span>
                        </div>
                      </div>
                      <p className="text-xs text-muted-foreground pr-10">
                        Connect your household members and share your storage
                        quota.
                      </p>
                      <div className="mt-4 text-sky-500 font-bold text-sm group-hover:translate-x-1 transition-transform flex items-center gap-1">
                        Invite Family <HiOutlinePlusCircle size={14} />
                      </div>
                    </div>
                  )}
                </div>

                <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-6 border-t border-border/50">
                  <div className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
                    <div className="flex -space-x-2">
                      <div className="w-3 h-3 rounded-full bg-teal-600 border border-white" />
                      <div className="w-3 h-3 rounded-full bg-blue-800 border border-white" />
                      <div className="w-3 h-3 rounded-full bg-sky-500 border border-white" />
                    </div>
                    Allocated:{" "}
                    {formatBytesWithPrefix(calculateTotalAllocated())} /{" "}
                    {formatBytesWithPrefix(allocation.total_quota)}
                  </div>
                  <Button
                    onClick={handleAllocationSave}
                    disabled={savingAllocation}
                    className="w-full sm:w-auto bg-teal-600 hover:bg-teal-700 text-white rounded-2xl px-12 py-6 text-base font-bold shadow-xl shadow-teal-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                  >
                    {savingAllocation ? "Applying..." : "Save Allocation"}
                  </Button>
                </div>
              </div>
            )}
          </div>
        </div>
      )}

      {currentTab === "backup" && (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="border-b pb-6 border-border w-full sm:w-[80%]">
            <h2 className="text-2xl sm:text-3xl font-bold">Backup</h2>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              Protect your data with automated schedules and manual snapshots.
            </p>
          </div>

          <div className="w-full sm:w-[80%] space-y-12">
            <section>
              <h4 className="text-xl font-bold mb-3">Automatic Backup</h4>
              <p className="text-sm text-muted-foreground mb-6">
                Automatically keep your files safe by scheduling periodic
                backups.
              </p>
              <label className="flex items-center gap-4 cursor-pointer group p-4 rounded-2xl bg-secondary/5 border border-border/50 hover:border-teal-500/30 transition-all max-w-sm">
                <div className="relative inline-flex items-center">
                  <input
                    type="checkbox"
                    className="sr-only peer"
                    checked={isAutoBackupEnabled}
                    onChange={(e) => setIsAutoBackupEnabled(e.target.checked)}
                  />
                  <div className="w-12 h-6 bg-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                </div>
                <span className="font-bold text-sm group-hover:text-teal-600 transition-colors">
                  Enable Scheduled Backups
                </span>
              </label>

              {isAutoBackupEnabled && (
                <div className="mt-8 p-8 rounded-3xl bg-secondary/10 border border-border/50 animate-in zoom-in-95 duration-500">
                  <h5 className="font-bold text-sm mb-5 text-teal-600 flex items-center gap-2">
                    <Clock size={16} /> Select Frequency
                  </h5>
                  <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                    {["daily", "weekly", "monthly", "yearly"].map((freq) => (
                      <button
                        key={freq}
                        onClick={() => setAutoBackupFrequency(freq)}
                        className={`capitalize px-6 py-4 rounded-2xl text-sm font-bold transition-all border-2 ${autoBackupFrequency === freq ? "bg-teal-600 text-white border-teal-600 shadow-lg shadow-teal-600/20 scale-105" : "bg-background border-border hover:border-teal-500/50"}`}
                      >
                        {freq}
                      </button>
                    ))}
                  </div>
                  <Button
                    onClick={handleSettingsChange}
                    className="mt-8 w-full bg-teal-600/10 text-teal-700 hover:bg-teal-600 hover:text-white border border-teal-600/20 rounded-xl"
                  >
                    Update Frequency
                  </Button>
                </div>
              )}
            </section>

            <section className="pt-10 border-t border-border/50">
              <h4 className="text-xl font-bold mb-3">Manual Backup Snapshot</h4>
              <p className="text-sm text-muted-foreground mb-6">
                Create an immediate snapshot of all your personal files.
              </p>
              <Button
                onClick={handleBackupAll}
                disabled={backingUp}
                className="bg-teal-600 hover:bg-teal-700 text-white rounded-2xl px-10 py-7 text-base font-bold flex items-center gap-3 shadow-xl shadow-teal-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
              >
                <HiOutlineCloudUpload size={24} />
                {backingUp ? "Creating Snapshot..." : "Start Instant Backup"}
              </Button>
            </section>
          </div>
        </div>
      )}

      {currentTab === "personalization" && (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="border-b pb-6 border-border w-full sm:w-[80%]">
            <h2 className="text-2xl sm:text-3xl font-bold">Personalization</h2>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              Tailor the application appearance to your preference.
            </p>
          </div>

          <div className="w-full sm:w-[80%]">
            <h4 className="text-xl font-bold mb-8">Theme Appearance</h4>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-8">
              {[
                {
                  name: "light",
                  label: "Light Mode",
                  icon: Sun,
                  desc: "Classic crisp view",
                },
                {
                  name: "dark",
                  label: "Dark Mode",
                  icon: Moon,
                  desc: "Easy on the eyes",
                },
                {
                  name: "system",
                  label: "System Default",
                  icon: Monitor,
                  desc: "Sync with OS",
                },
              ].map((t) => (
                <button
                  key={t.name}
                  onClick={() => setTheme(t.name)}
                  className={`group flex flex-col items-center gap-4 p-8 rounded-3xl border-2 transition-all ${theme === t.name ? "border-teal-600 bg-teal-600/5 shadow-2xl scale-105" : "border-border hover:border-teal-500/50 bg-secondary/5"}`}
                >
                  <span className="text-5xl group-hover:scale-110 transition-transform">
                    <t.icon />
                  </span>
                  <div className="text-center">
                    <span className="font-bold text-base block">{t.label}</span>
                    <span className="text-[10px] text-muted-foreground uppercase font-bold tracking-widest mt-1 block opacity-60">
                      {t.desc}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>
      )}

      {currentTab === "preferences" && (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500 pb-20">
          <div className="border-b pb-6 border-border w-full sm:w-[80%]">
            <h2 className="text-2xl sm:text-3xl font-bold">Preferences</h2>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              Fine-tune the behavior of your workspace and features.
            </p>
          </div>

          <div className="w-full sm:w-[80%] space-y-12">
            {(!user?.family || !user?.organization) && (
              <div className="p-8 rounded-[2.5rem] bg-teal-600/5 border border-teal-600/20 backdrop-blur-sm relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-8 text-teal-600/10 group-hover:scale-125 transition-transform">
                  <HiOutlineOfficeBuilding size={120} />
                </div>
                <h4 className="text-2xl font-bold mb-3 relative z-10">
                  Workspace Expansion
                </h4>
                <p className="text-sm text-muted-foreground mb-8 max-w-lg relative z-10">
                  Unlock team collaboration or group features by registering an
                  organization or setting up a family hub.
                </p>
                <div className="flex flex-wrap gap-4 relative z-10">
                  <Button
                    onClick={() =>
                      router.push("/dashboard/settings/create-organization")
                    }
                    className="bg-teal-600 hover:bg-teal-700 text-white rounded-2xl px-8 py-6 font-bold shadow-lg shadow-teal-600/20"
                  >
                    Register Organization
                  </Button>
                  {!user?.family && (
                    <Button
                      variant="outline"
                      onClick={() =>
                        router.push("/dashboard/settings/create-family")
                      }
                      className="border-teal-600 text-teal-600 hover:bg-teal-50 rounded-2xl px-8 py-6 font-bold transition-all"
                    >
                      Setup Family Hub
                    </Button>
                  )}
                </div>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
              <section className="space-y-10">
                <div className="p-6 rounded-3xl bg-linear-to-br from-teal-600/10 to-blue-600/10 border border-teal-600/30 shadow-lg shadow-teal-600/5 backdrop-blur-md relative overflow-hidden group">
                  <div className="absolute -top-6 -right-6 text-teal-600/5 group-hover:scale-110 transition-transform">
                    <HiOutlineCheckCircle size={100} />
                  </div>
                  <h4 className="font-bold text-lg mb-4 flex items-center gap-2 relative z-10">
                    <span className="w-2.5 h-2.5 rounded-full bg-teal-600 animate-pulse" />{" "}
                    End-to-End Encryption
                  </h4>
                  <p className="text-xs text-muted-foreground mb-6 relative z-10 pr-10">
                    Enable client-side encryption for your files. Note: This may
                    disable server-side search and previews for encrypted
                    content.
                  </p>
                  <label className="flex items-center gap-4 cursor-pointer group relative z-10">
                    <div className="relative inline-flex items-center">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={e2eEnabled}
                        onChange={(e) => setE2eEnabled(e.target.checked)}
                      />
                      <div className="w-14 h-7 bg-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-6 after:w-6 after:transition-all peer-checked:bg-teal-600 shadow-inner"></div>
                    </div>
                    <span className="text-sm font-bold group-hover:text-teal-600 transition-colors">
                      {e2eEnabled ? "E2E Protection Active" : "Enable Encryption"}
                    </span>
                  </label>
                  {user?.e2e_enabled !== e2eEnabled && (
                    <Button
                      onClick={handleSettingsChange}
                      size="sm"
                      className="mt-6 w-full bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold shadow-md shadow-teal-600/20"
                    >
                      Save Security Context
                    </Button>
                  )}
                </div>

                <div className="p-6 rounded-3xl bg-secondary/5 border border-border/50">
                  <h4 className="font-bold text-base mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-600" /> Smart
                    Suggestions
                  </h4>
                  <label className="flex items-center gap-4 cursor-pointer group">
                    <div className="relative inline-flex items-center">
                      <input
                        type="checkbox"
                        className="sr-only peer"
                        checked={aiSuggestionsEnabled}
                        onChange={(e) => handleAiToggle(e.target.checked)}
                      />
                      <div className="w-12 h-6 bg-secondary peer-focus:outline-none rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-teal-600"></div>
                    </div>
                    <span className="text-sm font-medium group-hover:text-teal-600 transition-colors">
                      Show AI coaching tips
                    </span>
                  </label>
                </div>

                <div className="p-6 rounded-3xl bg-secondary/5 border border-border/50">
                  <h4 className="font-bold text-base mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-600" /> Start
                    Page
                  </h4>
                  <div className="grid grid-cols-2 gap-3">
                    {["home", "my_box"].map((v) => (
                      <button
                        key={v}
                        onClick={() => setStartPage(v)}
                        className={`px-4 py-3 rounded-xl text-sm font-bold border-2 capitalize transition-all ${startPage === v ? "bg-teal-600 text-white border-teal-600 shadow-md" : "border-border hover:border-teal-500/50"}`}
                      >
                        {v.replace("_", " ")}
                      </button>
                    ))}
                  </div>
                  {user?.start_page !== startPage && (
                    <Button
                      onClick={handleSettingsChange}
                      size="sm"
                      className="mt-5 w-full bg-teal-600 text-white rounded-xl"
                    >
                      Save Preference
                    </Button>
                  )}
                </div>

                <div className="p-6 rounded-3xl bg-secondary/5 border border-border/50">
                  <h4 className="font-bold text-base mb-4 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-600" /> PDF
                    Handling
                  </h4>
                  <div className="space-y-3">
                    {[
                      { v: "new_page", label: "Open in New Tab" },
                      { v: "preview", label: "Internal Preview Mode" },
                    ].map(({ v, label }) => (
                      <button
                        key={v}
                        onClick={() => setPdfOpen(v)}
                        className={`w-full text-left px-4 py-3 rounded-xl text-sm font-bold border-2 transition-all ${pdfOpen === v ? "bg-teal-600 text-white border-teal-600" : "border-border hover:border-teal-500/50"}`}
                      >
                        {label}
                      </button>
                    ))}
                    {user?.pdf_open !== pdfOpen && (
                      <Button
                        onClick={handleSettingsChange}
                        size="sm"
                        className="mt-2 w-full bg-teal-600 text-white rounded-xl"
                      >
                        Update PDFs
                      </Button>
                    )}
                  </div>
                </div>
              </section>

              <section className="space-y-10">
                <div className="p-6 rounded-3xl bg-secondary/5 border border-border/50">
                  <h4 className="font-bold text-base mb-2 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-600" /> Trash
                    Auto-Delete
                  </h4>
                  <p className="text-[11px] text-muted-foreground mb-4 font-medium opacity-70 italic">
                    Files are purged after this period.
                  </p>
                  <div className="flex gap-3">
                    {[7, 15, 30].map((v) => (
                      <button
                        key={v}
                        onClick={() => setTrashRetentionDays(v)}
                        className={`flex-1 px-3 py-4 rounded-xl text-xs font-black border-2 transition-all ${trashRetentionDays === v ? "bg-teal-600 text-white border-teal-600 shadow-md" : "bg-background border-border hover:border-teal-500/50"}`}
                      >
                        {v} DAYS
                      </button>
                    ))}
                  </div>
                  {user?.trash_retention_days !==
                    parseInt(trashRetentionDays) && (
                    <Button
                      onClick={handleSettingsChange}
                      size="sm"
                      className="mt-5 w-full bg-teal-600 text-white rounded-xl"
                    >
                      Save Retention
                    </Button>
                  )}
                </div>

                <div className="p-6 rounded-3xl bg-secondary/5 border border-border/50">
                  <h4 className="font-bold text-base mb-8 flex items-center gap-2">
                    <span className="w-2 h-2 rounded-full bg-teal-600" /> Chat
                    Text Size
                  </h4>
                  <div className="relative px-2">
                    <input
                      type="range"
                      min="14"
                      max="22"
                      step="1"
                      value={chatFontSize}
                      onChange={(e) =>
                        setChatFontSize(parseInt(e.target.value))
                      }
                      className="w-full h-2 bg-secondary rounded-full appearance-none accent-teal-600 cursor-pointer"
                    />
                    <div className="flex justify-between mt-4 text-[10px] uppercase font-black tracking-widest text-muted-foreground opacity-50">
                      <span>Fine</span>
                      <span className="text-teal-600 opacity-100">
                        {chatFontSize}PX
                      </span>
                      <span>Enormous</span>
                    </div>
                  </div>
                  {user?.chat_font_size !== parseInt(chatFontSize) && (
                    <Button
                      onClick={handleSettingsChange}
                      size="sm"
                      className="mt-6 w-full bg-teal-600 text-white rounded-xl"
                    >
                      Apply Font Size
                    </Button>
                  )}
                </div>
              </section>
            </div>
          </div>
        </div>
      )}

      {currentTab === "security" && (
        <div className="space-y-10 animate-in fade-in slide-in-from-bottom-2 duration-500">
          <div className="border-b pb-6 border-border w-full sm:w-[80%]">
            <h2 className="text-2xl sm:text-3xl font-bold">Security</h2>
            <p className="text-muted-foreground mt-1 text-sm sm:text-base">
              Secure your credentials and update your account password.
            </p>
          </div>

          <div className="w-full sm:w-[80%]">
            <div className="max-w-md space-y-12">
              {/* 2FA Section */}
              <section className="p-8 rounded-[2.5rem] bg-linear-to-br from-indigo-500/5 to-purple-500/5 border border-indigo-500/10 shadow-xl shadow-indigo-500/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 text-indigo-500/5 group-hover:scale-125 transition-transform">
                  <ShieldCheck size={120} />
                </div>
                
                <div className="flex items-center gap-4 mb-6 relative z-10">
                  <div className={`p-3 rounded-2xl ${twoFactorEnabled ? 'bg-emerald-500/10 text-emerald-500' : 'bg-indigo-500/10 text-indigo-500'}`}>
                    {twoFactorEnabled ? <ShieldCheck size={28} /> : <ShieldAlert size={28} />}
                  </div>
                  <div>
                    <h4 className="text-xl font-bold">Two-Factor Authentication</h4>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest mt-1">
                      {twoFactorEnabled ? 'Account Highly Secured' : 'Security Recommendation'}
                    </p>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-8 relative z-10">
                  Add an extra layer of security to your account by requiring a verification code from your mobile device when you sign in.
                </p>

                <div className="relative z-10">
                  {twoFactorEnabled ? (
                    <Button
                      onClick={() => setIsDisable2FAModalOpen(true)}
                      variant="outline"
                      className="w-full border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-2xl py-6 font-bold transition-all shadow-lg shadow-red-500/5"
                    >
                      Disable 2FA Protection
                    </Button>
                  ) : (
                    <Button
                      onClick={handleSetup2FA}
                      className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl py-7 font-black text-base shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
                    >
                      Enable 2FA Security
                    </Button>
                  )}
                </div>
              </section>

              <div className="h-px bg-border/50" />

              {/* Passkeys Section */}
              <section className="p-8 rounded-[2.5rem] bg-linear-to-br from-indigo-500/5 to-purple-500/5 border border-indigo-500/10 shadow-xl shadow-indigo-500/5 relative overflow-hidden group">
                <div className="absolute top-0 right-0 p-6 text-indigo-500/5 group-hover:scale-125 transition-transform">
                  <Fingerprint size={120} />
                </div>
                
                <div className="flex items-center gap-4 mb-6 relative z-10">
                  <div className="p-3 rounded-2xl bg-indigo-500/10 text-indigo-500">
                    <Fingerprint size={28} />
                  </div>
                  <div>
                    <h4 className="text-xl font-bold">Passkeys</h4>
                    <p className="text-xs text-muted-foreground font-medium uppercase tracking-widest mt-1">
                      Biometric Passwordless Login
                    </p>
                  </div>
                </div>

                <p className="text-sm text-muted-foreground mb-8 relative z-10">
                  Register passkeys on your devices to sign in instantly and securely using Touch ID, Face ID, or hardware security keys.
                </p>

                {/* List of Registered Passkeys */}
                <div className="space-y-4 mb-8 relative z-10">
                  {passkeysLoading ? (
                    <div className="p-4 text-center text-muted-foreground animate-pulse bg-secondary/5 rounded-2xl border border-dashed border-border/50 text-sm">
                      Loading registered passkeys...
                    </div>
                  ) : passkeys.length === 0 ? (
                    <div className="p-6 text-center text-muted-foreground bg-secondary/5 rounded-2xl border border-dashed border-border/50 text-sm">
                      No passkeys registered yet. Add one below!
                    </div>
                  ) : (
                    <div className="space-y-3">
                      {passkeys.map((passkey) => (
                        <div 
                          key={passkey.id}
                          className="p-4 rounded-2xl border border-border/50 bg-secondary/5 flex items-center justify-between group/pk"
                        >
                          <div className="flex items-center gap-3">
                            <div className="p-2 rounded-xl bg-indigo-500/10 text-indigo-500">
                              <Key size={18} />
                            </div>
                            <div>
                              <div className="font-bold text-sm text-foreground">
                                {passkey.name}
                              </div>
                              <div className="text-[11px] text-muted-foreground mt-0.5">
                                Registered {new Date(passkey.created_at).toLocaleDateString()} • Used {passkey.sign_count} times
                              </div>
                            </div>
                          </div>
                          
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleDeletePasskey(passkey.id)}
                            className="rounded-xl text-muted-foreground hover:text-red-500 hover:bg-red-500/10 opacity-0 group-hover/pk:opacity-100 transition-all h-8 w-8"
                            title="Delete Passkey"
                          >
                            <LogOut size={16} className="rotate-180" />
                          </Button>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                {/* Add Passkey Form - isolated to avoid parent re-renders on keystroke */}
                <PasskeyAddForm onRegister={handleRegisterPasskey} isRegistering={isRegisteringPasskey} />
              </section>

              <div className="h-px bg-border/50" />

              {/* Active Sessions Section */}
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xl font-bold">Active Sessions</h4>
                    <p className="text-sm text-muted-foreground">Devices currently logged into your account.</p>
                  </div>
                  {sessions.length > 1 && (
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={handleRevokeOthers}
                      className="border-red-500/20 text-red-500 hover:bg-red-500 hover:text-white rounded-xl text-xs font-bold"
                    >
                      Logout Other Devices
                    </Button>
                  )}
                </div>

                <div className="space-y-3">
                  {sessionsLoading && sessions.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground animate-pulse bg-secondary/5 rounded-3xl border border-dashed border-border">
                      Loading active sessions...
                    </div>
                  ) : (
                    sessions.map((session) => (
                      <div 
                        key={session.id}
                        className={`p-5 rounded-3xl border transition-all duration-300 flex items-center justify-between group ${
                          session.is_current 
                            ? 'bg-teal-600/5 border-teal-600/20 shadow-lg shadow-teal-600/5' 
                            : 'bg-secondary/5 border-border/50 hover:border-teal-500/30'
                        }`}
                      >
                        <div className="flex items-center gap-4">
                          <div className={`p-3 rounded-2xl ${
                            session.is_current ? 'bg-teal-600 text-white' : 'bg-secondary text-muted-foreground group-hover:text-teal-600 group-hover:bg-teal-600/10'
                          } transition-colors`}>
                            {getDeviceIcon(session.device_type)}
                          </div>
                          <div>
                            <div className="flex items-center gap-2">
                              <span className="font-bold">
                                {session.browser} on {session.os}
                              </span>
                              {session.is_current && (
                                <span className="px-2 py-0.5 rounded-full bg-teal-600 text-[10px] font-black text-white uppercase tracking-wider">
                                  This Device
                                </span>
                              )}
                            </div>
                            <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1">
                              <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                                <Globe size={12} className="opacity-50" />
                                {session.ip_address}
                              </div>
                              {(session.city || session.country) && (
                                <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                                  <MapPin size={12} className="opacity-50" />
                                  {session.city}{session.city && session.country ? ', ' : ''}{session.country}
                                </div>
                              )}
                              <div className="flex items-center gap-1 text-[11px] text-muted-foreground font-medium">
                                <Clock size={12} className="opacity-50" />
                                {session.is_current ? 'Active now' : `Last active ${new Date(session.last_activity).toLocaleString()}`}
                              </div>
                            </div>
                          </div>
                        </div>

                        {!session.is_current && (
                          <Button
                            variant="ghost"
                            size="icon"
                            onClick={() => handleRevokeSession(session.id)}
                            className="rounded-xl text-muted-foreground hover:text-red-500 hover:bg-red-500/10 opacity-0 group-hover:opacity-100 transition-all"
                            title="Logout device"
                          >
                            <LogOut size={18} />
                          </Button>
                        )}
                      </div>
                    ))
                  )}
                </div>
              </section>

              <div className="h-px bg-border/50" />

              {/* Security Activity Section */}
              <section className="space-y-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h4 className="text-xl font-bold">Security Activity</h4>
                    <p className="text-sm text-muted-foreground">Recent security events related to your account.</p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      size="sm"
                      onClick={() => dispatch(fetchActivityLogs(1))}
                      disabled={activityLoading}
                      className="bg-transparent border border-indigo-500/20 text-indigo-600 hover:bg-indigo-600 hover:text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-colors"
                    >
                      <RefreshCw size={14} className={activityLoading ? "animate-spin" : ""} />
                      Refresh Logs
                    </Button>
                    {activityLogs.length > 0 && (
                      <Button
                        size="sm"
                        onClick={handleExportLogs}
                        disabled={exportingLogs}
                        className="bg-transparent border border-teal-500/20 text-teal-600 hover:bg-teal-600 hover:text-white rounded-xl text-xs font-bold flex items-center gap-2 transition-colors"
                      >
                        <Download size={14} />
                        {exportingLogs ? "Exporting..." : "Download Logs"}
                      </Button>
                    )}
                  </div>
                </div>

                <div className="space-y-2">
                  {activityLoading && activityLogs.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground animate-pulse bg-secondary/5 rounded-3xl border border-dashed border-border">
                      Loading activity logs...
                    </div>
                  ) : activityLogs.length === 0 ? (
                    <div className="p-8 text-center text-muted-foreground bg-secondary/5 rounded-3xl border border-dashed border-border">
                      No recent security activity.
                    </div>
                  ) : (
                    <>
                      <div className="space-y-2">
                        {activityLogs.map((log) => (
                          <div 
                            key={log.id}
                            className="p-4 rounded-2xl bg-secondary/5 border border-border/50 hover:border-teal-500/20 transition-all flex items-start gap-4 group"
                          >
                            <div className={`p-2 rounded-xl shrink-0 ${
                              log.event_type === 'login' ? 'bg-emerald-500/10 text-emerald-500' :
                              log.event_type === 'failed_login' ? 'bg-red-500/10 text-red-500' :
                              log.event_type === 'password_change' ? 'bg-amber-500/10 text-amber-500' :
                              'bg-indigo-500/10 text-indigo-500'
                            }`}>
                              {log.event_type === 'login' ? <HiOutlineCheckCircle size={18} /> :
                               log.event_type === 'failed_login' ? <HiOutlineExclamation size={18} /> :
                               log.event_type === 'password_change' ? <Shield size={18} /> :
                               <Clock size={18} />}
                            </div>
                            <div className="flex-1 min-w-0">
                              <div className="flex items-center justify-between gap-2">
                                <span className="font-bold text-sm truncate">
                                  {log.description}
                                </span>
                                <span className="text-[10px] text-muted-foreground whitespace-nowrap font-medium">
                                  {new Date(log.timestamp).toLocaleString()}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1 mt-1">
                                <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-medium opacity-70 group-hover:opacity-100 transition-opacity">
                                  <Monitor size={10} />
                                  {log.browser} on {log.os}
                                </div>
                                <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-medium opacity-70 group-hover:opacity-100 transition-opacity">
                                  <Globe size={10} />
                                  {log.ip_address}
                                </div>
                                {(log.city || log.country) && (
                                  <div className="flex items-center gap-1 text-[10px] text-muted-foreground font-medium opacity-70 group-hover:opacity-100 transition-opacity">
                                    <MapPin size={10} />
                                    {log.city}{log.city && log.country ? ', ' : ''}{log.country}
                                  </div>
                                )}
                              </div>
                            </div>
                          </div>
                        ))}
                      </div>

                      {/* Pagination */}
                      {activityPagination && activityPagination.total_pages > 1 && (
                        <div className="flex items-center justify-center gap-2 pt-4">
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={!activityPagination.has_previous || activityLoading}
                            onClick={() => dispatch(fetchActivityLogs(activityPagination.current_page - 1))}
                            className="rounded-xl px-4 py-2 h-auto text-xs font-bold"
                          >
                            Previous
                          </Button>
                          <div className="px-3 py-1 bg-secondary/10 rounded-lg text-xs font-black">
                            {activityPagination.current_page} / {activityPagination.total_pages}
                          </div>
                          <Button
                            variant="ghost"
                            size="sm"
                            disabled={!activityPagination.has_next || activityLoading}
                            onClick={() => dispatch(fetchActivityLogs(activityPagination.current_page + 1))}
                            className="rounded-xl px-4 py-2 h-auto text-xs font-bold"
                          >
                            Next
                          </Button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              </section>

              <div className="h-px bg-border/50" />

              <h4 className="text-xl font-bold mb-2">Change Password</h4>
              <div className="space-y-4">
                <Input
                  type="password"
                  placeholder="Old Password"
                  className="py-6 px-6 rounded-2xl bg-secondary/5 border-border/60 focus:ring-teal-500"
                  value={passwordData.old_password}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      old_password: e.target.value,
                    })
                  }
                />
                <Input
                  type="password"
                  placeholder="New Password"
                  className="py-6 px-6 rounded-2xl bg-secondary/5 border-border/60 focus:ring-teal-500"
                  value={passwordData.new_password}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      new_password: e.target.value,
                    })
                  }
                />
                <Input
                  type="password"
                  placeholder="Confirm New Password"
                  className="py-6 px-6 rounded-2xl bg-secondary/5 border-border/60 focus:ring-teal-500"
                  value={passwordData.confirm_new_password}
                  onChange={(e) =>
                    setPasswordData({
                      ...passwordData,
                      confirm_new_password: e.target.value,
                    })
                  }
                />
              </div>
              <Button
                onClick={handlePasswordSubmit}
                disabled={changingPassword}
                className="flex-2 w-full bg-teal-600 hover:bg-teal-700 text-white py-8 rounded-2xl font-black text-base shadow-xl shadow-teal-600/20 active:scale-95 transition-all"
              >
                {changingPassword ? "Updating..." : "Confirm Password Update"}
              </Button>

              {message && (
                <div className="mt-6 p-5 bg-teal-50 text-teal-700 border border-teal-200 rounded-2xl text-sm font-bold flex items-center gap-3 animate-in fade-in zoom-in-95">
                  <HiOutlineCheckCircle className="shrink-0" size={20} />
                  {message}
                </div>
              )}
              {error && (
                <div className="mt-6 p-5 bg-red-50 text-red-700 border border-red-200 rounded-2xl text-sm font-bold flex items-center gap-3 animate-in shake duration-500">
                  <HiOutlineExclamation className="shrink-0" size={20} />
                  {error}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* 2FA Setup Modal */}
      <Dialog open={is2FAModalOpen} onOpenChange={setIs2FAModalOpen}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl overflow-hidden p-0 bg-background/80 backdrop-blur-xl">
          <div className="p-8 pb-4">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black text-center mb-2">Enable 2FA</DialogTitle>
              <p className="text-center text-sm text-muted-foreground px-4">
                Follow these steps to secure your account with Two-Factor Authentication.
              </p>
            </DialogHeader>
          </div>

          <div className="px-8 py-4 space-y-8">
            <div className="flex flex-col items-center gap-6">
              <div className="relative group">
                <div className="absolute -inset-4 bg-linear-to-r from-indigo-500 to-purple-500 rounded-[2rem] opacity-20 group-hover:opacity-30 blur-xl transition-all duration-500" />
                <div className="relative p-6 bg-white rounded-3xl shadow-inner">
                  {twoFactorSetupData?.provisioning_uri && (
                    <QRCodeSVG 
                      value={twoFactorSetupData.provisioning_uri} 
                      size={200}
                      level="H"
                      includeMargin={false}
                    />
                  )}
                </div>
              </div>
              <div className="text-center space-y-2">
                <p className="text-xs font-black uppercase tracking-widest text-indigo-600">Scan QR Code</p>
                <p className="text-sm text-muted-foreground">Scan this with your authenticator app (Google Authenticator, Authy, etc.)</p>
              </div>
            </div>

            <div className="space-y-4">
              <div className="text-center">
                <p className="text-xs font-black uppercase tracking-widest text-indigo-600 mb-4">Enter 6-digit Code</p>
                <Input
                  value={twoFactorCode}
                  onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="000 000"
                  className="text-center text-3xl font-black tracking-[0.5em] py-8 rounded-2xl bg-secondary/20 border-2 border-indigo-500/20 focus:border-indigo-500 transition-all placeholder:tracking-normal placeholder:text-xl placeholder:opacity-30"
                  maxLength={6}
                  autoFocus
                />
              </div>
            </div>
          </div>

          <DialogFooter className="p-8 pt-4 flex flex-col sm:flex-row gap-4 bg-secondary/5">
            <Button
              variant="ghost"
              onClick={() => setIs2FAModalOpen(false)}
              className="flex-1 rounded-2xl font-bold py-6 hover:bg-red-500/10 hover:text-red-500"
            >
              Cancel
            </Button>
            <Button
              onClick={handleVerify2FASetup}
              disabled={twoFactorCode.length !== 6 || isVerifying2FA}
              className="flex-1 bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl py-6 font-bold shadow-xl shadow-indigo-600/20 disabled:opacity-50 active:scale-95 transition-all"
            >
              {isVerifying2FA ? 'Verifying...' : 'Verify & Enable'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* 2FA Disable Modal */}
      <Dialog open={isDisable2FAModalOpen} onOpenChange={setIsDisable2FAModalOpen}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 bg-background/80 backdrop-blur-xl">
          <div className="p-8 pb-4">
            <DialogHeader>
              <DialogTitle className="text-2xl font-black text-center text-red-500 mb-2">Disable 2FA</DialogTitle>
              <p className="text-center text-sm text-muted-foreground px-4">
                To disable two-factor authentication, please enter the current 6-digit code from your app.
              </p>
            </DialogHeader>
          </div>

          <div className="px-8 py-6">
            <Input
              value={twoFactorCode}
              onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
              placeholder="000 000"
              className="text-center text-3xl font-black tracking-[0.5em] py-8 rounded-2xl bg-red-500/5 border-2 border-red-500/20 focus:border-red-500 transition-all placeholder:tracking-normal placeholder:text-xl placeholder:opacity-30"
              maxLength={6}
              autoFocus
            />
          </div>

          <DialogFooter className="p-8 pt-4 flex flex-col sm:flex-row gap-4 bg-secondary/5">
            <Button
              variant="ghost"
              onClick={() => setIsDisable2FAModalOpen(false)}
              className="flex-1 rounded-2xl font-bold py-6"
            >
              Cancel
            </Button>
            <Button
              onClick={handleDisable2FA}
              disabled={twoFactorCode.length !== 6 || isVerifying2FA}
              className="flex-1 bg-red-500 hover:bg-red-600 text-white rounded-2xl py-6 font-bold shadow-xl shadow-red-500/20 disabled:opacity-50"
            >
              {isVerifying2FA ? 'Disabling...' : 'Confirm Disable'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={showBackupDialog} onOpenChange={setShowBackupDialog}>
        <DialogContent className="sm:max-w-md rounded-3xl border-none shadow-2xl">
          <DialogHeader>
            <DialogTitle className="text-2xl font-bold text-center">
              New Backup Session
            </DialogTitle>
          </DialogHeader>
          <div className="py-6">
            <p className="text-sm text-muted-foreground mb-6 text-center font-medium">
              Name this snapshot (e.g., Project Archive) to easily identify it
              in your backup section later.
            </p>
            <Input
              value={backupFolderName}
              onChange={(e) => setBackupFolderName(e.target.value)}
              placeholder="Session Name"
              className="py-7 px-6 rounded-2xl border-2 focus-visible:ring-teal-600 text-lg font-bold"
              autoFocus
            />
          </div>
          <DialogFooter className="flex flex-col sm:flex-row gap-3 pt-4 border-t border-border/50">
            <Button
              variant="ghost"
              onClick={() => setShowBackupDialog(false)}
              className="rounded-2xl flex-1 font-bold text-muted-foreground hover:bg-secondary/20"
            >
              Cancel
            </Button>
            <Button
              onClick={confirmBackup}
              className="bg-teal-600 hover:bg-teal-700 text-white rounded-2xl flex-2 py-6 font-bold text-lg"
            >
              Start Sync
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={!!passkeyToDeleteId} onOpenChange={(open) => !open && setPasskeyToDeleteId(null)}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 bg-background/85 backdrop-blur-xl">
          <div className="p-8">
            <DialogHeader className="flex flex-col items-center mb-6">
              <div className="w-16 h-16 rounded-3xl bg-red-500/10 text-red-500 flex items-center justify-center mb-4 animate-bounce">
                <ShieldAlert size={36} />
              </div>
              <DialogTitle className="text-2xl font-black text-center text-red-500">Delete Passkey</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-center text-muted-foreground font-medium leading-relaxed">
              Are you sure you want to delete this passkey? You won't be able to use this device to log in to your account anymore.
            </p>
          </div>
          <DialogFooter className="p-8 pt-4 flex flex-col sm:flex-row gap-4 bg-secondary/5 border-t border-border/50">
            <Button
              variant="outline"
              onClick={() => setPasskeyToDeleteId(null)}
              className="w-full sm:w-1/2 rounded-2xl py-6 border-border/50 font-bold hover:bg-secondary transition-all"
            >
              Cancel
            </Button>
            <Button
              onClick={handleConfirmDeletePasskey}
              className="w-full sm:w-1/2 bg-red-600 hover:bg-red-700 text-white rounded-2xl py-6 font-black text-base shadow-xl shadow-red-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <Dialog open={passkeyAlreadyExistsError} onOpenChange={setPasskeyAlreadyExistsError}>
        <DialogContent className="sm:max-w-md rounded-[2.5rem] border-none shadow-2xl p-0 bg-background/85 backdrop-blur-xl">
          <div className="p-8">
            <DialogHeader className="flex flex-col items-center mb-6">
              <div className="w-16 h-16 rounded-3xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center mb-4">
                <Key size={36} />
              </div>
              <DialogTitle className="text-2xl font-black text-center text-foreground">Already Registered</DialogTitle>
            </DialogHeader>
            <p className="text-sm text-center text-muted-foreground font-medium leading-relaxed">
              This passkey is already registered to your account. You can use it to securely log in right away.
            </p>
          </div>
          <DialogFooter className="p-8 pt-4 flex flex-col sm:flex-row gap-4 bg-secondary/5 border-t border-border/50">
            <Button
              onClick={() => setPasskeyAlreadyExistsError(false)}
              className="w-full bg-indigo-600 hover:bg-indigo-700 text-white rounded-2xl py-6 font-black text-base shadow-xl shadow-indigo-600/20 transition-all hover:scale-[1.02] active:scale-[0.98]"
            >
              Got it
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

