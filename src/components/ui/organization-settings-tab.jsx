"use client";

import { fetchOrganizations } from "@/store/slices/organizationSlice";
import React, { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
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
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
import { Input } from "@/components/ui/input";
import { Trash2 as HiOutlineTrash, Plus as HiOutlinePlus, CheckCircle as HiOutlineCheckCircle } from "lucide-react"; // TODO: migrate remaining
import { organizationService } from "@/lib/organizationService";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { formatBytes } from "@/lib/utils";

export default function OrganizationSettingsTab({
  organization,
  fetchOrganizationData,
}) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const organizations = useAppSelector(
    (state) => state.organization.organizations,
  );
  const [isLoading, setIsLoading] = useState(false);
  const [createOrgDialog, setCreateOrgDialog] = useState(false);
  const [newOrgName, setNewOrgName] = useState("");
  const [isCreating, setIsCreating] = useState(false);
  const [deleteDialog, setDeleteDialog] = useState({ open: false, org: null });
  const [isDeleting, setIsDeleting] = useState(false);


  useEffect(() => {
    if (!organizations || organizations.length === 0) {
      dispatch(fetchOrganizations());
    }
  }, [organizations, dispatch]);

  const handleCreateOrganization = async () => {
    if (!newOrgName.trim()) {
      dispatch(
        showToast({
          message: "Organization name is required",
          type: "error",
        }),
      );
      return;
    }

    setIsCreating(true);
    try {
      const result = await organizationService.createOrganization(
        newOrgName.trim(),
      );
      if (result.success) {
        dispatch(
          showToast({
            message: "Organization created successfully",
            type: "success",
          }),
        );
        setCreateOrgDialog(false);
        setNewOrgName("");
        dispatch(fetchOrganizations(true));
      }
    } catch (error) {
      console.error("Failed to create organization:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to create organization",
          type: "error",
        }),
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteOrganization = async () => {
    if (!deleteDialog.org) return;

    setIsDeleting(true);
    try {
      const result = await organizationService.deleteOrganizationById(
        deleteDialog.org.id,
      );
      if (result.success) {
        dispatch(
          showToast({
            message: "Organization deleted successfully",
            type: "success",
          }),
        );
        setDeleteDialog({ open: false, org: null });
        dispatch(fetchOrganizations(true));
      }
    } catch (error) {
      console.error("Failed to delete organization:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to delete organization",
          type: "error",
        }),
      );
    } finally {
      setIsDeleting(false);
    }
  };

  const handleSetActiveOrg = async (orgId) => {
    try {
      const result = await organizationService.setActiveOrganization(orgId);
      if (result.success) {
        dispatch(
          showToast({
            message: "Active organization updated",
            type: "success",
          }),
        );
        dispatch(fetchOrganizations(true));
        await fetchOrganizationData({ force: true });
      }
    } catch (error) {
      console.error("Failed to set active organization:", error);
      dispatch(
        showToast({
          message: error.message || "Failed to set active organization",
          type: "error",
        }),
      );
    }
  };

  console.log(organizations, "organizations");

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex justify-between items-center">
        <div>
          <h2 className="text-2xl font-bold">Organization Settings</h2>
          <p className="text-gray-600 mt-1">
            Manage your organizations and create new ones
          </p>
        </div>
        <Button
          onClick={() => setCreateOrgDialog(true)}
          className="bg-teal-600 hover:bg-teal-700 text-white flex items-center gap-2 cursor-pointer"
        >
          <HiOutlinePlus size={20} />
          New Organization
        </Button>
      </div>

      {/* Organizations List */}
      <div className="space-y-4">
        {isLoading ? (
          <div className="text-center py-8 text-gray-500">
            Loading organizations...
          </div>
        ) : organizations.length === 0 ? (
          <div className="text-center py-8 text-gray-500">
            No organizations yet. Create your first one!
          </div>
        ) : (
          <div className="grid gap-4">
            {organizations.map((org) => (
              <div
                key={org.id}
                className="rounded-lg p-4 bg-card transition-colors"
              >
                <div className="flex justify-between items-start">
                  <div className="flex-1">
                    <div className="flex items-center gap-3">
                      <h3 className="text-lg font-semibold">{org.name}</h3>
                      {org.is_active && (
                        <span className="flex items-center gap-1 bg-green-100 text-green-700 px-3 py-1 rounded-full text-sm font-medium">
                          <HiOutlineCheckCircle size={16} />
                          Active
                        </span>
                      )}
                      {org.role === "admin" && (
                        <span className="bg-blue-100 text-blue-700 px-3 py-1 rounded-full text-sm font-medium">
                          Admin
                        </span>
                      )}
                    </div>
                    <div className="flex items-center gap-4 mt-1">
                      <p className="text-gray-600 text-sm">
                        {org.member_count || 1} member
                        {(org.member_count || 1) !== 1 ? "s" : ""}
                        <span className="text-gray-600 text-sm mx-2">•</span>
                        {formatBytes(org.total_storage_used)} of{" "}
                        {formatBytes(org.storage_limit)}
                        <span className="text-gray-600 text-sm mx-2">•</span>
                        {org.file_count || 0} files
                        <span className="text-gray-600 text-sm mx-2">•</span>
                        {org.folder_count || 0} folders
                      </p>
                    </div>
                  </div>
                  <div className="flex gap-2">
                    {!org.is_active && (
                      <Button
                        onClick={() => handleSetActiveOrg(org.id)}
                        variant="outline"
                        size="sm"
                        className="text-teal-600 border-teal-600 hover:bg-teal-50 cursor-pointer hover:text-teal-700"
                      >
                        Make Active
                      </Button>
                    )}
                    {org.role === "admin" && (
                      <Button
                        onClick={() => setDeleteDialog({ open: true, org })}
                        variant="outline"
                        size="sm"
                        className="text-red-600 border-red-600 hover:bg-red-50 cursor-pointer hover:text-red-700"
                      >
                        <HiOutlineTrash size={16} />
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Create Organization Dialog */}
      <Dialog open={createOrgDialog} onOpenChange={setCreateOrgDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Organization</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <div>
              <label className="block text-sm font-medium mb-2">
                Organization Name
              </label>
              <Input
                placeholder="Enter organization name"
                value={newOrgName}
                onChange={(e) => setNewOrgName(e.target.value)}
                autoFocus
              />
            </div>
          </div>
          <DialogFooter>
            <Button
              variant="outline"
              onClick={() => setCreateOrgDialog(false)}
              disabled={isCreating}
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateOrganization}
              disabled={isCreating || !newOrgName.trim()}
              className="bg-blue-600 hover:bg-blue-700 text-white"
            >
              {isCreating ? "Creating..." : "Create"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Organization Dialog */}
      <AlertDialog
        open={deleteDialog.open}
        onOpenChange={(open) => setDeleteDialog({ ...deleteDialog, open })}
      >
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Organization</AlertDialogTitle>
            <AlertDialogDescription>
              Are you sure you want to delete &quot;{deleteDialog.org?.name}
              &quot;? This action cannot be undone. All files, folders, and
              members will be affected.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <div className="py-4 px-4 bg-red-50 rounded border border-red-200">
            <p className="text-sm text-red-800 font-medium">
              ⚠️ Warning: This will permanently delete the organization and all
              its contents.
            </p>
          </div>
          <AlertDialogCancel disabled={isDeleting}>Cancel</AlertDialogCancel>
          <AlertDialogAction
            onClick={handleDeleteOrganization}
            disabled={isDeleting}
            className="bg-red-600 hover:bg-red-700 text-white"
          >
            {isDeleting ? "Deleting..." : "Delete"}
          </AlertDialogAction>
        </AlertDialogContent>
      </AlertDialog>
    </div>
  );
}

