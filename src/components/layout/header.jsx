"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { Input } from "../ui/input";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import {
  Grid,
  Settings,
  HelpCircle,
  User,
  Search,
  Menu,
  ChevronLeft,
  LogOut,
  Building2,
  Users,
  PieChart,
  ShieldCheck,
} from "lucide-react";
import ThemeToggle from "../theme/theme-toggle";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { logout, fetchUserProfile } from "@/store/slices/authSlice";
import Link from "next/link";
import { LayoutGrid as MdApps } from "lucide-react";
import UnlimitedSpceDialog from "../ui/unlimited-spce-dialog";
import { ConfirmationDialog } from "../ui/confirmation-dialog";
import { fileService } from "@/lib/fileService";
import { moveFolderToTrash, moveFileToTrash } from "@/store/slices/filesSlice";
import TermsModal from "../auth/TermsCondition";
import { formatBytes as formatBytesWithPrefix } from "@/lib/utils";
import LanguageSelector from "./language-selector";

export default function Header({
  searchShow = true,
  toggleSidebar,
  isSidebarOpen,
  toggleStorageSidebar,
  showStorageSidebarToggle,
}) {
  const [search, setSearch] = useState("");
  const dispatch = useAppDispatch();
  const router = useRouter();
  const pathname = usePathname();
  const user = useAppSelector((state) => state.auth.user);
  const storage = useAppSelector((state) => state.auth.storage);
  const { folders, files, loading } = useAppSelector((state) => state.files);
  const [signedProfilePictureUrl, setSignedProfilePictureUrl] = useState(null);
  const [profilePictureLoading, setProfilePictureLoading] = useState(false);
  const [signedUrlCache, setSignedUrlCache] = useState(new Map());
  const [profileDropdownOpen, setProfileDropdownOpen] = useState(false);
  const [settingsDropdownOpen, setSettingsDropdownOpen] = useState(false);
  const [isUnlimitedSpaceDialogOpen, setIsUnlimitedSpaceDialogOpen] =
    useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [isTermsModalOpen, setIsTermsModalOpen] = useState(false);

  // Check if current page should have centered search bar
  const shouldCenterSearch = [
    // "/dashboard/recent",
    // "/dashboard/starred",
    // "/dashboard/spam",
    // "/dashboard/trash",
  ].includes(pathname);

  // Fetch user profile with storage on mount
  useEffect(() => {
    dispatch(fetchUserProfile());
  }, [dispatch]);

  // Generate signed URL when user profile picture changes (with caching)
  useEffect(() => {
    const generateSignedUrl = async () => {
      if (user?.profile_picture) {
        // Check if we already have a cached signed URL for this profile picture
        if (signedUrlCache.has(user.profile_picture)) {
          setSignedProfilePictureUrl(signedUrlCache.get(user.profile_picture));
          return;
        }

        setProfilePictureLoading(true);
        try {
          let fileKey = user.profile_picture;

          // If it's a full URL, extract the file key
          if (user.profile_picture.includes("contabostorage.com")) {
            const urlParts = user.profile_picture.split("/seninbox/");
            if (urlParts.length > 1) {
              fileKey = urlParts[1];
            }
          }

          const signedUrl = await getSignedUrlBatched(fileKey);

          // Cache the signed URL
          setSignedUrlCache((prev) =>
            new Map(prev).set(user.profile_picture, signedUrl),
          );
          setSignedProfilePictureUrl(signedUrl);
        } catch (error) {
          console.error("Failed to generate signed URL for header:", error);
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
  }, [user?.profile_picture, signedUrlCache]);

  const handleLogout = async () => {
    await dispatch(logout());
    router.push("/auth/login");
  };

  const handleMoveToTrash = async () => {
    const folder_ids = folders?.map((folder) => folder.id) || [];
    const file_ids = files?.map((file) => file.id) || [];

    // Nothing selected → abort
    if (folder_ids.length === 0 && file_ids.length === 0) {
      console.warn("Nothing selected to move to trash");
      return;
    }

    try {
      // 3️⃣ Call APIs (only if needed)
      if (folder_ids.length > 0) {
        await fileService.moveFoldersToTrash(folder_ids);
      }

      if (file_ids.length > 0) {
        await fileService.moveToTrash(file_ids);
      }

      // 4️⃣ Update UI / state
      folder_ids.forEach((id) => dispatch(moveFolderToTrash(id)));
      file_ids.forEach((id) => dispatch(moveFileToTrash(id)));

      setIsConfirmDialogOpen(false);
      setProfileDropdownOpen(false);
    } catch (error) {
      console.error("Move to trash failed:", error);
      alert("Failed to move items to trash");
    }
  };

  console.log(folders, "folders");
  console.log(files, "files");
  console.log(loading, "loading");

  return (
    <div
      className={`flex ${
        shouldCenterSearch ? "justify-center" : "justify-between"
      } items-center px-3 sm:px-6 py-3 sm:py-4`}
    >
      {!shouldCenterSearch && (
        <div className="flex items-center gap-2 sm:gap-4 flex-1">
          <button
            onClick={toggleSidebar}
            className="p-2 -ml-2 lg:hidden text-teal-600 hover:bg-teal-50 rounded-lg transition-colors shrink-0"
          >
            <Menu size={20} />
          </button>

          {searchShow && (
            <div className="w-full max-w-[200px] sm:max-w-[400px] md:max-w-[500px] lg:max-w-[650px] relative">
              <Search className="absolute left-3 top-3 sm:top-3.5" size={14} />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="w-full pl-9 py-4 sm:py-5 text-sm"
              />
            </div>
          )}
        </div>
      )}

      {shouldCenterSearch && (
        <div className="flex items-center gap-2 w-full max-w-[200px] sm:max-w-[400px] md:max-w-[500px] lg:max-w-[650px]">
          <button
            onClick={toggleSidebar}
            className="p-2 -ml-2 lg:hidden text-teal-600 hover:bg-teal-50 rounded-lg transition-colors shrink-0"
          >
            <Menu size={20} />
          </button>
          {searchShow && (
            <div className="flex-1 relative">
              <Search className="absolute left-3 top-3 sm:top-3.5" size={14} />
              <Input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search"
                className="w-full pl-9 py-4 sm:py-5 text-sm"
              />
            </div>
          )}
        </div>
      )}

      <div className="flex gap-3.5 sm:gap-5 items-center">
        {user?.is_superuser && (
          <Link href="/SUPER_ADMIN" title="Super Admin Dashboard">
            <ShieldCheck
              size={19}
              className="cursor-pointer hover:bg-secondary"
            />
          </Link>
        )}
        {user?.user_type === "org_admin" || user?.user_type === "org_member" ? (
          <Link href="/dashboard/organization">
            <Building2
              size={18}
              className="cursor-pointer hover:bg-secondary"
            />
          </Link>
        ) : null}
        {!!user?.has_family ? (
          <Link href="/dashboard/family">
            <Users size={18} className="cursor-pointer hover:bg-secondary" />
          </Link>
        ) : null}
        {showStorageSidebarToggle && (
          <button
            onClick={toggleStorageSidebar}
            // className="cursor-pointer hover:bg-secondary"
            title="Storage Summary"
          >
            <PieChart size={18} className="cursor-pointer hover:bg-secondary" />
          </button>
        )}
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <HelpCircle size={18} className="cursor-pointer sm:w-5 sm:h-5" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="border-0 shadow-lg bg-secondary"
          >
            <Link href={"/help"}>
              <DropdownMenuLabel className="cursor-pointer hover:bg-secondary">
                Help
              </DropdownMenuLabel>
            </Link>
            {/* <DropdownMenuLabel className="cursor-pointer hover:bg-secondary">
                Training
              </DropdownMenuLabel> */}
            <DropdownMenuSeparator />
            <DropdownMenuItem
              className="cursor-pointer hover:bg-secondary"
              onClick={() => setIsTermsModalOpen(true)}
            >
              Terms & Policy
            </DropdownMenuItem>
            {/* <DropdownMenuSeparator />
              <DropdownMenuItem className="cursor-pointer hover:bg-secondary">
                Send feedback to Box
              </DropdownMenuItem> */}
          </DropdownMenuContent>
        </DropdownMenu>
        <Link
          href="/dashboard/settings?tab=storage"
          onClick={() => setSettingsDropdownOpen(false)}
        >
          <Settings size={18} className="cursor-pointer sm:w-5 sm:h-5" />
        </Link>
        {/* <DropdownMenu
            open={settingsDropdownOpen}
            onOpenChange={setSettingsDropdownOpen}
          >
            <DropdownMenuTrigger asChild>
              <Settings
                size={18}
                className="cursor-pointer sm:w-5 sm:h-5 hidden sm:block"
              />
            </DropdownMenuTrigger>

            <DropdownMenuContent align="end" className="border-0 shadow-lg">
              <Link
                href="/dashboard/settings"
                onClick={() => setSettingsDropdownOpen(false)}
              >
                <DropdownMenuLabel className="cursor-pointer hover:bg-secondary">
                  Settings
                </DropdownMenuLabel>
              </Link>
              <DropdownMenuLabel className="cursor-pointer hover:bg-secondary">
                Restore file versions
              </DropdownMenuLabel>
              <DropdownMenuLabel className="cursor-pointer hover:bg-secondary">
                Keyboard Shortcuts
              </DropdownMenuLabel>
            </DropdownMenuContent>
          </DropdownMenu> */}

        {/* <MdApps size={20} className="cursor-pointer" /> */}
        <DropdownMenu
          open={profileDropdownOpen}
          onOpenChange={setProfileDropdownOpen}
        >
          <DropdownMenuTrigger asChild>
            <User size={18} className="cursor-pointer sm:w-5 sm:h-5" />
          </DropdownMenuTrigger>

          <DropdownMenuContent
            align="end"
            className="border-0 shadow-lg w-[280px] sm:w-96 py-4 sm:py-5 bg-secondary flex flex-col items-center"
          >
            <h3 className="text-center font-medium text-sm">
              {user?.email || "User"}
            </h3>
            <div className="flex justify-center w-full">
              <div className="w-20 h-20 rounded-full overflow-hidden mt-6 flex items-center justify-center bg-gray-50">
                {profilePictureLoading ? (
                  <div className="w-5 h-5 border-2 border-gray-300 border-t-blue-500 rounded-full animate-spin"></div>
                ) : signedProfilePictureUrl ? (
                  <img
                    src={signedProfilePictureUrl}
                    alt="Profile"
                    className="w-full h-full object-cover"
                    onError={(e) => {
                      console.error(
                        "Header profile image failed to load:",
                        e.target.src,
                      );
                      e.target.style.display = "none";
                    }}
                  />
                ) : (
                  <img
                    src="https://www.svgrepo.com/show/384670/account-avatar-profile-user.svg"
                    alt="Default Profile"
                    className="w-full h-full object-cover"
                  />
                )}
              </div>
            </div>
            <h3 className="font-semibold text-xl text-center mt-2">
              Hi, {user?.first_name || "User"}!
            </h3>
            <Link
              href="/dashboard/profile"
              onClick={() => setProfileDropdownOpen(false)}
              className="mt-6 py-2 px-5 border border-gray-500 rounded-full cursor-pointer flex justify-center hover:bg-secondary-background transition"
            >
              <p>Manage your account</p>
            </Link>
            <div className="p-4 mt-5 bg-sidebar rounded-lg shadow-sm w-[80%]">
              <h3 className="text-sm font-semibold mb-2 text-secondary-foreground">
                {formatBytesWithPrefix(storage || 0)} used
              </h3>

              {/* <div className="w-[250px] h-2.5 mt-3 bg-secondary-background rounded-full overflow-hidden">
                  <div
                    className="h-3 bg-card-foreground"
                    style={{ width: `${formatBytes(storage)}%` }}
                  ></div>
                </div> */}

              {/* Usage Info */}
              <div className="mt-2 flex justify-end gap-3 text-xs text-card-foreground">
                <span
                  className="cursor-pointer"
                  onClick={() => setIsUnlimitedSpaceDialogOpen(true)}
                >
                  Get Storage
                </span>
                <span
                  className="cursor-pointer"
                  onClick={() => setIsConfirmDialogOpen(true)}
                >
                  Clean up space
                </span>
              </div>
            </div>
            <button
              onClick={handleLogout}
              className="mt-6 w-[80%] py-2 px-4 bg-red-500 hover:bg-red-600 text-white rounded-lg flex items-center justify-center gap-2 transition cursor-pointer"
            >
              <LogOut size={16} />
              Logout
            </button>
          </DropdownMenuContent>
        </DropdownMenu>
        <LanguageSelector />
        <ThemeToggle />
      </div>
      {isUnlimitedSpaceDialogOpen && (
        <UnlimitedSpceDialog
          isOpen={isUnlimitedSpaceDialogOpen}
          onClose={() => setIsUnlimitedSpaceDialogOpen(false)}
        />
      )}

      {isConfirmDialogOpen && (
        <ConfirmationDialog
          isOpen={isConfirmDialogOpen}
          onClose={() => setIsConfirmDialogOpen(false)}
          onConfirm={handleMoveToTrash}
          title="Clean Space?"
          message={`Are you sure you want to trashed your all files and folders?`}
          confirmText="Cleanup Space"
          cancelText="Cancel"
          confirmVariant="danger"
        />
      )}

      <TermsModal
        isOpen={isTermsModalOpen}
        onClose={() => setIsTermsModalOpen(false)}
        onAccept={() => {}} // No accept action needed in dashboard
      />
    </div>
  );
}


