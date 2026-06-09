"use client";

import React, { useState, useEffect } from "react";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
} from "@/components/ui/dropdown-menu";
import { Building2, ChevronDown, Plus } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { organizationService } from "@/lib/organizationService";
import { useRouter } from "next/navigation";

export default function OrganizationSwitcher() {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const user = useAppSelector((state) => state.auth.user);

  const [organizations, setOrganizations] = useState([]);
  const [activeOrg, setActiveOrg] = useState(null);
  const [isOpen, setIsOpen] = useState(false);
  const [isLoading, setIsLoading] = useState(false);

  // Check if user is org user
  const isOrgUser =
    user?.user_type === "org_admin" || user?.user_type === "org_member";

  // Fetch organizations
  useEffect(() => {
    if (isOrgUser && isOpen) {
      fetchOrganizations();
    }
  }, [isOpen, isOrgUser]);

  const fetchOrganizations = async () => {
    setIsLoading(true);
    try {
      const result = await organizationService.listUserOrganizations();
      if (result.success) {
        setOrganizations(result.organizations);
        // Set the active org
        const active = result.organizations.find((org) => org.is_active);
        setActiveOrg(active);
      }
    } catch (error) {
      console.error("Failed to fetch organizations:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleSwitchOrganization = async (org) => {
    try {
      const result = await organizationService.setActiveOrganization(org.id);
      if (result.success) {
        setActiveOrg(org);
        setIsOpen(false);
        dispatch(
          showToast({
            message: `Switched to ${org.name}`,
            type: "success",
          }),
        );
        // Refresh the page or update the UI
        window.location.reload();
      }
    } catch (error) {
      console.error("Failed to switch organization:", error);
      dispatch(
        showToast({
          message: "Failed to switch organization",
          type: "error",
        }),
      );
    }
  };

  const handleCreateNewOrg = () => {
    setIsOpen(false);
    router.push("/dashboard/organization?tab=settings");
  };

  if (!isOrgUser || organizations.length <= 1) {
    return null; // Don't show switcher if not org user or only one org
  }

  return (
    <DropdownMenu open={isOpen} onOpenChange={setIsOpen}>
      <DropdownMenuTrigger asChild>
        <button className="w-full flex items-center justify-between px-3 py-2 rounded-md hover:bg-primary hover:text-white transition-colors">
          <div className="flex items-center gap-2">
            <Building2 size={16} />
            <div className="flex flex-col items-start">
              <span className="text-xs text-gray-500">Organization</span>
              <span className="text-sm font-medium truncate">
                {activeOrg?.name || "Select Org"}
              </span>
            </div>
          </div>
          <ChevronDown size={16} />
        </button>
      </DropdownMenuTrigger>
      <DropdownMenuContent align="start" className="w-56">
        <DropdownMenuLabel>Your Organizations</DropdownMenuLabel>
        <DropdownMenuSeparator />

        {isLoading ? (
          <div className="px-2 py-2 text-sm text-gray-500">Loading...</div>
        ) : (
          <>
            {organizations.map((org) => (
              <DropdownMenuItem
                key={org.id}
                onClick={() => handleSwitchOrganization(org)}
                className="cursor-pointer"
              >
                <div className="flex justify-between items-center w-full">
                  <span>{org.name}</span>
                  {org.is_active && (
                    <span className="text-xs bg-green-100 text-green-700 px-2 py-1 rounded">
                      Active
                    </span>
                  )}
                </div>
              </DropdownMenuItem>
            ))}

            <DropdownMenuSeparator />
            <DropdownMenuItem
              onClick={handleCreateNewOrg}
              className="cursor-pointer text-blue-600"
            >
              <Plus size={16} className="mr-2" />
              New Organization
            </DropdownMenuItem>
          </>
        )}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
