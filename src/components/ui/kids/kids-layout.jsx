"use client";

import React, { useState, useEffect } from "react";
import { useRouter, usePathname, useParams } from "next/navigation";
import Link from "next/link";
import Image from "next/image";
import { cn } from "@/lib/utils";
import ThemeToggle from "@/components/theme/theme-toggle";
import {
  isKidsAuthenticated,
  getStoredKidsUser,
  kidsLogout,
  getSchoolDetails,
} from "@/lib/kidsService";

// Reusable layout component for kids dashboard pages
export default function KidsLayout({
  children,
  school,
  title,
  breadcrumbs = [],
  actions,
}) {
  const router = useRouter();
  const pathname = usePathname();
  const params = useParams();
  const schoolId = params.schoolId;
  const [user, setUser] = useState(null);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [member, setMember] = useState(null);

  useEffect(() => {
    const applyBranding = (data) => {
      if (data?.primary_color) {
        document.documentElement.style.setProperty(
          "--kids-primary",
          data.primary_color,
        );
        document.documentElement.style.setProperty(
          "--kids-sidebar-active",
          data.primary_color,
        );
      }
      if (data?.secondary_color) {
        document.documentElement.style.setProperty(
          "--kids-secondary",
          data.secondary_color,
        );
      }
    };

    if (school) {
      applyBranding(school);
    } else if (member) {
      applyBranding(member);
    }
  }, [school, member]);

  useEffect(() => {
    const checkAuth = () => {
      const authenticated = isKidsAuthenticated();
      setIsAuthenticated(authenticated);
      if (authenticated) {
        setUser(getStoredKidsUser());
      } else {
        router.push("/kids");
      }
    };

    const loadData = async () => {
      const schoolData = await getSchoolDetails(schoolId);
      setMember(schoolData);
    };
    checkAuth();
    loadData();
  }, [router]);

  const handleLogout = async () => {
    await kidsLogout();
    router.push("/kids");
  };

  const roleMenus = {
    principal: [
      {
        href: `/kids/school/${schoolId}`,
        icon: "🏠",
        label: "Dashboard",
        exact: true,
      },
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
      // { href: `/kids/school/${schoolId}/files`, icon: "📁", label: "Files" },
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
      {
        href: `/kids/school/${schoolId}`,
        icon: "🏠",
        label: "Dashboard",
        exact: true,
      },
      {
        href: `/kids/school/${schoolId}/my-classrooms`,
        icon: "🏫",
        label: "My Classrooms",
      },
      {
        href: `/kids/school/${schoolId}/my-files`,
        icon: "📁",
        label: "My Files",
      },
      {
        href: `/kids/school/${schoolId}/submissions`,
        icon: "📝",
        label: "Submissions",
      },
      {
        href: `/kids/school/${schoolId}/announcements`,
        icon: "📢",
        label: "Announcements",
      },
      {
        href: `/kids/school/${schoolId}/profile`,
        icon: "👤",
        label: "My Profile",
      },
    ],
    student: [
      {
        href: `/kids/school/${schoolId}`,
        icon: "🏠",
        label: "Dashboard",
        exact: true,
      },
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
        href: `/kids/school/${schoolId}/my-files`,
        icon: "📁",
        label: "My Files",
      },
      {
        href: `/kids/school/${schoolId}/assignments`,
        icon: "📋",
        label: "Assignments",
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

  const isActive = (item) => {
    if (item.exact) {
      return pathname === item.href;
    }
    return pathname.startsWith(item.href);
  };

  return (
    <div className="min-h-screen bg-background">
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

      {/* Desktop Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 h-screen bg-kids-sidebar border-r border-border flex flex-col shadow-lg z-40 transition-all duration-300",
          sidebarCollapsed ? "w-20" : "w-72",
          "hidden lg:flex",
        )}
      >
        {/* Logo */}
        <div className="p-4 border-b border-border">
          <Link href="/kids" className="flex items-center gap-3">
            {/* <Image
              src="/Senin-Kids-logo.png"
              alt="Senin Kids"
              width={48}
              height={48}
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
          <div
            className={cn(
              "px-4 py-3 border-b border-border",
              sidebarCollapsed && "px-2",
            )}
          >
            <div
              className={cn(
                "flex items-center gap-3",
                sidebarCollapsed && "justify-center",
              )}
            >
              {/* <div
                className="w-10 h-10 rounded-xl flex items-center justify-center text-xl flex-shrink-0"
                style={{ backgroundColor: school.primary_color + "20" }}
              >
                {school.logo_emoji || "🏫"}
              </div> */}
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
        <nav className="flex-1 p-3 overflow-y-auto">
          <ul className="space-y-1">
            {menuItems.map((item) => {
              const active = isActive(item);
              return (
                <li key={item.href}>
                  <Link
                    href={item.href}
                    className={cn(
                      "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                      active
                        ? "bg-kids-sidebar-active text-kids-sidebar-active-foreground shadow-lg shadow-kids-sidebar-active/30"
                        : "text-foreground hover:bg-kids-sidebar-active/10 hover:text-kids-sidebar-active",
                      sidebarCollapsed && "justify-center px-2",
                    )}
                    title={sidebarCollapsed ? item.label : undefined}
                  >
                    {/* <span className="text-xl">{item.icon}</span> */}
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
        <div className="p-3 border-t border-border">
          <div
            className={cn(
              "flex items-center gap-3 mb-3",
              sidebarCollapsed && "justify-center",
            )}
          >
            {/* <div
              className="w-10 h-10 rounded-full flex items-center justify-center text-lg flex-shrink-0"
              style={{ backgroundColor: member?.avatar_color || "#7A48E6" }}
            >
              {member?.avatar_emoji || "🎒"}
            </div> */}
            {!sidebarCollapsed && (
              <div className="flex-1 min-w-0 ml-7">
                <p className="font-semibold text-foreground truncate text-sm">
                  {member?.full_name || user?.first_name || "User"}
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
                {/* <span>🔄</span> */}
                Switch
              </Link>
              <button
                onClick={handleLogout}
                className="flex items-center justify-center gap-2 px-3 py-2 rounded-xl bg-card text-red-500 text-xs font-medium transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
              >
                {/* <span>🚪</span> */}
                Logout
              </button>
            </div>
          ) : (
            <button
              onClick={handleLogout}
              className="w-full flex items-center justify-center p-2 rounded-xl bg-card text-red-500 transition-colors hover:bg-red-50 dark:hover:bg-red-900/20"
              title="Logout"
            >
              {/* <span>🚪</span> */}
              Logout
            </button>
          )}
        </div>

        {/* Collapse Toggle */}
        <button
          onClick={() => setSidebarCollapsed(!sidebarCollapsed)}
          className="absolute -right-3 top-1/2 -translate-y-1/2 w-6 h-6 rounded-full bg-kids-primary text-white flex items-center justify-center text-xs shadow-lg hover:scale-110 transition-transform"
        >
          {sidebarCollapsed ? "→" : "←"}
        </button>
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div className="lg:hidden fixed inset-0 z-40">
          <div
            className="absolute inset-0 bg-black/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="absolute left-0 top-0 h-full w-72 bg-sidebar shadow-xl animate-in slide-in-from-left">
            {/* Mobile sidebar content - same as desktop */}
            <div className="p-4 border-b border-border flex items-center justify-between">
              <Link href="/kids" className="flex items-center gap-3">
                <Image
                  src="/Senin-Kids-logo.png"
                  alt="Senin Kids"
                  width={40}
                  height={40}
                  className="rounded-xl"
                />
                <span className="font-bold text-kids-primary">Senin Kids</span>
              </Link>
              <button
                onClick={() => setMobileMenuOpen(false)}
                className="w-8 h-8 rounded-lg bg-card flex items-center justify-center"
              >
                ✕
              </button>
            </div>

            {school && (
              <div className="px-4 py-3 border-b border-border">
                <div className="flex items-center gap-3">
                  {/* <div className="w-10 h-10 rounded-xl bg-kids-primary/10 flex items-center justify-center text-xl">
                    🏫
                  </div> */}
                  <div className="flex-1 min-w-0">
                    <p className="font-semibold text-foreground truncate text-sm">
                      {school.name}
                    </p>
                    <p className="text-xs text-foreground/60">
                      {school.school_code}
                    </p>
                  </div>
                </div>
              </div>
            )}

            <nav className="flex-1 p-3 overflow-y-auto">
              <ul className="space-y-1">
                {menuItems.map((item) => {
                  const active = isActive(item);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "flex items-center gap-3 px-4 py-3 rounded-xl transition-all duration-200",
                          "hover:bg-kids-primary/10 hover:text-kids-primary",
                          active
                            ? "bg-kids-primary text-white"
                            : "text-foreground",
                        )}
                      >
                        <span className="text-xl">{item.icon}</span>
                        <span className="font-medium">{item.label}</span>
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </nav>

            <div className="p-3 border-t border-border">
              <button
                onClick={() => {
                  setMobileMenuOpen(false);
                  handleLogout();
                }}
                className="w-full flex items-center justify-center gap-2 px-4 py-3 rounded-xl bg-red-50 dark:bg-red-900/20 text-red-500 font-medium"
              >
                {/* <span>🚪</span> */}
                Logout
              </button>
            </div>
          </aside>
        </div>
      )}

      {/* Main Content */}
      <main
        className={cn(
          "transition-all duration-300 pt-16 lg:pt-0",
          sidebarCollapsed ? "lg:ml-20" : "lg:ml-72",
        )}
      >
        {/* Top Bar */}
        <header className="hidden lg:flex sticky top-0 z-30 bg-background/95 backdrop-blur border-b border-border h-16 items-center justify-between px-6">
          <div className="flex items-center gap-4">
            {/* Breadcrumbs */}
            <nav className="flex items-center gap-2 text-sm">
              <Link
                href="/kids/dashboard"
                className="text-foreground/60 hover:text-foreground"
              >
                Home
              </Link>
              {breadcrumbs.map((crumb, index) => (
                <React.Fragment key={index}>
                  <span className="text-foreground/40">/</span>
                  {crumb.href ? (
                    <Link
                      href={crumb.href}
                      className="text-foreground/60 hover:text-foreground"
                    >
                      {crumb.label}
                    </Link>
                  ) : (
                    <span className="text-foreground font-medium">
                      {crumb.label}
                    </span>
                  )}
                </React.Fragment>
              ))}
            </nav>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex items-center gap-2 text-sm text-foreground/60">
              <span>{user?.email}</span>
            </div>
            <ThemeToggle />
            <button
              onClick={handleLogout}
              className="flex items-center gap-2 px-4 py-2 rounded-xl bg-card hover:bg-card/80 text-foreground font-medium transition-colors text-sm"
            >
              {/* <span>🚪</span> */}
              Logout
            </button>
          </div>
        </header>

        {/* Page Content */}
        <div className="p-4 lg:p-6">
          {/* Page Header */}
          {title && (
            <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 mb-6">
              <h1 className="text-2xl lg:text-3xl font-bold text-foreground">
                {title}
              </h1>
              {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
            </div>
          )}

          {children}
        </div>
      </main>
    </div>
  );
}

// Header component for simpler pages
export function KidsPageHeader({ title, subtitle, icon, actions, children }) {
  return (
    <div className="bg-kids-primary text-white rounded-2xl lg:rounded-3xl p-6 lg:p-8 mb-6 relative overflow-hidden">
      <div className="relative z-10">
        {subtitle && (
          <p className="text-sm lg:text-base text-white/80 mb-1 flex items-center gap-2">
            {/* {icon && <span>{icon}</span>} */}
            {subtitle}
          </p>
        )}
        <h1 className="text-2xl lg:text-4xl font-bold mb-2">{title}</h1>
        {children}
        {actions && <div className="flex flex-wrap gap-3 mt-4">{actions}</div>}
      </div>
      <div className="absolute right-4 lg:right-8 top-1/2 -translate-y-1/2 text-6xl lg:text-9xl opacity-20">
        {icon || "📚"}
      </div>
    </div>
  );
}

// Grid layout for cards
export function KidsGrid({ children, cols = 3 }) {
  const colsClass = {
    1: "grid-cols-1",
    2: "grid-cols-1 md:grid-cols-2",
    3: "grid-cols-1 md:grid-cols-2 lg:grid-cols-3",
    4: "grid-cols-1 md:grid-cols-2 lg:grid-cols-4",
  };

  return (
    <div className={cn("grid gap-4 lg:gap-6", colsClass[cols] || colsClass[3])}>
      {children}
    </div>
  );
}

// Section component
export function KidsSection({ title, icon, action, children, className }) {
  return (
    <section className={cn("mb-6 lg:mb-8", className)}>
      <div className="flex items-center justify-between mb-4">
        <h2 className="text-xl lg:text-2xl font-bold text-foreground flex items-center gap-2">
          {icon && <span>{icon}</span>}
          {title}
        </h2>
        {action}
      </div>
      {children}
    </section>
  );
}

// Tab navigation
export function KidsTabs({ tabs, activeTab, onChange }) {
  return (
    <div className="flex gap-2 mb-6 overflow-x-auto pb-2">
      {tabs.map((tab) => (
        <button
          key={tab.id}
          onClick={() => onChange(tab.id)}
          className={cn(
            "flex items-center gap-2 px-4 py-2 rounded-xl font-medium transition-all whitespace-nowrap",
            activeTab === tab.id
              ? "bg-kids-primary text-white shadow-lg shadow-kids-primary/30"
              : "bg-card text-foreground hover:bg-kids-primary/10",
          )}
        >
          {/* {tab.icon && <span>{tab.icon}</span>} */}
          {tab.label}
          {tab.count !== undefined && (
            <span
              className={cn(
                "text-xs px-2 py-0.5 rounded-full",
                activeTab === tab.id
                  ? "bg-white/20"
                  : "bg-kids-primary/10 text-kids-primary",
              )}
            >
              {tab.count}
            </span>
          )}
        </button>
      ))}
    </div>
  );
}
