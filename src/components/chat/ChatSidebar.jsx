"use client";

import React, { useState, useEffect } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchConversations,
  setActiveConversation,
  searchUsers,
  createConversation,
  clearSearchResults,
} from "@/store/slices/chatSlice";
import {
  Search,
  Plus,
  Users,
  MessageCircle,
  Pin,
  BellOff,
  MoreVertical,
  X,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { cn } from "@/lib/utils";
import ContaboImage from "./ContaboImage";

function ChatSidebar({ className }) {
  const dispatch = useAppDispatch();
  const {
    conversations,
    activeConversation,
    isLoading,
    searchResults,
    isSearching,
  } = useAppSelector((state) => state.chat);
  const user = useAppSelector((state) => state.auth.user);

  const [searchQuery, setSearchQuery] = useState("");
  const [showNewChat, setShowNewChat] = useState(false);
  const [newChatEmail, setNewChatEmail] = useState("");
  const [newChatType, setNewChatType] = useState("direct");
  const [groupName, setGroupName] = useState("");
  const [selectedUsers, setSelectedUsers] = useState([]);
  const [isCreating, setIsCreating] = useState(false);
  const [hasInitiallyLoaded, setHasInitiallyLoaded] = useState(false);

  useEffect(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  // Track initial load completion
  useEffect(() => {
    if (
      conversations.length > 0 ||
      (!isLoading && hasInitiallyLoaded === false)
    ) {
      setHasInitiallyLoaded(true);
    }
  }, [conversations, isLoading, hasInitiallyLoaded]);

  // Debounced user search
  useEffect(() => {
    if (newChatEmail.length >= 2) {
      const timer = setTimeout(() => {
        dispatch(searchUsers(newChatEmail));
      }, 300);
      return () => clearTimeout(timer);
    } else {
      dispatch(clearSearchResults());
    }
  }, [newChatEmail, dispatch]);

  const handleSelectConversation = (conversation) => {
    dispatch(setActiveConversation(conversation));
  };

  const handleCreateConversation = async () => {
    if (newChatType === "direct" && selectedUsers.length !== 1) return;
    if (newChatType === "group" && selectedUsers.length < 1) return;
    if (newChatType === "group" && !groupName.trim()) return;

    setIsCreating(true);
    try {
      const data = {
        conversation_type: newChatType,
        participant_emails: selectedUsers.map((u) => u.email),
      };
      if (newChatType === "group") {
        data.name = groupName.trim();
      }

      const result = await dispatch(createConversation(data)).unwrap();
      console.log("Created conversation:", result);
      setShowNewChat(false);
      resetNewChatForm();
    } catch (error) {
      console.error("Failed to create conversation:", error);
    } finally {
      setIsCreating(false);
    }
  };

  const resetNewChatForm = () => {
    setNewChatEmail("");
    setGroupName("");
    setSelectedUsers([]);
    setNewChatType("direct");
    dispatch(clearSearchResults());
  };

  const handleSelectUser = (user) => {
    if (newChatType === "direct") {
      setSelectedUsers([user]);
    } else {
      if (!selectedUsers.find((u) => u.id === user.id)) {
        setSelectedUsers([...selectedUsers, user]);
      }
    }
    setNewChatEmail("");
    dispatch(clearSearchResults());
  };

  const handleRemoveUser = (userId) => {
    setSelectedUsers(selectedUsers.filter((u) => u.id !== userId));
  };

  const formatTime = (dateString) => {
    if (!dateString) return "";
    const date = new Date(dateString);
    const now = new Date();
    const diff = now - date;
    const days = Math.floor(diff / (1000 * 60 * 60 * 24));

    if (days === 0) {
      return date.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
      });
    } else if (days === 1) {
      return "Yesterday";
    } else if (days < 7) {
      return date.toLocaleDateString("en-US", { weekday: "short" });
    } else {
      return date.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
      });
    }
  };

  const filteredConversations = searchQuery
    ? conversations.filter((c) =>
        c.display_name?.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : conversations;

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-background/95 backdrop-blur-md border-r border-border/50 relative overflow-hidden",
        className,
      )}
    >
      {/* Sidebar background decoration */}
      <div className="absolute top-0 left-0 w-32 h-32 bg-button/5 rounded-full blur-3xl -z-10" />

      {/* Header */}
      <div className="p-4 md:p-5 border-b border-border/30">
        <div className="flex items-center justify-between mb-4 md:mb-5">
          <h2 className="text-lg md:text-xl font-bold text-foreground tracking-tight">
            Senin Chat
          </h2>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => setShowNewChat(true)}
            className="h-9 w-9 md:h-10 md:w-10 rounded-full bg-button/10 text-button hover:bg-button hover:text-white transition-all duration-300"
          >
            <Plus className="w-5 h-5" />
          </Button>
        </div>

        {/* Search - Modern Glass Style */}
        <div className="relative group">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground group-focus-within:text-button transition-colors" />
          <Input
            placeholder="Search conversations..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-10 md:h-11 bg-secondary/30 border-border/20 rounded-xl md:rounded-2xl focus:ring-button/30 hover:bg-secondary/50 transition-all font-medium placeholder:text-muted-foreground/50 text-sm"
          />
        </div>
      </div>

      {/* Conversations List */}
      <div className="flex-1 overflow-y-auto custom-scrollbar">
        {!hasInitiallyLoaded && isLoading ? (
          <div className="flex items-center justify-center h-32">
            <div className="animate-spin rounded-full h-6 w-6 border-2 border-button/30 border-t-button"></div>
          </div>
        ) : filteredConversations.length === 0 ? (
          <div className="flex flex-col items-center justify-center p-8 mt-10 text-center">
            <div className="w-16 h-16 rounded-3xl bg-secondary/50 flex items-center justify-center mb-4 border border-border/30">
              <MessageCircle className="w-8 h-8 text-muted-foreground opacity-50" />
            </div>
            <p className="text-sm font-medium text-foreground/80">
              No conversations
            </p>
            <p className="text-xs text-muted-foreground mt-1 max-w-[160px]">
              Ready to start a new adventure? Tap the plus icon above!
            </p>
            <Button
              variant="link"
              size="sm"
              onClick={() => setShowNewChat(true)}
              className="text-button font-bold mt-4"
            >
              Start Chat
            </Button>
          </div>
        ) : (
          <div className="py-2">
            {filteredConversations.map((conversation) => (
              <ConversationItem
                key={conversation.id}
                conversation={conversation}
                isActive={activeConversation?.id === conversation.id}
                onClick={() => handleSelectConversation(conversation)}
                formatTime={formatTime}
              />
            ))}
          </div>
        )}
      </div>

      {/* New Chat Dialog */}
      <Dialog open={showNewChat} onOpenChange={setShowNewChat}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>New Conversation</DialogTitle>
          </DialogHeader>

          {/* Chat Type Toggle */}
          <div className="flex gap-2 mb-4">
            <Button
              variant={newChatType === "direct" ? "default" : "outline"}
              size="sm"
              onClick={() => {
                setNewChatType("direct");
                setSelectedUsers([]);
              }}
              className={`flex-1 ${newChatType === "direct" ? "text-white" : "text-black"}`}
            >
              <MessageCircle className="w-4 h-4 mr-2" />
              Direct
            </Button>
            <Button
              variant={newChatType === "group" ? "default" : "outline"}
              size="sm"
              onClick={() => setNewChatType("group")}
              className={`flex-1 ${newChatType === "group" ? "text-white" : "text-black"}`}
            >
              <Users className="w-4 h-4 mr-2" />
              Group
            </Button>
          </div>

          {/* Group Name (only for groups) */}
          {newChatType === "group" && (
            <div className="mb-4">
              <label className="text-sm font-medium text-foreground mb-1 block">
                Group Name
              </label>
              <Input
                placeholder="Enter group name"
                value={groupName}
                onChange={(e) => setGroupName(e.target.value)}
              />
            </div>
          )}

          {/* User Search */}
          <div className="mb-4">
            <label className="text-sm font-medium text-foreground mb-1 block">
              {newChatType === "direct"
                ? "Add User by Email"
                : "Add Participants"}
            </label>
            <div className="relative">
              <Input
                placeholder="Search by email or name..."
                value={newChatEmail}
                onChange={(e) => setNewChatEmail(e.target.value)}
              />
              {isSearching && (
                <div className="absolute right-3 top-1/2 transform -translate-y-1/2">
                  <div className="animate-spin rounded-full h-4 w-4 border-b-2 border-button"></div>
                </div>
              )}
            </div>

            {/* Search Results */}
            {searchResults.length > 0 && (
              <div className="mt-2 border border-border rounded-lg max-h-40 overflow-y-auto">
                {searchResults.map((user) => (
                  <div
                    key={user.id}
                    onClick={() => handleSelectUser(user)}
                    className="flex items-center gap-3 p-2 hover:bg-secondary cursor-pointer"
                  >
                    <div className="w-8 h-8 rounded-full bg-button/20 flex items-center justify-center text-button font-medium shrink-0 overflow-hidden">
                      {user.profile_picture ? (
                        <ContaboImage
                          src={user.profile_picture}
                          alt=""
                          className="w-full h-full object-cover"
                        />
                      ) : (
                        user.first_name?.[0] || user.email[0].toUpperCase()
                      )}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {user.full_name || user.email}
                      </p>
                      <p className="text-xs text-muted-foreground truncate">
                        {user.email}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Selected Users */}
          {selectedUsers.length > 0 && (
            <div className="mb-4">
              <label className="text-sm font-medium text-foreground mb-1 block">
                Selected {newChatType === "group" ? "Participants" : "User"}
              </label>
              <div className="flex flex-wrap gap-2">
                {selectedUsers.map((user) => (
                  <div
                    key={user.id}
                    className="flex items-center gap-1 px-2 py-1 bg-button/20 text-button rounded-full text-sm"
                  >
                    <span>{user.full_name || user.email}</span>
                    <button
                      onClick={() => handleRemoveUser(user.id)}
                      className="hover:bg-button/30 rounded-full p-0.5"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          )}

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowNewChat(false)}>
              Cancel
            </Button>
            <Button
              onClick={handleCreateConversation}
              disabled={
                isCreating ||
                (newChatType === "direct" && selectedUsers.length !== 1) ||
                (newChatType === "group" &&
                  (selectedUsers.length < 1 || !groupName.trim()))
              }
              className="bg-button hover:bg-button/90 text-white"
            >
              {isCreating ? "Creating..." : "Start Chat"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  );
}

// Conversation Item Component
function ConversationItem({ conversation, isActive, onClick, formatTime }) {
  const getInitials = (name) => {
    if (!name) return "?";
    return name
      .split(" ")
      .map((n) => n[0])
      .join("")
      .toUpperCase()
      .slice(0, 2);
  };

  const isGroup = conversation.conversation_type === "group";

  return (
    <div
      onClick={onClick}
      className={cn(
        "flex items-center gap-3.5 mx-3 p-3 my-1 cursor-pointer transition-all duration-300 rounded-2xl group relative",
        isActive
          ? "bg-button/10 shadow-sm shadow-button/5"
          : "hover:bg-secondary/40 hover:translate-x-1",
      )}
    >
      {/* Active Indicator Bar */}
      {isActive && (
        <div className="absolute left-0 top-1/2 -translate-y-1/2 w-1 h-8 bg-button rounded-r-full animate-in fade-in slide-in-from-left-2 duration-500" />
      )}

      {/* Avatar Container */}
      <div className="relative shrink-0">
        <div
          className={cn(
            "w-12 h-12 rounded-2xl flex items-center justify-center text-white font-bold shadow-sm transition-transform group-hover:scale-105 overflow-hidden",
            isGroup
              ? "bg-linear-to-br from-purple-500 to-indigo-600"
              : "bg-linear-to-br from-button to-button/80",
          )}
        >
          {isGroup ? (
            conversation.avatar ? (
              <ContaboImage
                src={conversation.avatar}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              <Users className="w-5 h-5" />
            )
          ) : conversation.other_participant?.profile_picture ? (
            <ContaboImage
              src={conversation.other_participant.profile_picture}
              alt=""
              className="w-full h-full object-cover"
            />
          ) : (
            getInitials(conversation.display_name)
          )}
        </div>
        {!isGroup && (
          <div className="absolute -bottom-0.5 -right-0.5 w-3.5 h-3.5 bg-green-500 border-2 border-background rounded-full shadow-sm" />
        )}
      </div>

      {/* Content */}
      <div className="flex-1 min-w-0">
        <div className="flex items-center justify-between mb-0.5">
          <h3
            className={cn(
              "font-bold truncate text-[15px] transition-colors",
              isActive ? "text-button" : "text-foreground",
            )}
          >
            {conversation.display_name}
          </h3>
          <span className="text-[10px] uppercase font-bold tracking-wider text-muted-foreground/60 whitespace-nowrap ml-2">
            {formatTime(conversation.last_message_at)}
          </span>
        </div>
        <div className="flex items-center justify-between">
          <p className="text-[13px] text-muted-foreground/80 truncate leading-relaxed">
            {conversation.last_message?.message_type === "text"
              ? conversation.last_message?.content
              : conversation?.last_message?.message_type === "image"
                ? "📷 Image"
                : conversation?.last_message?.message_type === "voice"
                  ? "🎤 Voice Note"
                  : conversation?.last_message?.message_type === "gif"
                    ? "🎬 GIF"
                    : "No messages yet"}
          </p>
          {conversation.unread_count > 0 && (
            <span className="bg-button text-white text-[10px] font-bold rounded-full px-2 py-0.5 min-w-[20px] h-5 flex items-center justify-center shadow-lg shadow-button/30 animate-pulse">
              {conversation.unread_count}
            </span>
          )}
        </div>
      </div>
    </div>
  );
}

export default ChatSidebar;
