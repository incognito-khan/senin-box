"use client";

import React, { useState, useEffect } from "react";
import { 
  Save, 
  Database, 
  Cloud, 
  Settings, 
  Info, 
  ShieldCheck, 
  ArrowLeft,
  Loader2,
  CheckCircle2,
  AlertCircle
} from "lucide-react";
import Link from "next/link";
import { superAdminService } from "@/lib/superAdminService";
import SuperAdminLayout from "@/components/layout/super_admin/layout";

const StorageCard = ({ title, icon: Icon, value, onChange, unit, onUnitChange, description, color }) => (
  <div className="bg-card/50 backdrop-blur-xl border border-border/50 rounded-[2.5rem] p-8 transition-all duration-500 hover:bg-secondary/30 hover:shadow-2xl hover:shadow-button/5 group">
    <div className="flex items-start justify-between mb-8">
      <div className={`w-14 h-14 rounded-2xl bg-linear-to-br ${color} flex items-center justify-center shadow-lg group-hover:scale-110 transition-transform`}>
        <Icon size={28} className="text-white" />
      </div>
      <div className="bg-button/10 text-button text-[10px] font-bold px-3 py-1 rounded-full border border-button/20 uppercase tracking-widest">
        Storage Provider
      </div>
    </div>
    
    <h3 className="text-xl font-bold text-foreground mb-2">{title}</h3>
    <p className="text-sm text-secondary-foreground/60 mb-6 leading-relaxed">
      {description}
    </p>
    
    <div className="flex items-center gap-3">
      <div className="relative flex-1">
        <input
          type="number"
          value={value}
          onChange={(e) => onChange(e.target.value)}
          className="w-full bg-secondary/50 border border-border rounded-2xl py-4 px-6 text-xl font-bold focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground"
          placeholder="0"
        />
      </div>
      <select
        value={unit}
        onChange={(e) => onUnitChange(e.target.value)}
        className="bg-secondary/50 border border-border rounded-2xl py-4 px-4 text-sm font-bold focus:outline-none focus:ring-2 focus:ring-button/50 transition-all text-foreground cursor-pointer"
      >
        <option value="TB">TB</option>
        <option value="GB">GB</option>
      </select>
    </div>
  </div>
);

