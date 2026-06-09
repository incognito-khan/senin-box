"use client";

import React, { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { getSchoolDetails } from "@/lib/kidsService";
import { useParams } from "next/navigation";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/theme/theme-toggle";

export default function KidsSidebar({ school, onLogout }) {
  const pathname = usePathname();
  const params = useParams();
  const schoolId = params.schoolId;

  const [member, setMember] = useState(null);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const loadData = async () => {
    const schoolData = await getSchoolDetails(schoolId);
    setMember(schoolData);
  };

  useEffect(() => {
    loadData();
  }, [schoolId]);

  const roleMenus = {
    principal: [
      { href: `/kids/school/${schoolId}`, icon: "🏠", label: "Dashboard" },
      {
        href: `/kids/school/${schoolId}/classrooms`,
        icon: "🏫",
        label: "Classrooms",
      },
      {
        href: `/kids/school/${schoolId}/teachers`,
        icon: "👩‍🏫",
        label: "Teachers",
      },
      {
        href: `/kids/school/${schoolId}/students`,
        icon: "🎒",
        label: "Students",
      },
      {
        href: `/kids/school/${schoolId}/invitations`,
        icon: "✉️",
        label: "Invitations",
      },
      {
        href: `/kids/school/${schoolId}/settings`,
        icon: "⚙️",
        label: "Settings",
      },
    ],
    teacher: [
      { href: `/kids/school/${schoolId}`, icon: "🏠", label: "Dashboard" },
      {
        href: `/kids/school/${schoolId}/my-classrooms`,
        icon: "🏫",
        label: "My Classrooms",
      },
      {
        href: `/kids/school/${schoolId}/submissions`,
        icon: "📝",
        label: "Submissions",
      },
      {
        href: `/kids/school/${schoolId}/profile`,
        icon: "👤",
        label: "My Profile",
      },
    ],
    student: [
      { href: `/kids/school/${schoolId}`, icon: "🏠", label: "Dashboard" },
      {
        href: `/kids/school/${schoolId}/my-classes`,
        icon: "🏫",
        label: "My Classes",
      },
      {
        href: `/kids/school/${schoolId}/join-classroom`,
        icon: "🔑",
        label: "Join Classroom",
      },
      {
        href: `/kids/school/${schoolId}/assignments`,
        icon: "📋",
        label: "Assignments",
      },
      {
        href: `/kids/school/${schoolId}/my-files`,
        icon: "📁",
        label: "My Files",
      },
      {
        href: `/kids/school/${schoolId}/profile`,
        icon: "👤",
        label: "My Profile",
      },
    ],
  };

  const menuItems = school
    ? roleMenus[member?.my_role] || roleMenus.student
    : [];

  return (
    <>
      {/* Mobile Header */}
      <header className="lg:hidden fixed top-0 left-0 right-0 h-16 bg-background border-b border-border flex items-center justify-between px-4 z-50">
        <button
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          className="w-10 h-10 rounded-xl bg-card flex items-center justify-center text-xl"
        >
          {mobileMenuOpen ? "✕" : "☰"}
        </button>
        <Link href="/kids" className="flex items-center gap-2">
          {/* <Image
                  src="/Senin-Kids-logo.png"
                  alt="Senin Kids"
                  width={32}
                  height={32}
                  className="rounded-lg"
                /> */}
          <span className="font-bold text-foreground ml-4">Senin Kids</span>
        </Link>
        <ThemeToggle />
      </header>

      <aside
        className={cn(
          "fixed left-0 top-0 h-screen bg-kids-sidebar border-r border-border flex flex-col shadow-lg z-40 transition-all duration-300",
          sidebarCollapsed ? "w-20" : "w-72",
          "hidden lg:flex",
        )}
      >
        {/* Logo */}
        <div className="p-6 border-b border-border">
          <Link href="/kids" className="flex items-center gap-3">
            {/* <img
            src="/Senin-Kids-logo.png"
            alt="Senin Kids"
            className="w-12 h-12 rounded-2xl"
          /> */}
            {!sidebarCollapsed && (
              <div className="ml-4">
                <h1 className="font-bold text-xl text-foreground">
                  Senin Kids
                </h1>
                <p className="text-xs text-foreground/60">Learning Made Fun!</p>
              </div>
            )}
          </Link>
        </div>

        {/* School Info */}
        {school && (
          <div className="px-6 py-4 border-b border-border">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-kids-primary/10 flex items-center justify-center text-xl">
                🏫
              </div>
              {!sidebarCollapsed && (
                <div className="flex-1 min-w-0">
                  <p className="font-semibold text-foreground truncate text-sm">
                    {school.name}
                  </p>
                  <p className="text-xs text-foreground/60">
                    {school.school_code}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Navigation */}
        <nav className="flex-1 p-4 overflow-y-auto">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const isActive = pathname === item.href;
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                      isActive
                        ? "bg-kids-sidebar-active text-kids-sidebar-active-foreground shadow-lg shadow-kids-sidebar-active/30"
                        : "text-foreground hover:bg-kids-sidebar-active/10 hover:text-kids-sidebar-active",
                      sidebarCollapsed && "justify-center px-2",
                    )}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    <span className="text-xl">{item.icon}</span>
                    {!sidebarCollapsed && (
                      <span className="font-medium">{item.label}</span>
                    )}
                  </Link>
                </li>
              );
            })}
          </ul>
        </nav>

        {/* User Profile */}
        <div
          className={cn(
            "p-4 border-t border-gray-100",
            sidebarCollapsed && "justify-center",
          )}
        >
          <div className="flex items-center gap-3 mb-4">
            <div
              className="w-12 h-12 rounded-full flex items-center justify-center text-xl"
              style={{ backgroundColor: member?.avatar_color || "#7A48E6" }}
            >
              {member?.avatar_emoji || "🎒"}
            </div>
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0">
                <p className="font-semibold text-foreground truncate text-sm">
                  {member?.full_name || "User"}
                </p>
                <p className="text-xs text-foreground/60 capitalize flex items-center gap-1">
                  {member?.role === "principal" && "👑"}
                  {member?.role === "teacher" && "👩‍🏫"}
                  {member?.role === "student" && "🎒"}
                  {member?.role || "User"}
                </p>
              </div>
            )}
          </div>

          {!sidebarCollapsed ? (
            <div className="grid grid-cols-2 gap-2">
              <Link
                href="/kids/dashboard"
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-card text-foreground text-xs font-medium transition-colors hover:bg-card/80"
              >
                <span>🔄</span>
                Switch
              </Link>
              <button className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-card text-red-500 text-xs font-medium transition-colors hover:bg-red-50 dark:hover:bg-red-900/20">
                <span>🚪</span>
                Logout
              </button>
            </div>
          ) : null}
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-kids-primary text-white flex items-center justify-center text-xs shadow-lg hover:scale-110 transition-transform"
        >
          {sidebarCollapsed ? "→" : "←"}
        </button>
      </aside>
    </>
  );
}

// Top navigation for mobile
export function KidsTopNav({ school, member, onMenuClick }) {
  return (
    <header className="fixed top-0 left-0 right-0 h-16 bg-sidebar border-b border-border flex items-center justify-between px-4 z-30 lg:hidden">
      <button
        onClick={onMenuClick}
        className="w-10 h-10 rounded-xl bg-gray-100 flex items-center justify-center text-xl"
      >
        ☰
      </button>

      <div className="flex items-center gap-2">
        <img
          src="/Senin-Kids-logo.png"
          alt="Senin Kids"
          className="w-8 h-8 rounded-xl"
        />
        <span className="font-bold text-kids-primary">Senin Kids</span>
      </div>

      <div
        className="w-10 h-10 rounded-full flex items-center justify-center"
        style={{ backgroundColor: member?.avatar_color || "#7A48E6" }}
      >
        {member?.avatar_emoji || "🎒"}
      </div>
    </header>
  );
}
