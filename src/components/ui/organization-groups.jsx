"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { organizationService } from "@/lib/organizationService";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Users as HiOutlineUserGroup, UserPlus as HiOutlineUserAdd, Trash2 as HiOutlineTrash, Pencil as HiOutlinePencil, Search as HiOutlineSearch, X as HiOutlineX, UserMinus as HiOutlineUserRemove } from "lucide-react"; // TODO: migrate remaining
import { Loader2 } from "lucide-react";
import { ConfirmationDialog } from "./confirmation-dialog";

export default function OrganizationGroups({ members, role, groups, setGroups }) {
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();
  // We now receive groups from parent to avoid redundant API calls
  const [isLoading, setIsLoading] = useState(false);

  // Create Group State
  const [createDialogOpen, setCreateDialogOpen] = useState(false);
  const [newGroupName, setNewGroupName] = useState("");
  const [selectedMembers, setSelectedMembers] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [isConfirmDialogOpen, setIsConfirmDialogOpen] = useState(false);
  const [deleteGroupId, setDeleteGroupId] = useState(null);
  const [memberProfilePictures, setMemberProfilePictures] = useState({});

  // Manage Group State
  const [manageDialogOpen, setManageDialogOpen] = useState(false);
  const [selectedGroup, setSelectedGroup] = useState(null);
  const [isUpdating, setIsUpdating] = useState(false);

  // Search State
  const [searchQuery, setSearchQuery] = useState("");
  const [manageSearchQuery, setManageSearchQuery] = useState("");
  const [expandedGroupId, setExpandedGroupId] = useState(null);

  // Generate signed URLs for member profile pictures
  useEffect(() => {
    const generateProfilePictures = async () => {
      const pictureUrls = {};

      for (const member of members || []) {
        if (member.user_profile_picture) {
          try {
            let fileKey = member.user_profile_picture;
            if (member.user_profile_picture.includes("contabostorage.com")) {
              const urlParts = member.user_profile_picture.split("/seninbox/");
              if (urlParts.length > 1) {
                fileKey = urlParts[1];
              }
            }
            const signedUrl = await getSignedUrlBatched(fileKey);
            pictureUrls[member.id] = signedUrl;
          } catch (error) {
            console.error(
              `Failed to generate signed URL for member ${member.id}:`,
              error,
            );
          }
        }
      }

      setMemberProfilePictures(pictureUrls);
    };

    if (members && members.length > 0) {
      generateProfilePictures();
    }
  }, [members]);

  const fetchGroups = async () => {
    setIsLoading(true);
    try {
      const result = await organizationService.getGroups();
      if (result.success) {
        setGroups(result.groups);
      }
    } catch (error) {
      console.error("Failed to fetch groups:", error);
      dispatch(showToast({ message: "Failed to load groups", type: "error" }));
    } finally {
      setIsLoading(false);
    }
  };

  const handleCreateGroup = async () => {
    if (!newGroupName.trim()) return;

    setIsCreating(true);
    try {
      const memberIds = selectedMembers.map((m) => m.user_id);
      const result = await organizationService.createGroup(
        newGroupName.trim(),
        memberIds,
      );

      if (result.success) {
        setGroups([...groups, result.group]);
        setCreateDialogOpen(false);
        setNewGroupName("");
        setSelectedMembers([]);
        dispatch(
          showToast({
            message: "Group/Department created successfully",
            type: "success",
          }),
        );
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to create group",
          type: "error",
        }),
      );
    } finally {
      setIsCreating(false);
    }
  };

  const handleDeleteGroup = async (groupId) => {
    try {
      const result = await organizationService.deleteGroup(groupId);
      if (result.success) {
        setGroups(groups.filter((g) => g.id !== groupId));
        dispatch(
          showToast({ message: "Group/Department deleted", type: "success" }),
        );
        setIsConfirmDialogOpen(false);
        setDeleteGroupId(null);
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to delete group",
          type: "error",
        }),
      );
    }
  };

  const handleManageMembers = (group) => {
    setSelectedGroup(group);
    setManageDialogOpen(true);
    // Pre-fill search or members list if needed
  };

  const handleAddMemberToGroup = async (member) => {
    if (!selectedGroup) return;

    setIsUpdating(true);
    try {
      console.log(selectedGroup, member);
      const result = await organizationService.manageGroupMembers(
        selectedGroup.id,
        [member.user_id],
        "add",
      );
      if (result.success) {
        // Update local groups state
        setGroups(
          groups.map((g) =>
            g.id === selectedGroup.id
              ? { ...g, member_count: result.member_count }
              : g,
          ),
        );
        // Update selectedGroup with new member added to members array
        const updatedMembers = [
          ...(selectedGroup.members || []),
          {
            id: member.id,
            email: member.user_email,
            full_name: member.user_name,
          },
        ];
        setSelectedGroup({
          ...selectedGroup,
          member_count: result.member_count,
          members: updatedMembers,
        });
        dispatch(
          showToast({
            message: `${member.user_name} added to group/department`,
            type: "success",
          }),
        );
        setManageSearchQuery("");
        setCreateDialogOpen(false);
        setManageDialogOpen(false);
        fetchGroups();
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to add member",
          type: "error",
        }),
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleRemoveMemberFromGroup = async (memberId, groupToUpdate) => {
    const targetGroupId = groupToUpdate?.id || selectedGroup?.id;
    if (!targetGroupId) return;

    setIsUpdating(true);
    try {
      const result = await organizationService.manageGroupMembers(
        targetGroupId,
        [memberId],
        "remove",
      );
      if (result.success) {
        setGroups(
          groups.map((g) =>
            g.id === targetGroupId
              ? {
                  ...g,
                  member_count: result.member_count,
                  members: g.members.filter((m) => m.id !== memberId),
                }
              : g,
          ),
        );
        if (selectedGroup?.id === targetGroupId) {
          setSelectedGroup({
            ...selectedGroup,
            member_count: result.member_count,
          });
        }
        dispatch(
          showToast({
            message: "Member removed from group/department",
            type: "success",
          }),
        );
        setCreateDialogOpen(false);
        setManageDialogOpen(false);
        fetchGroups();
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to remove member",
          type: "error",
        }),
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const toggleGroupExpansion = (groupId) => {
    setExpandedGroupId(expandedGroupId === groupId ? null : groupId);
  };

  const handleAddMemberToCreate = (member) => {
    if (!selectedMembers.find((m) => m.id === member.id)) {
      setSelectedMembers([...selectedMembers, member]);
    }
    setSearchQuery("");
  };

  const handleRemoveMemberFromCreate = (memberId) => {
    setSelectedMembers(selectedMembers.filter((m) => m.id !== memberId));
  };

  // Filter members for search in create dialog
  const filteredMembers =
    members?.filter(
      (member) =>
        (member.user_name?.toLowerCase().includes(searchQuery.toLowerCase()) ||
          member.user_email
            ?.toLowerCase()
            .includes(searchQuery.toLowerCase())) &&
        !selectedMembers.find((m) => m.id === member.id) &&
        member.user_email !== user?.email, // Exclude current user
    ) || [];

  // Filter members for search in manage dialog
  const filteredManageMembers =
    members?.filter(
      (member) =>
        (member.user_name
          ?.toLowerCase()
          .includes(manageSearchQuery.toLowerCase()) ||
          member.user_email
            ?.toLowerCase()
            .includes(manageSearchQuery.toLowerCase())) &&
        !selectedGroup?.members?.some(
          (groupMember) =>
            groupMember.id === member.user_id ||
            groupMember.email === member.user_email,
        ) &&
        member.user_email !== user?.email, // Exclude current user
    ) || [];

  console.log(selectedGroup?.members, "selectedGroup");
  console.log(members, "members");

  if (isLoading) {
    return (
      <div className="flex justify-center py-12">
        <Loader2 className="animate-spin h-8 w-8 text-teal-600" />
      </div>
    );
  }

  return (
    <div className="w-full">
      {/* Header Actions */}
      {role === "admin" && (
        <div className="mb-6">
          <Button
            onClick={() => setCreateDialogOpen(true)}
            className="bg-teal-600 hover:bg-teal-700 text-white"
          >
            <HiOutlineUserGroup className="mr-2" size={18} />
            Create Group/Department
          </Button>
        </div>
      )}

      {/* Groups List */}
      {groups.length > 0 ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
          {groups.map((group) => (
            <div
              key={group.id}
              className={`bg-card border border-border rounded-lg p-4 hover:shadow-md transition-all duration-300 flex flex-col ${expandedGroupId === group.id ? "ring-1 ring-teal-500 shadow-sm" : ""}`}
            >
              <div
                className="flex justify-between items-start mb-2 w-full cursor-pointer group/card"
                onClick={() => toggleGroupExpansion(group.id)}
              >
                <div className="flex items-center gap-2">
                  <div className="bg-teal-100 p-2 rounded-lg group-hover/card:bg-teal-200 transition-colors">
                    <HiOutlineUserGroup className="text-teal-600" size={20} />
                  </div>
                  <div>
                    <h3 className="font-medium text-foreground group-hover/card:text-teal-700 transition-colors">
                      {group.name}
                    </h3>
                    <p className="text-xs text-gray-500">
                      {group.member_count} members
                    </p>
                  </div>
                </div>
                {role === "admin" && (
                  <Button
                    variant="ghost"
                    size="icon"
                    className="h-8 w-8 text-red-500 hover:text-red-600 hover:bg-red-50 cursor-pointer shrink-0"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsConfirmDialogOpen(true);
                      setDeleteGroupId(group.id);
                    }}
                  >
                    <HiOutlineTrash size={16} />
                  </Button>
                )}
              </div>

              {/* Dropdown with members */}
              <div
                className={`overflow-hidden transition-all duration-300 ease-in-out ${expandedGroupId === group.id ? "max-h-60 opacity-100 mt-4 border-t pt-4 border-border" : "max-h-0 opacity-0 mt-0 pt-0 border-t-0"}`}
              >
                <div className="flex items-center justify-between mb-2">
                  <h4 className="text-[10px] font-semibold text-gray-500 uppercase tracking-wider">
                    Group Members
                  </h4>
                  {role === "admin" && (
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleManageMembers(group);
                      }}
                      className="text-[10px] text-teal-600 hover:underline cursor-pointer"
                    >
                      Add Member
                    </button>
                  )}
                </div>
                <div className="space-y-1.5 max-h-40 overflow-y-auto pr-1 scrollbar-thin scrollbar-thumb-gray-200">
                  {group.members && group.members.length > 0 ? (
                    group.members.map((member) => (
                      <div
                        key={member.id}
                        className="flex items-center justify-between group/member py-0.5"
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <div className="w-5 h-5 bg-teal-50 text-teal-700 rounded-full flex items-center justify-center text-[8px] font-bold border border-teal-100 shrink-0">
                            {(member.full_name || member.email)
                              .charAt(0)
                              .toUpperCase()}
                          </div>
                          <span className="text-xs text-foreground truncate">
                            {member.full_name || member.email}
                          </span>
                        </div>
                        {member?.is_creator && (
                          <span className="text-xs bg-button py-1 px-3 rounded-md text-foreground">
                            Creator
                          </span>
                        )}
                        {role === "admin" &&
                          !member.is_creator &&
                          member.email !== user.email && (
                            <button
                              onClick={(e) => {
                                e.stopPropagation();
                                handleRemoveMemberFromGroup(member.id, group);
                              }}
                              className="text-gray-300 hover:text-red-500 p-0.5 rounded transition-colors opacity-0 group-hover/member:opacity-100 cursor-pointer"
                              title="Remove from group"
                            >
                              <HiOutlineX size={12} />
                            </button>
                          )}
                      </div>
                    ))
                  ) : (
                    <p className="text-[10px] text-gray-400 italic py-2">
                      No members in this group/department yet
                    </p>
                  )}
                </div>
              </div>

              <div className="mt-4 pt-4 border-t border-border flex justify-between items-center text-sm">
                <span className="text-gray-500 text-[10px]">
                  Created by {group.created_by_name}
                </span>
                {role === "admin" && (
                  <div className="flex gap-2">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 text-[10px] px-2 cursor-pointer text-gray-500 hover:text-teal-600"
                      onClick={(e) => {
                        e.stopPropagation();
                        toggleGroupExpansion(group.id);
                      }}
                    >
                      {expandedGroupId === group.id ? "Hide" : "Members"}
                    </Button>
                    <Button
                      variant="outline"
                      size="sm"
                      className="h-7 text-xs px-2 cursor-pointer border-teal-200 text-teal-700 hover:bg-teal-50"
                      onClick={(e) => {
                        e.stopPropagation();
                        handleManageMembers(group);
                      }}
                    >
                      Manage
                    </Button>
                  </div>
                )}
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="text-center py-12 bg-card rounded-lg border border-dashed border-border">
          <HiOutlineUserGroup className="w-12 h-12 text-gray-300 mx-auto mb-3" />
          <p className="text-gray-500 mb-1">No groups created yet</p>
          {role === "admin" && (
            <p className="text-sm text-gray-400">
              Create a group to share files with multiple members at once
            </p>
          )}
        </div>
      )}

      <ConfirmationDialog
        isOpen={isConfirmDialogOpen}
        onClose={() => setIsConfirmDialogOpen(false)}
        onConfirm={() => handleDeleteGroup(deleteGroupId)}
        title="Delete Group"
        message="Are you sure you want to delete this group?"
      />

      {/* Create Group Dialog */}
      <Dialog open={createDialogOpen} onOpenChange={setCreateDialogOpen}>
        <DialogContent className="sm:max-w-md border-none">
          <DialogHeader>
            <DialogTitle>Create New Group/Department</DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium text-foreground/70 mb-1.5 block">
                Group/Department Name
              </label>
              <Input
                value={newGroupName}
                onChange={(e) => setNewGroupName(e.target.value)}
                placeholder="e.g. Marketing Department"
              />
            </div>

            <div>
              <label className="text-sm font-medium text-foreground/70 mb-1.5 block">
                Add Members
              </label>
              <div className="relative mb-2">
                <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  className="pl-9"
                  placeholder="Search members..."
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                />
              </div>

              {/* Selected Members */}
              {selectedMembers.length > 0 && (
                <div className="flex flex-wrap gap-2 mb-3">
                  {selectedMembers.map((member) => (
                    <div
                      key={member.id}
                      className="bg-teal-50 text-teal-700 text-xs px-2 py-1 rounded-full flex items-center gap-1 border border-teal-100"
                    >
                      <span>{member.user_name || member.user_email}</span>
                      <button
                        onClick={() => handleRemoveMemberFromCreate(member.id)}
                        className="hover:text-teal-900 cursor-pointer"
                      >
                        <HiOutlineX size={12} />
                      </button>
                    </div>
                  ))}
                </div>
              )}

              {/* Members List */}
              {searchQuery && (
                <div className="border border-border rounded-md max-h-40 overflow-y-auto">
                  {filteredMembers.length > 0 ? (
                    filteredMembers.map((member) => (
                      <button
                        key={member.id}
                        className="w-full text-left px-3 py-2 hover:bg-card flex items-center gap-2 text-sm cursor-pointer"
                        onClick={() => handleAddMemberToCreate(member)}
                      >
                        <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-xs overflow-hidden shrink-0">
                          {memberProfilePictures[member.id] ? (
                            <img
                              src={memberProfilePictures[member.id]}
                              alt={member.user_name || member.user_email}
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            (member.user_name || member.user_email)
                              .charAt(0)
                              .toUpperCase()
                          )}
                        </div>
                        <div className="truncate">
                          <p className="font-medium truncate">
                            {member.user_name}
                          </p>
                          <p className="text-xs text-gray-500 truncate">
                            {member.user_email}
                          </p>
                        </div>
                      </button>
                    ))
                  ) : (
                    <p className="text-xs text-gray-500 p-2 text-center">
                      No members found
                    </p>
                  )}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              variant="ghost"
              onClick={() => setCreateDialogOpen(false)}
              className="cursor-pointer"
            >
              Cancel
            </Button>
            <Button
              onClick={handleCreateGroup}
              disabled={!newGroupName.trim() || isCreating}
              className="bg-teal-600 hover:bg-teal-700 text-white cursor-pointer"
            >
              {isCreating ? (
                <Loader2 className="animate-spin h-4 w-4" />
              ) : (
                "Create Group"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Manage Members Dialog */}
      <Dialog open={manageDialogOpen} onOpenChange={setManageDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              Manage Group/Department: {selectedGroup?.name}
            </DialogTitle>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div>
              <label className="text-sm font-medium text-foreground/70 mb-1.5 block">
                Add New Members
              </label>
              <div className="relative mb-2">
                <HiOutlineSearch className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400" />
                <Input
                  className="pl-9 border-none focus-visible:ring-0"
                  placeholder="Search members by name or email..."
                  value={manageSearchQuery}
                  onChange={(e) => setManageSearchQuery(e.target.value)}
                />
              </div>

              {manageSearchQuery && (
                <div className="border border-border rounded-md max-h-40 overflow-y-auto mb-4">
                  {filteredManageMembers.length > 0 ? (
                    filteredManageMembers.map((member) => (
                      <button
                        key={member.id}
                        className="w-full text-left px-3 py-2 hover:bg-card flex items-center justify-between text-sm cursor-pointer"
                        onClick={() => handleAddMemberToGroup(member)}
                        disabled={isUpdating}
                      >
                        <div className="flex items-center gap-2 overflow-hidden">
                          <div className="w-6 h-6 bg-gray-200 rounded-full flex items-center justify-center text-xs overflow-hidden shrink-0">
                            {memberProfilePictures[member.id] ? (
                              <img
                                src={memberProfilePictures[member.id]}
                                alt={member.user_name || member.user_email}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              (member.user_name || member.user_email)
                                .charAt(0)
                                .toUpperCase()
                            )}
                          </div>
                          <div className="truncate">
                            <p className="font-medium truncate">
                              {member.user_name}
                            </p>
                            <p className="text-xs text-gray-500 truncate">
                              {member.user_email}
                            </p>
                          </div>
                        </div>
                        <HiOutlineUserAdd
                          className="text-teal-600 shrink-0"
                          size={16}
                        />
                      </button>
                    ))
                  ) : (
                    <p className="text-xs text-gray-500 p-2 text-center">
                      No members found
                    </p>
                  )}
                </div>
              )}
            </div>

            <div>
              <label className="text-sm font-medium text-foreground/70 mb-1.5 block">
                Group Members
              </label>
              {/* <div className="p-3 bg-teal-50 rounded-lg border border-teal-100 flex items-center justify-between">
                                <span className="text-sm text-teal-800 font-medium">Total Members</span>
                                <span className="bg-teal-600 text-white text-xs px-2 py-0.5 rounded-full">{selectedGroup?.member_count || 0}</span>
                            </div> */}
              {selectedGroup?.members?.length > 0 && (
                <div className="mt-3 flex flex-col gap-2">
                  {selectedGroup?.members?.map((member) => {
                    console.log(member, "member");
                    return (
                      <div
                        key={member.id}
                        className="flex items-center justify-between bg-teal-600 px-4 py-2 rounded-md text-white text-xs"
                      >
                        <p>{member.email}</p>
                        <p>{member.full_name}</p>
                        {member.email !== user.email && !member?.is_creator && (
                          <HiOutlineUserRemove
                            title="Remove member"
                            className="text-white cursor-pointer"
                            size={16}
                            onClick={() =>
                              handleRemoveMemberFromGroup(member.id)
                            }
                          />
                        )}
                        {member?.is_creator && (
                          <span className="text-white text-xs">Creator</span>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button
              onClick={() => setManageDialogOpen(false)}
              className="bg-teal-600 hover:bg-teal-700 text-white"
            >
              Done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}


