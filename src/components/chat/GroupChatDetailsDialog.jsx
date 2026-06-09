"use client";

import React, { useState, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";

import { showToast } from "@/store/slices/toastSlice";
import {
  updateConversationLocally,
  updateConversation,
} from "@/store/slices/chatSlice";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Users,
  Plus,
  X,
  Search,
  Crown,
  UserMinus,
  LogOut,
  Edit2,
  Check,
  Camera,
  Lock,
} from "lucide-react";
import { chatService } from "@/lib/chatService";
import { cn } from "@/lib/utils";
import ContaboImage from "./ContaboImage";

function GroupChatDetailsDialog({
  open,
  onOpenChange,
  conversation,
  onUpdate,
}) {
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);
  const [groupName, setGroupName] = useState(conversation?.name || "");
  const [searchQuery, setSearchQuery] = useState("");
  const [searchResults, setSearchResults] = useState([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isEditingName, setIsEditingName] = useState(false);
  const [description, setDescription] = useState(
    conversation?.description || "",
  );
  const [isEditingDescription, setIsEditingDescription] = useState(false);
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);

  const isAdmin = conversation?.participants?.some(
    (p) => p.user.id === user?.id && p.role === "admin",
  );

  useEffect(() => {
    if (open) {
      if (!isEditingName) {
        setGroupName(conversation?.name || "");
      }
      if (!isEditingDescription) {
        setDescription(conversation?.description || "");
      }
    }
  }, [open, conversation, isEditingName, isEditingDescription]);

  const handleSearch = async (query) => {
    setSearchQuery(query);
    if (query.length < 2) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const result = await chatService.searchUsers(query);
      // Filter out users already in the conversation
      const participantIds =
        conversation?.participants?.map((p) => p.user.id) || [];
      const users = result.users || result || [];
      setSearchResults(users.filter((u) => !participantIds.includes(u.id)));
    } catch (error) {
      console.error("Search failed:", error);
      setSearchResults([]);
    } finally {
      setIsSearching(false);
    }
  };

  const handleAddParticipant = async (userToAdd) => {
    const tempParticipant = {
      id: `temp-${Date.now()}`,
      user: userToAdd,
      role: "member",
      joined_at: new Date().toISOString(),
    };

    // Optimistically add participant
    const updatedParticipants = [
      ...(conversation.participants || []),
      tempParticipant,
    ];
    dispatch(
      updateConversationLocally({
        id: conversation.id,
        participants: updatedParticipants,
      }),
    );

    setSearchResults([]);
    setSearchQuery("");

    try {
      const response = await chatService.addParticipant(
        conversation.id,
        userToAdd.id,
      );
      // Upon success, the backend should return the updated conversation or we can just fetch it.
      // Ideally we replace our temp participant with the real one, but usually we just refresh.
      if (onUpdate) onUpdate();

      // If the API returns the added participant or list, we could use that.
      // But fetching all is safer to get proper IDs.
    } catch (error) {
      console.error("Failed to add participant:", error);
      // Revert
      dispatch(
        updateConversationLocally({
          id: conversation.id,
          participants: conversation.participants,
        }),
      );
      dispatch(
        showToast({ message: "Failed to add participant", type: "error" }),
      );
    }
  };

  const handleRemoveParticipant = async (participantId) => {
    // Optimistically remove participant
    const previousParticipants = conversation.participants;
    const updatedParticipants = conversation.participants.filter(
      (p) => p.user.id !== participantId,
    );

    dispatch(
      updateConversationLocally({
        id: conversation.id,
        participants: updatedParticipants,
      }),
    );

    try {
      await chatService.removeParticipant(conversation.id, participantId);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Failed to remove participant:", error);
      // Revert
      dispatch(
        updateConversationLocally({
          id: conversation.id,
          participants: previousParticipants,
        }),
      );
      dispatch(
        showToast({ message: "Failed to remove participant", type: "error" }),
      );
    }
  };

  const handleMakeAdmin = async (participantId) => {
    // Optimistic update
    const previousParticipants = conversation.participants;
    const updatedParticipants = conversation.participants.map((p) =>
      p.user.id === participantId ? { ...p, role: "admin" } : p,
    );

    dispatch(
      updateConversationLocally({
        id: conversation.id,
        participants: updatedParticipants,
      }),
    );

    try {
      await chatService.makeAdmin(conversation.id, participantId);
      if (onUpdate) onUpdate();
      dispatch(
        showToast({ message: "User promoted to admin", type: "success" }),
      );
    } catch (error) {
      console.error("Failed to make admin:", error);
      // Revert
      dispatch(
        updateConversationLocally({
          id: conversation.id,
          participants: previousParticipants,
        }),
      );
      dispatch(showToast({ message: "Failed to promote user", type: "error" }));
    }
  };

  const handleDemoteAdmin = async (participantId) => {
    // Optimistic update
    const previousParticipants = conversation.participants;
    const updatedParticipants = conversation.participants.map((p) =>
      p.user.id === participantId ? { ...p, role: "member" } : p,
    );

    dispatch(
      updateConversationLocally({
        id: conversation.id,
        participants: updatedParticipants,
      }),
    );

    try {
      await chatService.demoteAdmin(conversation.id, participantId);
      if (onUpdate) onUpdate();
      dispatch(
        showToast({ message: "User demoted to member", type: "success" }),
      );
    } catch (error) {
      console.error("Failed to demote admin:", error);
      // Revert
      dispatch(
        updateConversationLocally({
          id: conversation.id,
          participants: previousParticipants,
        }),
      );
      dispatch(
        showToast({
          message: error.message || "Failed to demote user",
          type: "error",
        }),
      );
    }
  };

  const handleToggleAdminOnlyMessaging = async () => {
    const newValue = !conversation.admin_only_messaging;
    const previousValue = conversation.admin_only_messaging;

    // Optimistic update
    dispatch(
      updateConversationLocally({
        id: conversation.id,
        admin_only_messaging: newValue,
      }),
    );

    try {
      await chatService.updateConversation(conversation.id, {
        admin_only_messaging: newValue,
      });
      if (onUpdate) onUpdate();
      dispatch(
        showToast({
          message: newValue
            ? "Only admins can now send messages"
            : "All members can now send messages",
          type: "success",
        }),
      );
    } catch (error) {
      console.error("Failed to update admin-only messaging:", error);
      // Revert
      dispatch(
        updateConversationLocally({
          id: conversation.id,
          admin_only_messaging: previousValue,
        }),
      );
      dispatch(
        showToast({
          message: "Failed to update messaging settings",
          type: "error",
        }),
      );
    }
  };

  const handleUpdateName = async () => {
    if (!groupName.trim()) return;

    setIsUpdating(true);
    // Optimistic update for name
    const previousName = conversation.name;
    dispatch(
      updateConversationLocally({
        id: conversation.id,
        name: groupName,
      }),
    );

    try {
      await chatService.updateConversation(conversation.id, {
        name: groupName,
      });
      setIsEditingName(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Failed to update name:", error);
      dispatch(
        updateConversationLocally({
          id: conversation.id,
          name: previousName,
        }),
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleUpdateDescription = async () => {
    setIsUpdating(true);
    // Optimistic update
    const previousDescription = conversation.description;
    dispatch(
      updateConversationLocally({
        id: conversation.id,
        description: description,
      }),
    );

    try {
      await dispatch(
        updateConversation({
          conversationId: conversation.id,
          data: { description: description },
        }),
      ).unwrap();
      setIsEditingDescription(false);
      if (onUpdate) onUpdate();
    } catch (error) {
      console.error("Failed to update description:", error);
      dispatch(
        updateConversationLocally({
          id: conversation.id,
          description: previousDescription,
        }),
      );
      dispatch(
        showToast({ message: "Failed to update description", type: "error" }),
      );
    } finally {
      setIsUpdating(false);
    }
  };

  const handleLeaveGroup = async () => {
    try {
      await chatService.leaveConversation(conversation.id);
      onOpenChange(false);
      onUpdate?.();
      // We might want to clear active conversation here
    } catch (error) {
      console.error("Failed to leave group:", error);
    }
  };

  const handleAvatarUpdate = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsUploadingAvatar(true);

    // Optimistic update: Show selected image immediately
    const previewUrl = URL.createObjectURL(file);
    const previousAvatar = conversation.avatar;

    dispatch(
      updateConversationLocally({ id: conversation.id, avatar: previewUrl }),
    );

    const formData = new FormData();
    formData.append("avatar", file);

    try {
      const response = await chatService.updateConversation(
        conversation.id,
        formData,
      );
      if (response.success && response.conversation) {
        dispatch(updateConversationLocally(response.conversation));
        dispatch(
          showToast({
            message: "Group icon updated successfully",
            type: "success",
          }),
        );
        // Do not call onUpdate() here to avoid race condition with stale data
      }
    } catch (error) {
      console.error("Failed to update avatar:", error);
      // Revert to previous avatar on failure
      dispatch(
        updateConversationLocally({
          id: conversation.id,
          avatar: previousAvatar,
        }),
      );
      dispatch(
        showToast({
          message: "Failed to update group icon",
          type: "error",
        }),
      );
    } finally {
      setIsUploadingAvatar(false);
      setTimeout(() => URL.revokeObjectURL(previewUrl), 1000);
    }
  };

  const handleClose = () => {
    if (isUploadingAvatar) {
      dispatch(
        showToast({
          message: "Please wait for the image to upload...",
          type: "warning",
        }),
      );
      return;
    }
    onOpenChange(false);
  };

  if (!conversation) return null;

  return (
    <>
      {/* Overlay */}
      {open && (
        <div
          className="fixed inset-0 bg-black/20 backdrop-blur-sm z-50 transition-opacity"
          onClick={handleClose}
        />
      )}

      {/* Sidebar Panel */}
      <div
        className={cn(
          "fixed top-0 right-0 h-full w-full sm:w-[400px] bg-background shadow-2xl z-50 transform transition-transform duration-300 ease-in-out border-l border-border flex flex-col",
          open ? "translate-x-0" : "translate-x-full",
        )}
      >
        {/* Header */}
        <div className="flex items-center gap-4 p-4 border-b border-border bg-card/50 backdrop-blur-md">
          <Button
            variant="ghost"
            size="icon"
            onClick={handleClose}
            className="hover:bg-secondary rounded-full"
          >
            <X className="w-5 h-5" />
          </Button>
          <span className="text-lg font-semibold">Group Info</span>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto scrollbar-hide">
          {/* Hero Section (Avatar & Name) */}
          <div className="flex flex-col items-center p-8 bg-card border-b border-border mb-2">
            <div className="relative group mb-4">
              <div className="w-32 h-32 rounded-full ring-4 ring-background shadow-lg overflow-hidden flex items-center justify-center bg-linear-to-br from-purple-500 to-indigo-600 text-white text-4xl font-bold">
                {conversation.avatar ? (
                  <ContaboImage
                    src={conversation.avatar}
                    alt=""
                    className="w-full h-full object-cover"
                  />
                ) : (
                  conversation.name?.[0]?.toUpperCase() || (
                    <Users className="w-12 h-12" />
                  )
                )}
              </div>

              {isAdmin && (
                <label className="absolute inset-0 flex items-center justify-center bg-black/40 opacity-0 group-hover:opacity-100 transition-all rounded-full cursor-pointer">
                  {isUploadingAvatar ? (
                    <div className="w-8 h-8 border-2 border-white/80 border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <div className="flex flex-col items-center text-white">
                      <Camera className="w-8 h-8 mb-1" />
                      <span className="text-xs font-medium">CHANGE</span>
                    </div>
                  )}
                  <input
                    type="file"
                    className="hidden"
                    accept="image/*"
                    onChange={handleAvatarUpdate}
                    disabled={isUploadingAvatar}
                  />
                </label>
              )}
            </div>

            <div className="w-full text-center space-y-2">
              <div className="flex items-center justify-center gap-2 group/edit">
                {isEditingName ? (
                  <div className="flex items-center gap-2 w-full max-w-[250px]">
                    <Input
                      value={groupName}
                      onChange={(e) => setGroupName(e.target.value)}
                      placeholder="Group Name"
                      className="text-center font-semibold text-lg h-9"
                      autoFocus
                    />
                    <button
                      size="icon"
                      className="h-9 w-9 flex items-center justify-center px-3 rounded-lg bg-button text-white cursor-pointer"
                      onClick={handleUpdateName}
                      disabled={isUpdating}
                    >
                      <Check className="w-5 h-5" />
                    </button>
                  </div>
                ) : (
                  <>
                    <h2 className="text-2xl font-bold text-foreground">
                      {conversation.name || "Unnamed Group"}
                    </h2>
                    {isAdmin && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => setIsEditingName(true)}
                        className="w-6 h-6 opacity-0 group-hover/edit:opacity-100 transition-opacity"
                      >
                        <Edit2 className="w-3 h-3 text-muted-foreground" />
                      </Button>
                    )}
                  </>
                )}
              </div>
              <p className="text-muted-foreground">
                Group · {conversation.participants?.length || 0} participants
              </p>
            </div>
          </div>

          {/* Description Section */}
          <div className="p-4 bg-card border-b border-border mb-2 group/desc">
            <div className="flex items-center justify-between mb-1">
              <p className="text-sm font-medium text-muted-foreground">
                Description
              </p>
              {isAdmin && !isEditingDescription && (
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => setIsEditingDescription(true)}
                  className="w-8 h-8 opacity-0 group-hover/desc:opacity-100 transition-opacity"
                >
                  <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                </Button>
              )}
            </div>

            {isEditingDescription ? (
              <div className="space-y-2">
                <textarea
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Enter group description..."
                  className="w-full bg-secondary/30 border border-border/50 rounded-xl p-3 text-sm resize-none focus:ring-2 focus:ring-button/20 transition-all outline-none min-h-[100px]"
                  autoFocus
                />
                <div className="flex justify-end gap-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    onClick={() => {
                      setIsEditingDescription(false);
                      setDescription(conversation.description || "");
                    }}
                    className="h-8 rounded-lg"
                  >
                    Cancel
                  </Button>
                  <Button
                    size="sm"
                    onClick={handleUpdateDescription}
                    disabled={isUpdating}
                    className="h-8 rounded-lg bg-button text-white"
                  >
                    {isUpdating ? "Saving..." : "Save"}
                  </Button>
                </div>
              </div>
            ) : (
              <p className="text-foreground text-sm leading-relaxed whitespace-pre-wrap">
                {conversation.description || "No description set."}
              </p>
            )}
          </div>

          {/* Admin-Only Messaging Toggle */}
          {isAdmin && (
            <div className="p-4 bg-card border-b border-border mb-2">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center">
                    <Lock className="w-5 h-5 text-primary" />
                  </div>
                  <div>
                    <p className="text-sm font-medium">Admin-Only Messaging</p>
                    <p className="text-xs text-muted-foreground">
                      Only admins can send messages
                    </p>
                  </div>
                </div>
                <button
                  onClick={handleToggleAdminOnlyMessaging}
                  className={cn(
                    "relative inline-flex h-6 w-11 items-center rounded-full transition-colors",
                    conversation.admin_only_messaging
                      ? "bg-primary"
                      : "bg-gray-300 dark:bg-gray-600",
                  )}
                >
                  <span
                    className={cn(
                      "inline-block h-4 w-4 transform rounded-full bg-white transition-transform",
                      conversation.admin_only_messaging
                        ? "translate-x-6"
                        : "translate-x-1",
                    )}
                  />
                </button>
              </div>
            </div>
          )}

          {/* Participants Section */}
          <div className="bg-card">
            <div className="p-4 pb-2">
              <span className="text-sm font-medium text-muted-foreground">
                {conversation.participants?.length || 0} participants
              </span>
            </div>

            {/* Add Participant - Fixed at top of list */}
            {isAdmin && (
              <div className="px-4 py-2">
                <div
                  className="flex items-center gap-3 p-3 rounded-lg hover:bg-secondary/50 cursor-pointer transition-colors border border-dashed border-border group"
                  onClick={() =>
                    document.getElementById("add-participant-input")?.focus()
                  }
                >
                  <div className="w-10 h-10 rounded-full bg-button/10 flex items-center justify-center group-hover:bg-button group-hover:text-white transition-colors">
                    <Plus className="w-5 h-5 text-button group-hover:text-white" />
                  </div>
                  <div className="flex-1">
                    <p className="text-sm font-medium text-button">
                      Add participants
                    </p>
                  </div>
                </div>

                {/* Integrated Search Input */}
                <div className="mt-2 relative">
                  <Input
                    id="add-participant-input"
                    placeholder="Search to add..."
                    value={searchQuery}
                    onChange={(e) => handleSearch(e.target.value)}
                    className="w-full"
                  />
                  {searchResults.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-card border border-border rounded-lg shadow-xl z-20 max-h-60 overflow-y-auto">
                      {searchResults.map((u) => (
                        <div
                          key={u.id}
                          className="flex items-center gap-3 p-3 hover:bg-muted cursor-pointer transition-colors"
                          onClick={() => handleAddParticipant(u)}
                        >
                          <div className="w-8 h-8 rounded-full bg-secondary flex items-center justify-center overflow-hidden">
                            {u.profile_picture ? (
                              <ContaboImage
                                src={u.profile_picture}
                                className="w-full h-full object-cover"
                              />
                            ) : (
                              <span className="font-medium">
                                {u.first_name?.[0]}
                              </span>
                            )}
                          </div>
                          <div>
                            <p className="text-sm font-medium">
                              {u.first_name} {u.last_name}
                            </p>
                            <p className="text-xs text-muted-foreground">
                              {u.email}
                            </p>
                          </div>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            )}

            {/* List */}
            <div className="divide-y divide-border/50">
              {conversation.participants?.map((participant) => (
                <div
                  key={participant.id}
                  className="flex items-center gap-3 p-4 hover:bg-secondary/20 transition-colors group"
                >
                  <div className="relative">
                    <div className="w-10 h-10 rounded-full bg-secondary flex items-center justify-center text-secondary-foreground font-medium text-lg overflow-hidden ring-2 ring-transparent group-hover:ring-button/20 transition-all">
                      {participant.user?.profile_picture ? (
                        <ContaboImage
                          src={participant.user.profile_picture}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        participant.user?.first_name?.[0]?.toUpperCase() ||
                        participant.user?.email[0].toUpperCase()
                      )}
                    </div>
                    {participant.role === "admin" && (
                      <div className="absolute -bottom-1 -right-1 bg-background rounded-full p-0.5 shadow-sm">
                        <Crown className="w-3 h-3 text-yellow-500 fill-yellow-500" />
                      </div>
                    )}
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <p className="text-sm font-medium truncate">
                        {participant.user?.first_name}{" "}
                        {participant.user?.last_name}
                        {participant.user?.id === user?.id && (
                          <span className="text-muted-foreground font-normal ml-1">
                            (You)
                          </span>
                        )}
                      </p>
                      {participant.role === "admin" && (
                        <span className="text-[10px] font-medium px-1.5 py-0.5 rounded bg-green-100 text-green-700">
                          Admin
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-muted-foreground truncate">
                      {participant.user?.email}
                    </p>
                  </div>

                  {isAdmin && participant.user?.id !== user?.id && (
                    <div className="flex items-center gap-1 opacity-0 group-hover:opacity-100 transition-opacity">
                      {participant.role !== "admin" ? (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-muted-foreground hover:text-primary hover:bg-primary/10"
                          title="Make Admin"
                          onClick={() => handleMakeAdmin(participant.user?.id)}
                        >
                          <Crown className="w-4 h-4" />
                        </Button>
                      ) : (
                        participant.user?.id !==
                          conversation.created_by?.id && (
                          <Button
                            variant="ghost"
                            size="icon"
                            className="text-orange-500 hover:text-orange-600 hover:bg-orange-50 dark:hover:bg-orange-950/20"
                            title="Demote to Member"
                            onClick={() =>
                              handleDemoteAdmin(participant.user?.id)
                            }
                          >
                            <Crown className="w-4 h-4 fill-orange-500" />
                          </Button>
                        )
                      )}
                      {participant.user?.id !== conversation.created_by?.id && (
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20"
                          title="Remove participant"
                          onClick={() =>
                            handleRemoveParticipant(participant.user?.id)
                          }
                        >
                          <UserMinus className="w-4 h-4" />
                        </Button>
                      )}
                    </div>
                  )}
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-6 border-t border-border bg-card mt-auto">
          <Button
            variant="outline"
            className="w-full text-red-500 hover:text-red-600 hover:bg-red-50 dark:hover:bg-red-950/20 border-red-200 dark:border-red-900/30 gap-2 h-12 text-base"
            onClick={handleLeaveGroup}
          >
            <LogOut className="w-5 h-5" />
            Exit Group
          </Button>
        </div>
      </div>
    </>
  );
}

export default GroupChatDetailsDialog;
