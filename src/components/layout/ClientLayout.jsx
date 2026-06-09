"use client";

import { usePathname } from "next/navigation";
import { useState, useEffect } from "react";
import Sidebar from "./sidebar";
import Header from "./header";
import ReduxProvider from "@/store/ReduxProvider";
import { useAppSelector } from "@/store/hooks";
import UploadProgressIndicator from "@/components/ui/upload-progress-indicator";
import ToastContainer from "@/components/ui/ToastContainer";
import OrganizationWelcomePopup from "@/components/ui/organization-welcome-popup";
import { organizationService } from "@/lib/organizationService";
import ChatBot from "@/components/ui/chatbot";
import StorageSummarySidebar from "@/components/ui/storage-summary-sidebar";
import ChatNotificationListener from "@/components/chat/ChatNotificationListener";

function LayoutContent({ 
  children, 
  pathname, 
  isSidebarOpen, 
  toggleSidebar,
  isStorageSidebarOpen,
  toggleStorageSidebar
}) {
  const { isAuthenticated, user } = useAppSelector(
    (state) => state.auth,
  );
  const activeOrganization = useAppSelector((state) => state.organization.activeOrganization);
  const isContextPanelOpen = useAppSelector((state) => state.ui.isContextPanelOpen);
  const isProtectedRoute = pathname.startsWith("/dashboard");
  const isLandingPage = pathname === "/Senin-Box";
  const isStaticPages =
    pathname === "/help" || pathname === "/terms-and-conditions";
  const isKidsRoute = pathname.startsWith("/kids");
  const showSidebar =
    !pathname.startsWith("/auth") &&
    !pathname.startsWith("/shared") &&
    !pathname.startsWith("/family/accept-invitation") &&
    !pathname.startsWith("/Senin-Box/success") &&
    !pathname.startsWith("/Senin-Box/cancel") &&
    !pathname.startsWith("/SUPER_ADMIN") &&
    !pathname.startsWith("/download") &&
    !isLandingPage &&
    !isStaticPages &&
    !isKidsRoute &&
    (!isProtectedRoute || isAuthenticated);

  const showStorageSidebar = showSidebar;

  // Welcome popup state for organization users
  const [showWelcomePopup, setShowWelcomePopup] = useState(false);
  const [organizationName, setOrganizationName] = useState("");

  // Check if org user needs to see welcome popup
  useEffect(() => {
    const checkWelcomePopup = async () => {
      // Check localStorage first (immediate dismissal)
      const welcomeSeenLocally =
        localStorage.getItem("org_welcome_seen") === "true";

      if (
        isAuthenticated &&
        user &&
        (user.user_type === "org_admin" || user.user_type === "org_member") &&
        !user.has_seen_welcome &&
        !welcomeSeenLocally &&
        !pathname.startsWith("/dashboard/pricing") &&
        !pathname.startsWith("/SUPER_ADMIN")
      ) {
        try {
          // If we already have it in Redux, use it
          if (activeOrganization) {
            setOrganizationName(activeOrganization.name);
            setShowWelcomePopup(true);
            return;
          }

          // Fallback fetch (will be deduped by the service)
          const orgResult = await organizationService.getOrganization();
          if (orgResult.success) {
            setOrganizationName(orgResult.organization.name);
            setShowWelcomePopup(true);
          }
        } catch (error) {
          console.error(
            "Failed to fetch organization for welcome popup:",
            error,
          );
        }
      }
    };

    checkWelcomePopup();
  }, [isAuthenticated, user]);

  const handleCloseWelcomePopup = () => {
    setShowWelcomePopup(false);
    // Update local storage user
    if (user) {
      const updatedUser = { ...user, has_seen_welcome: true };
      localStorage.setItem("user", JSON.stringify(updatedUser));
    }
  };

  // Close sidebar on mobile when route changes
  useEffect(() => {
    if (window.innerWidth < 1024) {
      toggleSidebar && isSidebarOpen && toggleSidebar();
    }
  }, [pathname]);

  return (
    <div className="min-h-screen">
      {showSidebar && (
        <Sidebar isOpen={isSidebarOpen} toggleSidebar={toggleSidebar} />
      )}
      {/* Mobile overlay when sidebar is open */}
      {showSidebar && isSidebarOpen && (
        <div
          className="fixed inset-0 bg-black/50 z-30 lg:hidden"
          onClick={toggleSidebar}
        />
      )}
      <div
        className={`transition-all duration-300 flex flex-col min-h-screen ${
          showSidebar 
            ? (isSidebarOpen 
                ? (isContextPanelOpen ? "lg:ml-80 ml-0" : "lg:ml-16 ml-0") 
                : "ml-0") 
            : ""
        } ${showStorageSidebar && isStorageSidebarOpen ? "xl:mr-72" : "mr-0"}`}
      >
        {showSidebar && (
          <Header
            searchShow={
              pathname === "/dashboard" ||
              pathname === "/dashboard/my-box" ||
              pathname === "/dashboard/profile" ||
              pathname === "/dashboard/settings" ||
              pathname === "/dashboard/chat"
                ? false
                : true
            }
            toggleSidebar={toggleSidebar}
            isSidebarOpen={isSidebarOpen}
            toggleStorageSidebar={toggleStorageSidebar}
            showStorageSidebarToggle={showStorageSidebar}
          />
        )}
        <main className="overflow-auto scrollbar-hide flex-1">{children}</main>
      </div>

      {showStorageSidebar && (
        <StorageSummarySidebar
          isOpen={isStorageSidebarOpen}
          onClose={toggleStorageSidebar}
        />
      )}

      {/* Organization Welcome Popup */}
      <OrganizationWelcomePopup
        isOpen={showWelcomePopup}
        onClose={handleCloseWelcomePopup}
        organizationName={organizationName}
      />
    </div>
  );
}

import { ViewProvider } from "@/context/ViewContext";

export default function ClientLayout({ children }) {
  const pathname = usePathname();
  const [isSidebarOpen, setSidebarOpen] = useState(false);
  const [isStorageSidebarOpen, setStorageSidebarOpen] = useState(false);

  // Initial state and resize handling
  useEffect(() => {
    const handleResize = () => {
      const windowWidth = window.innerWidth;
      const isMobile = windowWidth < 1024;
      const isDesktop = windowWidth >= 1280; // xl screens
      
      // On mobile, sidebar is an overlay and should be closed by default
      if (isMobile) {
        setSidebarOpen(false);
        setStorageSidebarOpen(false);
      } else {
        // On desktop, the icon rail is always visible
        setSidebarOpen(true);
        // On xl screens, storage sidebar is fixed on right side
        setStorageSidebarOpen(isDesktop);
      }
    };

    // Set initial state
    handleResize();

    window.addEventListener("resize", handleResize);
    return () => window.removeEventListener("resize", handleResize);
  }, []);

  const toggleSidebar = () => setSidebarOpen((prev) => !prev);
  const toggleStorageSidebar = () => setStorageSidebarOpen((prev) => !prev);

  return (
    <ReduxProvider>
      <ViewProvider>
        <LayoutContent
          pathname={pathname}
          isSidebarOpen={isSidebarOpen}
          toggleSidebar={toggleSidebar}
          isStorageSidebarOpen={isStorageSidebarOpen}
          toggleStorageSidebar={toggleStorageSidebar}
        >
          {children}
        </LayoutContent>
        <UploadProgressIndicator />
        <ToastContainer />
        <ChatNotificationListener />
        {pathname !== "/dashboard/chat" && <ChatBot />}
      </ViewProvider>
    </ReduxProvider>
  );
}