export default function SettingsPage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState({ type: null, text: "" });
  
  const [settings, setSettings] = useState({
    contabo_storage: 0,
    contabo_unit: "TB",
    backblaze_storage: 0,
    backblaze_unit: "TB",
    management_storage: 0,
    management_unit: "TB"
  });

  const TB = 1024 * 1024 * 1024 * 1024;
  const GB = 1024 * 1024 * 1024;

  useEffect(() => {
    const fetchSettings = async () => {
      try {
        setLoading(true);
        const data = await superAdminService.getSystemSettings();
        
        // Convert bytes from backend to display units
        const contaboRaw = data.contabo_total_storage || 0;
        const backblazeRaw = data.backblaze_total_storage || 0;
        
        const managementRaw = data.management_total_storage || 0;
        
        const contaboUnit = contaboRaw >= TB ? "TB" : "GB";
        const backblazeUnit = backblazeRaw >= TB ? "TB" : "GB";
        const managementUnit = managementRaw >= TB ? "TB" : "GB";
        
        setSettings({
          contabo_storage: contaboUnit === "TB" ? (contaboRaw / TB).toFixed(2) : (contaboRaw / GB).toFixed(2),
          contabo_unit: contaboUnit,
          backblaze_storage: backblazeUnit === "TB" ? (backblazeRaw / TB).toFixed(2) : (backblazeRaw / GB).toFixed(2),
          backblaze_unit: backblazeUnit,
          management_storage: managementUnit === "TB" ? (managementRaw / TB).toFixed(2) : (managementRaw / GB).toFixed(2),
          management_unit: managementUnit
        });
      } catch (err) {
        console.error("Failed to fetch settings:", err);
        setMessage({ type: "error", text: "Failed to load system settings" });
      } finally {
        setLoading(false);
      }
    };
    fetchSettings();
  }, []);

  const handleSave = async () => {
    try {
      setSaving(true);
      setMessage({ type: null, text: "" });
      
      const contaboBytes = Math.round(parseFloat(settings.contabo_storage) * (settings.contabo_unit === "TB" ? TB : GB));
      const backblazeBytes = Math.round(parseFloat(settings.backblaze_storage) * (settings.backblaze_unit === "TB" ? TB : GB));
      const managementBytes = Math.round(parseFloat(settings.management_storage) * (settings.management_unit === "TB" ? TB : GB));
      
      await superAdminService.updateSystemSettings({
        contabo_total_storage: contaboBytes,
        backblaze_total_storage: backblazeBytes,
        management_total_storage: managementBytes
      });
      
      setMessage({ type: "success", text: "System settings updated successfully!" });
      setTimeout(() => setMessage({ type: null, text: "" }), 5000);
    } catch (err) {
      console.error("Failed to save settings:", err);
      setMessage({ type: "error", text: err.message || "Failed to save settings" });
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <SuperAdminLayout>
        <div className="flex items-center justify-center min-h-screen">
          <Loader2 className="w-10 h-10 text-button animate-spin" />
        </div>
      </SuperAdminLayout>
    );
  }

  return (
    <SuperAdminLayout>
      <main className="max-w-[1440px] mx-auto px-6 pt-32 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-1000">
        {/* Header Section */}
        <section className="mb-12">
          <Link 
            href="/SUPER_ADMIN" 
            className="inline-flex items-center gap-2 text-secondary-foreground/60 hover:text-button transition-colors mb-6 group"
          >
            <ArrowLeft size={18} className="group-hover:-translate-x-1 transition-transform" />
            <span className="font-semibold px-1">Back to Overview</span>
          </Link>
          
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-6">
            <div>
              <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-button/10 border border-button/20 text-button text-xs font-medium mb-4">
                <Settings size={14} />
                System Configuration
              </div>
              <h2 className="text-4xl font-bold text-foreground tracking-tight">
                System Settings
              </h2>
              <p className="text-secondary-foreground/70 mt-2 text-lg">
                Manage global parameters and external infrastructure limits.
              </p>
            </div>
            
            <button
              onClick={handleSave}
              disabled={saving}
              className="flex items-center gap-2 px-8 py-4 bg-button hover:opacity-90 rounded-2xl text-base font-bold text-white transition-all shadow-xl shadow-button/20 active:scale-95 disabled:opacity-50"
            >
              {saving ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />}
              Save All Changes
            </button>
          </div>
        </section>

        {/* Status Message */}
        {message.text && (
          <div className={`mb-8 p-6 rounded-3xl border flex items-center gap-4 animate-in slide-in-from-top-4 duration-500 ${
            message.type === "success" 
              ? "bg-emerald-500/10 border-emerald-500/20 text-emerald-500" 
              : "bg-red-500/10 border-red-500/20 text-red-500"
          }`}>
            {message.type === "success" ? <CheckCircle2 size={24} /> : <AlertCircle size={24} />}
            <span className="font-bold">{message.text}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
          {/* Storage Limits Section */}
          <div className="space-y-8">
            <div className="flex items-center gap-4 mb-4">
              <div className="w-12 h-12 bg-button/10 rounded-2xl flex items-center justify-center text-button">
                <Cloud size={24} />
              </div>
              <div>
                <h3 className="text-2xl font-bold text-foreground">Infrastructure Limits</h3>
                <p className="text-sm text-secondary-foreground/60">Define the total available capacity for storage providers.</p>
              </div>
            </div>
            
            <div className="grid grid-cols-1 gap-6">
              <StorageCard
                title="Contabo Storage"
                icon={Database}
                value={settings.contabo_storage}
                unit={settings.contabo_unit}
                onChange={(val) => setSettings({ ...settings, contabo_storage: val })}
                onUnitChange={(u) => setSettings({ ...settings, contabo_unit: u })}
                description="The primary object storage provider for individual and corporate file uploads."
                color="from-blue-500 to-indigo-600"
              />
              
              <StorageCard
                title="Backblaze B2"
                icon={Cloud}
                value={settings.backblaze_storage}
                unit={settings.backblaze_unit}
                onChange={(val) => setSettings({ ...settings, backblaze_storage: val })}
                onUnitChange={(u) => setSettings({ ...settings, backblaze_unit: u })}
                description="Secondary storage provider used for long-term backups and archive recovery features."
                color="from-orange-500 to-red-600"
              />

              <StorageCard
                title="Management Bucket"
                icon={ShieldCheck}
                value={settings.management_storage}
                unit={settings.management_unit}
                onChange={(val) => setSettings({ ...settings, management_storage: val })}
                onUnitChange={(u) => setSettings({ ...settings, management_unit: u })}
                description="Dedicated Backblaze bucket for high-security administrative and platform management data."
                color="from-purple-500 to-fuchsia-600"
              />
            </div>
          </div>

          {/* Additional Settings Info */}
          <div className="lg:pl-8">
            <div className="bg-secondary/30 border border-border/50 rounded-[3rem] p-10 h-full relative overflow-hidden">
              <div className="absolute top-0 right-0 p-10 text-secondary-foreground/5 opacity-10">
                <ShieldCheck size={200} />
              </div>
              
              <div className="relative z-10 h-full flex flex-col">
                <div className="flex items-center gap-3 mb-8">
                  <div className="p-2 bg-amber-500/10 rounded-lg text-amber-500">
                    <Info size={20} />
                  </div>
                  <h4 className="text-xl font-bold text-foreground">Important Information</h4>
                </div>
                
                <div className="space-y-6 flex-1">
                  <div className="pb-6 border-b border-border/50">
                    <p className="text-sm font-bold text-foreground mb-2 uppercase tracking-wide">Storage Calculations</p>
                    <p className="text-secondary-foreground/70 text-sm leading-relaxed">
                      These values are used to calculate system-wide storage availability and progress bars shown in the admin dashboard. 
                      Changes here do not affect actual hardware limits but impact how the system reports utilization.
                    </p>
                  </div>
                  
                  <div className="pb-6 border-b border-border/50">
                    <p className="text-sm font-bold text-foreground mb-2 uppercase tracking-wide">Unit Conversion</p>
                    <p className="text-secondary-foreground/70 text-sm leading-relaxed">
                      All values are converted and stored as precise bytes in the database. 1 TB is calculated as 1,024 GB.
                    </p>
                  </div>
                  
                  <div>
                    <p className="text-sm font-bold text-foreground mb-2 uppercase tracking-wide">Audit Logging</p>
                    <p className="text-secondary-foreground/70 text-sm leading-relaxed">
                      Every modification to these infrastructure settings is logged for security auditing. 
                      Changes will be visible in the Audit Logs section with details of before and after values.
                    </p>
                  </div>
                </div>
                
                <div className="mt-10 p-6 bg-button/5 border border-button/10 rounded-2xl">
                  <p className="text-xs text-secondary-foreground/60 italic leading-relaxed">
                    "Setting precise storage limits ensures that the platform's financial and operational scaling stays within projected budgets."
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </main>
    </SuperAdminLayout>
  );
}
