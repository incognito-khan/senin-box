"use client";

import React, { useState, useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  fetchMessages,
  sendMessage,
  clearActiveConversation,
  markRead,
  deleteMessage,
  toggleReaction,
} from "@/store/slices/chatSlice";
import {
  Send,
  Paperclip,
  Smile,
  MoreVertical,
  ArrowLeft,
  Phone,
  Video,
  Info,
  Image,
  FileText,
  Folder,
  X,
  Reply,
  Check,
  CheckCheck,
  Download,
  ExternalLink,
  Mic,
  Trash,
  Lock,
  Plus,
  Edit,
  ArrowDown,
} from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuItem,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import ShareFromSeninBoxDialog from "./ShareFromSeninBoxDialog";
import GroupChatDetailsDialog from "./GroupChatDetailsDialog";
import EmojiPicker from "./EmojiPicker";
import ContaboImage from "./ContaboImage";
import AudioRecorder from "./AudioRecorder";
import AudioPlayer from "./AudioPlayer";
import MessageInfoDialog from "./MessageInfoDialog";
import GiphyPicker from "./GiphyPicker";
import { chatService } from "@/lib/chatService";
import SharedFilesDialog from "./SharedFilesDialog";

function ChatWindow({ className, onBack, onRefreshConversations }) {
  const dispatch = useAppDispatch();
  const { activeConversation, messages, isLoadingMessages, isSendingMessage } =
    useAppSelector((state) => state.chat);
  const user = useAppSelector((state) => state.auth.user);

  const [messageText, setMessageText] = useState("");
  const [replyTo, setReplyTo] = useState(null);
  const [editingMessage, setEditingMessage] = useState(null);
  const [shareFileDialogOpen, setShareFileDialogOpen] = useState(false);
  const [shareFolderDialogOpen, setShareFolderDialogOpen] = useState(false);
  const [groupDetailsOpen, setGroupDetailsOpen] = useState(false);
  const [messageInfoOpen, setMessageInfoOpen] = useState(false);
  const [selectedMessageForInfo, setSelectedMessageForInfo] = useState(null);
  const [selectedFile, setSelectedFile] = useState(null);
  const [sharedFilesOpen, setSharedFilesOpen] = useState(false);
  const [filePreview, setFilePreview] = useState(null);
  const [isRecordingVoice, setIsRecordingVoice] = useState(false);
  const [isSendingVoiceNote, setIsSendingVoiceNote] = useState(false);
  const messagesEndRef = useRef(null);
  const messagesContainerRef = useRef(null);
  const fileInputRef = useRef(null);
  const textareaRef = useRef(null);

  const [isAtBottom, setIsAtBottom] = useState(true);
  const [newMessageCount, setNewMessageCount] = useState(0);
  const lastMessageIdRef = useRef(null);
  const isInitialLoadRef = useRef(true);

  const handleScroll = () => {
    if (!messagesContainerRef.current) return;
    const { scrollTop, scrollHeight, clientHeight } =
      messagesContainerRef.current;
    // Use a smaller buffer for atBottom detection
    const atBottom = scrollHeight - scrollTop - clientHeight < 20;
    setIsAtBottom(atBottom);
    if (atBottom) {
      setNewMessageCount(0);
    }
  };

  // Add ResizeObserver to handle layout shifts (like images loading)
  useEffect(() => {
    if (!messagesContainerRef.current) return;

    const observer = new ResizeObserver(() => {
      if (isAtBottom || isInitialLoadRef.current) {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "auto" });
        }
      }
    });

    observer.observe(messagesContainerRef.current);
    // Also observe the content inside if activeConversation exists
    const container = messagesContainerRef.current;

    return () => {
      observer.disconnect();
    };
  }, [isAtBottom, activeConversation?.id]);

  const conversationMessages = activeConversation
    ? messages[activeConversation.id]?.messages || []
    : [];
  const hasMore = activeConversation
    ? messages[activeConversation.id]?.hasMore || false
    : false;

  // Check if user is admin
  const isAdmin = activeConversation?.participants?.some(
    (p) => p.user.id === user?.id && p.role === "admin",
  );

  // Check if user can send messages
  const canSendMessage = !activeConversation?.admin_only_messaging || isAdmin;

  // Mark messages as read when conversation opens or new messages arrive
  useEffect(() => {
    if (activeConversation && activeConversation.id) {
      // Mark read immediately
      dispatch(markRead(activeConversation.id));

      // Reset scroll state
      setIsAtBottom(true);
      setNewMessageCount(0);
      lastMessageIdRef.current = null;
      isInitialLoadRef.current = true;

      // Also fetch messages
      console.log("Fetching messages for conversation:", activeConversation.id);
      dispatch(fetchMessages({ conversationId: activeConversation.id }));
    }
  }, [activeConversation?.id, dispatch]);

  // Mark read when new messages arrive while viewing
  useEffect(() => {
    if (
      activeConversation &&
      activeConversation.id &&
      conversationMessages.length > 0
    ) {
      // We could optimize this to only call if there are unread messages,
      // but calling it again is safe and ensures everything is marked
      const lastMessage = conversationMessages[conversationMessages.length - 1];
      if (lastMessage && !lastMessage.is_own_message) {
        dispatch(markRead(activeConversation.id));
      }
    }
  }, [conversationMessages, activeConversation?.id, dispatch]);

  // Effect to scroll to bottom on new messages
  useEffect(() => {
    if (conversationMessages.length > 0) {
      const lastMessage = conversationMessages[conversationMessages.length - 1];

      // If it's the initial load or we are already at the bottom
      if (isInitialLoadRef.current || isAtBottom) {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({
            behavior: isInitialLoadRef.current ? "auto" : "smooth",
          });
        }
        isInitialLoadRef.current = false;
        lastMessageIdRef.current = lastMessage.id;
      } else if (lastMessage.id !== lastMessageIdRef.current) {
        // If we are not at bottom and a new message arrives from someone else
        if (lastMessage.sender.id !== user?.id) {
          setNewMessageCount((prev) => prev + 1);
        } else {
          // If we sent the message, scroll to bottom
          if (messagesEndRef.current) {
            messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
          }
        }
        lastMessageIdRef.current = lastMessage.id;
      }
    }
  }, [conversationMessages, user?.id, isAtBottom]);

  // Focus textarea when editing starts
  useEffect(() => {
    if (editingMessage && textareaRef.current) {
      textareaRef.current.focus();
      textareaRef.current.setSelectionRange(
        textareaRef.current.value.length,
        textareaRef.current.value.length,
      );
    }
  }, [editingMessage]);

  const handleSendVoiceNote = async (blob, duration) => {
    if (!activeConversation || !activeConversation.id) return;

    setIsSendingVoiceNote(true);
    const fileName = `voice_note_${Date.now()}.webm`;
    const audioFile = new File([blob], fileName, { type: "audio/webm" });

    const data = new FormData();
    data.append("file", audioFile);
    data.append("message_type", "voice");
    data.append("attachment_duration", duration);

    try {
      await dispatch(
        sendMessage({ conversationId: activeConversation.id, data }),
      ).unwrap();
      setIsRecordingVoice(false);

      // Scroll to bottom after sending voice note
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } catch (error) {
      console.error("Failed to send voice note:", error);
    } finally {
      setIsSendingVoiceNote(false);
    }
  };

  const handleSendMessage = async (e) => {
    e.preventDefault();
    if (
      (!messageText.trim() && !selectedFile) ||
      !activeConversation ||
      !activeConversation.id
    )
      return;

    // Handle editing existing message
    if (editingMessage) {
      try {
        const result = await chatService.editMessage(
          editingMessage.id,
          messageText.trim(),
        );
        if (result.success) {
          // Update the message in the store
          dispatch({
            type: "chat/updateMessageLocally",
            payload: {
              conversationId: activeConversation.id,
              messageId: editingMessage.id,
              updates: result.message,
            },
          });
          setMessageText("");
          if (textareaRef.current) textareaRef.current.style.height = "auto";
          setEditingMessage(null);

          // Scroll to bottom after editing message
          setTimeout(() => {
            if (messagesEndRef.current) {
              messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
            }
          }, 100);
        } else {
          console.error("Failed to edit message");
        }
      } catch (error) {
        console.error("Failed to edit message:", error);
      }
      return;
    }

    let data;
    if (selectedFile) {
      data = new FormData();
      data.append("file", selectedFile);
      data.append("content", messageText.trim() || "");
      if (replyTo) {
        data.append("reply_to", replyTo.id);
      }
    } else {
      data = {
        content: messageText.trim(),
        message_type: "text",
      };
      if (replyTo) {
        data.reply_to = replyTo.id;
      }
    }

    try {
      await dispatch(
        sendMessage({ conversationId: activeConversation.id, data }),
      ).unwrap();
      setMessageText("");
      if (textareaRef.current) textareaRef.current.style.height = "auto";
      setReplyTo(null);
      setSelectedFile(null);
      setFilePreview(null);
      setEditingMessage(null); // Clear editing state

      // Scroll to bottom after sending message
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } catch (error) {
      console.error("Failed to send message:", error);
    }
  };

  const handleDeleteMessage = async (messageId, mode) => {
    try {
      await dispatch(deleteMessage({ messageId, mode })).unwrap();
    } catch (error) {
      console.error("Failed to delete message:", error);
    }
  };

  const handleLeaveChat = async () => {
    if (!activeConversation) return;

    try {
      if (activeConversation.conversation_type === "direct") {
        // For direct conversations, delete the conversation
        await chatService.deleteConversation(activeConversation.id);
      } else {
        // For group conversations, leave the group
        await chatService.leaveConversation(activeConversation.id);
      }
      // Navigate back to conversations list
      onBack();
    } catch (error) {
      console.error("Failed to leave chat:", error);
    }
  };

  const handleLoadMore = () => {
    if (hasMore && !isLoadingMessages && conversationMessages.length > 0) {
      dispatch(
        fetchMessages({
          conversationId: activeConversation.id,
          options: { before: conversationMessages[0].id },
        }),
      );
    }
  };

  const handleShareFile = async (item) => {
    if (!activeConversation || !activeConversation.id) return;

    const data = {
      content: `Shared ${item.itemType}: ${item.name}`,
      message_type: item.itemType === "folder" ? "folder" : "file",
      attached_file_id: item.id,
      attachment_name: item.name,
    };

    try {
      await dispatch(
        sendMessage({ conversationId: activeConversation.id, data }),
      ).unwrap();

      // Scroll to bottom after sharing file
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } catch (error) {
      console.error("Failed to share:", error);
    }
  };

  const handleShareFolder = async (folder) => {
    if (!activeConversation || !activeConversation.id) return;

    const data = {
      content: `Shared folder: ${folder.name}`,
      message_type: "folder",
      attached_folder_id: folder.id,
      attachment_name: folder.name,
    };

    try {
      await dispatch(
        sendMessage({ conversationId: activeConversation.id, data }),
      ).unwrap();

      // Scroll to bottom after sharing folder
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } catch (error) {
      console.error("Failed to share folder:", error);
    }
  };

  const handleFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file || !activeConversation || !activeConversation.id) return;

    setSelectedFile(file);

    // Create a preview URL
    const reader = new FileReader();
    reader.onloadend = () => {
      setFilePreview(reader.result);
    };
    reader.readAsDataURL(file);

    // Clear the input so same file can be selected again
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const handleEmojiSelect = (emoji) => {
    setMessageText((prev) => prev + emoji);
  };

  const handleGifSelect = async (gif) => {
    if (!activeConversation || !activeConversation.id) return;

    const data = {
      content: "Sent a GIF",
      message_type: "gif",
      attachment_url: gif.url,
      attachment_name: gif.title,
    };

    try {
      await dispatch(
        sendMessage({ conversationId: activeConversation.id, data }),
      ).unwrap();

      // Scroll to bottom after sending GIF
      setTimeout(() => {
        if (messagesEndRef.current) {
          messagesEndRef.current.scrollIntoView({ behavior: "smooth" });
        }
      }, 100);
    } catch (error) {
      console.error("Failed to send GIF:", error);
    }
  };

  const formatMessageTime = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleTimeString("en-US", {
      hour: "numeric",
      minute: "2-digit",
      hour12: true,
    });
  };

  const formatDateSeparator = (dateString) => {
    const date = new Date(dateString);
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return "Today";
    } else if (date.toDateString() === yesterday.toDateString()) {
      return "Yesterday";
    } else {
      return date.toLocaleDateString("en-US", {
        weekday: "long",
        month: "long",
        day: "numeric",
      });
    }
  };

  const shouldShowDateSeparator = (currentMsg, prevMsg) => {
    if (!prevMsg) return true;
    const currentDate = new Date(currentMsg.created_at).toDateString();
    const prevDate = new Date(prevMsg.created_at).toDateString();
    return currentDate !== prevDate;
  };

  if (!activeConversation) {
    return (
      <div
        className={cn(
          "flex flex-col items-center justify-center h-full bg-background",
          className,
        )}
      >
        <div className="text-center">
          <div className="w-20 h-20 rounded-full bg-button/10 flex items-center justify-center mx-auto mb-4">
            <Send className="w-10 h-10 text-button" />
          </div>
          <h2 className="text-xl font-semibold text-foreground mb-2">
            Welcome to Senin Chat
          </h2>
          <p className="text-muted-foreground max-w-sm">
            Select a conversation or start a new chat to begin messaging
          </p>
        </div>
      </div>
    );
  }

  const handleToggleReaction = (messageId, emoji) => {
    if (!activeConversation || !activeConversation.id) return;
    dispatch(
      toggleReaction({
        messageId,
        emoji,
        conversationId: activeConversation.id,
      }),
    );
  };

  const isGroup = activeConversation.conversation_type === "group";

  return (
    <div
      className={cn(
        "flex flex-col h-full bg-background relative overflow-hidden",
        className,
      )}
    >
      {/* Background decoration for more modern feel */}
      <div className="absolute top-0 right-0 w-64 h-64 bg-button/5 rounded-full blur-3xl -z-10 animate-pulse" />
      <div className="absolute bottom-0 left-0 w-96 h-96 bg-button/5 rounded-full blur-3xl -z-10" />

      {/* Header - Modern Minimalist */}
      <div className="flex items-center gap-2 md:gap-3 p-3 md:p-4 border-b border-border/50 bg-background/80 backdrop-blur-md sticky top-0 z-20">
        {/* Back button for mobile */}
        <Button
          variant="ghost"
          size="icon"
          onClick={onBack}
          className="md:hidden hover:bg-secondary rounded-full h-9 w-9"
        >
          <ArrowLeft className="w-5 h-5 text-foreground" />
        </Button>

        {/* Avatar with Status Ring */}
        <div className="relative">
          <div
            className={cn(
              "w-9 h-9 md:w-10 md:h-10 rounded-full flex items-center justify-center text-white font-semibold shadow-md overflow-hidden transition-transform hover:scale-105",
              isGroup
                ? "bg-gradient-to-br from-purple-500 to-indigo-600"
                : "bg-gradient-to-br from-button to-button/80",
            )}
          >
            {/* ... avatar content ... */}
            {isGroup ? (
              activeConversation.avatar ? (
                <ContaboImage
                  src={activeConversation.avatar}
                  alt=""
                  className="w-full h-full object-cover"
                />
              ) : (
                <span className="text-xs md:text-sm">
                  {activeConversation.participants?.length || 0}
                </span>
              )
            ) : activeConversation.other_participant?.profile_picture ? (
              <ContaboImage
                src={activeConversation.other_participant.profile_picture}
                alt=""
                className="w-full h-full object-cover"
              />
            ) : (
              activeConversation.display_name?.[0]?.toUpperCase() || "?"
            )}
          </div>
          {!isGroup && (
            <div className="absolute bottom-0 right-0 w-2.5 h-2.5 md:w-3 md:h-3 bg-green-500 border-2 border-background rounded-full" />
          )}
        </div>

        {/* Info */}
        <div className="flex-1 min-w-0">
          <h3 className="font-bold text-foreground truncate text-sm md:text-base">
            {activeConversation.display_name}
          </h3>
          <div className="flex items-center gap-1.5">
            {isGroup ? (
              <p className="text-[10px] md:text-[11px] text-muted-foreground font-medium uppercase tracking-tight">
                {activeConversation.participants?.length || 0} participants
              </p>
            ) : (
              <p className="text-[10px] md:text-[11px] text-muted-foreground truncate font-medium">
                {activeConversation.other_participant?.email}
              </p>
            )}
          </div>
        </div>

        {/* Actions - Refined Icons */}
        <div className="flex items-center gap-1 md:gap-2">
          {/* Phone and Video buttons commented out for now */}
          {/* <Button
            variant="ghost"
            size="icon"
            className="hidden sm:flex rounded-full text-muted-foreground hover:text-button hover:bg-button/10 transition-colors"
          >
            <Phone className="w-4 h-4" />
          </Button>
          <Button
            variant="ghost"
            size="icon"
            className="hidden sm:flex rounded-full text-muted-foreground hover:text-button hover:bg-button/10 transition-colors"
          >
            <Video className="w-4 h-4" />
          </Button> */}

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="rounded-full text-muted-foreground hover:text-foreground"
              >
                <MoreVertical className="w-5 h-5" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent
              align="end"
              className="bg-card/90 backdrop-blur-xl border border-border/50 shadow-2xl rounded-2xl p-1.5 min-w-[180px]"
            >
              {isGroup && (
                <DropdownMenuItem
                  onClick={() => setGroupDetailsOpen(true)}
                  className="rounded-xl px-3 py-2"
                >
                  <Info className="w-4 h-4 mr-2 text-indigo-500" />
                  Group Details
                </DropdownMenuItem>
              )}
              <DropdownMenuItem
                onClick={() => setSharedFilesOpen(true)}
                className="rounded-xl px-3 py-2"
              >
                <Folder className="w-4 h-4 mr-2 text-yellow-500" />
                Shared Files
              </DropdownMenuItem>
              <div className="my-1 border-t border-border/30" />
              <DropdownMenuItem
                onClick={handleLeaveChat}
                className="text-red-500 focus:text-red-600 focus:bg-red-500/10 rounded-xl px-3 py-2"
              >
                Leave Chat
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>

      {/* Messages Area */}
      <div
        ref={messagesContainerRef}
        onScroll={handleScroll}
        className="flex-1 overflow-y-auto p-3 md:p-4 space-y-4"
      >
        {/* Load More Button */}
        {hasMore && (
          <div className="text-center">
            <Button
              variant="ghost"
              size="sm"
              onClick={handleLoadMore}
              disabled={isLoadingMessages}
            >
              {isLoadingMessages ? "Loading..." : "Load earlier messages"}
            </Button>
          </div>
        )}

        {isLoadingMessages && conversationMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full">
            <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-button"></div>
          </div>
        ) : conversationMessages.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground">
            <p>No messages yet. Start the conversation!</p>
          </div>
        ) : (
          conversationMessages.map((message, index) => (
            <React.Fragment key={message.id}>
              {/* Date Separator */}
              {shouldShowDateSeparator(
                message,
                conversationMessages[index - 1],
              ) && (
                <div className="flex items-center justify-center my-4">
                  <span className="px-3 py-1 text-xs text-muted-foreground bg-secondary rounded-full">
                    {formatDateSeparator(message.created_at)}
                  </span>
                </div>
              )}

              {/* System Message */}
              {message.message_type === "system" ? (
                <div className="flex justify-center">
                  <span className="px-3 py-1 text-xs text-muted-foreground bg-secondary/50 rounded-full">
                    {message.content}
                  </span>
                </div>
              ) : (
                <MessageBubble
                  message={message}
                  isOwn={message.is_own_message}
                  formatTime={formatMessageTime}
                  onReply={() => setReplyTo(message)}
                  onEdit={() => {
                    setEditingMessage(message);
                    setMessageText(message.content);
                    setReplyTo(null); // Clear reply when editing
                  }}
                  onDelete={(mode) => handleDeleteMessage(message.id, mode)}
                  onInfo={() => {
                    setSelectedMessageForInfo(message);
                    setMessageInfoOpen(true);
                  }}
                  isGroup={isGroup}
                  onToggleReaction={(emoji) =>
                    handleToggleReaction(message.id, emoji)
                  }
                  currentUser={user}
                />
              )}
            </React.Fragment>
          ))
        )}
        <div ref={messagesEndRef} />
      </div>

      {/* Floating Scroll to Bottom Button */}
      {(!isAtBottom || newMessageCount > 0) && (
        <div className="absolute bottom-20 md:bottom-24 right-4 md:right-8 z-30 animate-in fade-in slide-in-from-bottom-2">
          <Button
            size="icon"
            onClick={() => {
              messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
              setIsAtBottom(true);
              setNewMessageCount(0);
            }}
            className="w-9 h-9 md:w-10 md:h-10 rounded-full shadow-lg bg-button hover:bg-button/90 text-white relative transition-all active:scale-95"
          >
            <ArrowDown className="w-5 h-5" />
            {newMessageCount > 0 && (
              <span className="absolute -top-1.5 -right-1.5 flex h-5 w-5 md:h-6 md:w-6">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-red-400 opacity-75"></span>
                <span className="relative inline-flex rounded-full h-5 w-5 md:h-6 md:w-6 bg-red-500 text-[9px] md:text-[10px] items-center justify-center font-bold shadow-sm">
                  {newMessageCount > 99 ? "99+" : newMessageCount}
                </span>
              </span>
            )}
          </Button>
        </div>
      )}

      {/* Reply Preview */}
      {replyTo && (
        <div className="px-4 py-2 bg-secondary/50 border-t border-border flex items-center gap-2">
          <Reply className="w-4 h-4 text-button" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-button font-medium">
              Replying to {replyTo.sender?.first_name || "Unknown"}
            </p>
            <p className="text-sm text-muted-foreground truncate">
              {replyTo.content}
            </p>
          </div>
          <Button variant="ghost" size="icon" onClick={() => setReplyTo(null)}>
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* Edit Preview */}
      {editingMessage && (
        <div className="px-4 py-2 bg-secondary/50 border-t border-border flex items-center gap-2">
          <Edit className="w-4 h-4 text-button" />
          <div className="flex-1 min-w-0">
            <p className="text-xs text-button font-medium">Editing message</p>
            <p className="text-sm text-muted-foreground truncate">
              {editingMessage.content}
            </p>
          </div>
          <Button
            variant="ghost"
            size="icon"
            onClick={() => {
              setEditingMessage(null);
              setMessageText("");
            }}
          >
            <X className="w-4 h-4" />
          </Button>
        </div>
      )}

      {/* File Preview */}
      {filePreview && (
        <div className="px-4 py-4 bg-secondary/50 border-t border-border flex items-end gap-4 relative">
          <div className="relative group">
            <img
              src={filePreview}
              alt="Preview"
              className="w-24 h-24 object-cover rounded-lg border border-border"
            />
            <button
              onClick={() => {
                setSelectedFile(null);
                setFilePreview(null);
              }}
              className="absolute -top-2 -right-2 bg-red-500 text-white rounded-full p-1 opacity-100 hover:bg-red-600 transition-colors shadow-sm"
              type="button"
            >
              <X className="w-3 h-3" />
            </button>
          </div>
          <div className="flex-1">
            <p className="text-sm font-medium truncate">{selectedFile.name}</p>
            <p className="text-xs text-muted-foreground">
              {(selectedFile.size / 1024).toFixed(1)} KB
            </p>
          </div>
        </div>
      )}

      {/* Glassmorphic Footer */}
      {!canSendMessage ? (
        <div className="p-3 md:p-4 border-t border-border/50 bg-background/50 backdrop-blur-md">
          <div className="flex items-center justify-center gap-2 md:gap-3 py-2 md:py-3 px-4 md:px-6 bg-secondary/30 rounded-full border border-border/30">
            <Lock className="w-3.5 h-3.5 md:w-4 md:h-4 text-muted-foreground" />
            <p className="text-xs md:text-sm text-muted-foreground font-medium">
              Only admins can send messages in this group
            </p>
          </div>
        </div>
      ) : (
        <div className="p-2 md:p-4 bg-background/50 backdrop-blur-lg border-t border-border/30 sticky bottom-0 z-20">
          <form
            onSubmit={handleSendMessage}
            className="flex items-end gap-1.5 md:gap-2 w-full"
          >
            {/* Left Icons Group - Elevated Design */}
            <div className="flex items-center gap-0.5 bg-secondary/40 p-0.5 md:p-1 rounded-xl md:rounded-2xl border border-border/20 self-center">
              <DropdownMenu>
                <DropdownMenuTrigger asChild>
                  <Button
                    variant="ghost"
                    size="icon"
                    type="button"
                    className="h-8 w-8 md:h-9 md:w-9 rounded-lg md:rounded-xl hover:bg-background/60 hover:scale-105 transition-all text-muted-foreground"
                  >
                    <Plus className="w-4 h-4 md:w-5 md:h-5" />
                  </Button>
                </DropdownMenuTrigger>
                <DropdownMenuContent
                  align="start"
                  side="top"
                  sideOffset={15}
                  className="bg-card/90 backdrop-blur-xl border border-border/50 shadow-2xl rounded-2xl p-1.5 min-w-[200px]"
                >
                  <DropdownMenuItem
                    onClick={() => fileInputRef.current?.click()}
                    className="rounded-xl px-3 py-2"
                  >
                    <div className="w-8 h-8 rounded-lg bg-blue-500/10 flex items-center justify-center mr-3">
                      <Image className="w-4 h-4 text-blue-500" />
                    </div>
                    <span className="font-medium">Upload Image</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setShareFileDialogOpen(true)}
                    className="rounded-xl px-3 py-2"
                  >
                    <div className="w-8 h-8 rounded-lg bg-button/10 flex items-center justify-center mr-3">
                      <FileText className="w-4 h-4 text-button" />
                    </div>
                    <span className="font-medium">Share File</span>
                  </DropdownMenuItem>
                  <DropdownMenuItem
                    onClick={() => setShareFolderDialogOpen(true)}
                    className="rounded-xl px-3 py-2"
                  >
                    <div className="w-8 h-8 rounded-lg bg-yellow-500/10 flex items-center justify-center mr-3">
                      <Folder className="w-4 h-4 text-yellow-500" />
                    </div>
                    <span className="font-medium">Share Folder</span>
                  </DropdownMenuItem>
                </DropdownMenuContent>
              </DropdownMenu>

              <EmojiPicker
                onSelect={handleEmojiSelect}
                className="h-8 w-8 md:h-9 md:w-9 rounded-lg md:rounded-xl hover:bg-background/60 hover:scale-105 transition-all text-muted-foreground"
              />
              <GiphyPicker
                onSelect={handleGifSelect}
                className="h-8 w-8 md:h-9 md:w-9 rounded-lg md:rounded-xl hover:bg-background/60 hover:scale-105 transition-all text-muted-foreground"
              />
            </div>

            {/* Input Field - Floating Style */}
            <div className="flex-1 flex flex-col gap-1 md:gap-2 min-w-0 bg-secondary/40 rounded-xl md:rounded-2xl border border-border/20 px-2 md:px-3 py-1 focus-within:ring-2 focus-within:ring-button/30 transition-all shadow-inner">
              <input
                type="file"
                ref={fileInputRef}
                onChange={handleFileUpload}
                className="hidden"
                accept="image/*"
              />

              {!isRecordingVoice ? (
                <textarea
                  ref={textareaRef}
                  placeholder={
                    editingMessage ? "Edit message..." : "Type a message..."
                  }
                  value={messageText}
                  onChange={(e) => {
                    setMessageText(e.target.value);
                    e.target.style.height = "auto";
                    e.target.style.height = `${Math.min(e.target.scrollHeight, 120)}px`;
                  }}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" && !e.shiftKey) {
                      e.preventDefault();
                      handleSendMessage(e);
                      e.target.style.height = "auto";
                    }
                  }}
                  className="w-full bg-transparent border-none focus:outline-none focus-visible:outline-none focus:ring-0 focus-visible:ring-0 focus:border-none focus-visible:border-none text-foreground resize-none py-1.5 md:py-2 text-[14px] md:text-[15px] placeholder:text-muted-foreground/60 min-h-[36px] md:min-h-[40px] max-h-[120px] scrollbar-hide"
                  rows={1}
                />
              ) : (
                <div className="w-full flex items-center justify-end gap-2 py-1 md:py-1.5 animate-in slide-in-from-right-2">
                  <AudioRecorder
                    onSend={handleSendVoiceNote}
                    onCancel={() => setIsRecordingVoice(false)}
                    autoStart={true}
                  />
                </div>
              )}
            </div>

            {/* Send / Mic Button - Premium Design */}
            <div className="self-center flex items-center justify-center h-[40px] md:h-[46px] gap-2">
              {isSendingVoiceNote && !isRecordingVoice && (
                <div className="h-9 w-9 md:h-11 md:w-11 flex items-center justify-center">
                  <div className="w-4 h-4 md:w-5 md:h-5 border-2 border-button border-t-transparent rounded-full animate-spin" />
                </div>
              )}

              {!isRecordingVoice && (
                <>
                  {!messageText.trim() &&
                  !selectedFile &&
                  !isSendingVoiceNote ? (
                    <Button
                      type="button"
                      size="icon"
                      variant="ghost"
                      onClick={() => setIsRecordingVoice(true)}
                      className="h-9 w-9 md:h-11 md:w-11 rounded-full bg-secondary/50 hover:bg-button hover:text-white transition-all duration-300 shadow-sm"
                    >
                      <Mic className="w-4 h-4 md:w-5 md:h-5" />
                    </Button>
                  ) : messageText.trim() || selectedFile ? (
                    <Button
                      type="submit"
                      size="icon"
                      disabled={
                        (!messageText.trim() && !selectedFile) ||
                        isSendingMessage
                      }
                      className="h-9 w-9 md:h-11 md:w-11 rounded-full bg-button hover:bg-button/90 text-white shadow-lg shadow-button/30 hover:shadow-button/40 hover:scale-105 active:scale-95 transition-all duration-300 flex items-center justify-center"
                    >
                      {isSendingMessage && !isSendingVoiceNote ? (
                        <div className="w-3 h-3 md:w-4 md:h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      ) : (
                        <Send className="w-4 h-4 md:w-5 md:h-5 ml-0.5" />
                      )}
                    </Button>
                  ) : null}
                </>
              )}
            </div>
          </form>
        </div>
      )}

      {/* Share Dialogs */}
      <ShareFromSeninBoxDialog
        open={shareFileDialogOpen}
        onOpenChange={setShareFileDialogOpen}
        onShare={handleShareFile}
        type="file"
      />
      <ShareFromSeninBoxDialog
        open={shareFolderDialogOpen}
        onOpenChange={setShareFolderDialogOpen}
        onShare={handleShareFolder}
        type="folder"
      />

      {/* Group Details Dialog */}
      {isGroup && (
        <GroupChatDetailsDialog
          open={groupDetailsOpen}
          onOpenChange={setGroupDetailsOpen}
          conversation={activeConversation}
          onUpdate={onRefreshConversations}
        />
      )}

      <MessageInfoDialog
        open={messageInfoOpen}
        onOpenChange={setMessageInfoOpen}
        message={selectedMessageForInfo}
      />

      <SharedFilesDialog
        open={sharedFilesOpen}
        onOpenChange={setSharedFilesOpen}
        conversationId={activeConversation?.id}
      />
    </div>
  );
}

// Message Bubble Component
function MessageBubble({
  message,
  isOwn,
  formatTime,
  onReply,
  onEdit,
  onDelete,
  onInfo,
  isGroup,
  onToggleReaction,
  currentUser,
}) {
  const getInitials = (name) => {
    if (!name) return "?";
    return name[0].toUpperCase();
  };

  return (
    <div
      className={cn(
        "flex gap-2 max-w-[90%] md:max-w-[80%] group min-w-0",
        isOwn ? "ml-auto flex-row-reverse" : "",
      )}
    >
      {/* Avatar (only for others) */}
      {!isOwn && (
        <div className="w-8 h-8 rounded-full bg-button/20 flex items-center justify-center text-button text-sm font-medium shrink-0">
          {message.sender?.profile_picture ? (
            <ContaboImage
              src={message.sender.profile_picture}
              alt=""
              className="w-full h-full rounded-full object-cover"
            />
          ) : (
            getInitials(message.sender?.first_name || message.sender?.email)
          )}
        </div>
      )}

      <div className={cn("flex flex-col min-w-0", isOwn ? "items-end" : "items-start")}>
        {/* Sender Name (for group chats) */}
        {!isOwn && message.sender && (
          <span className="text-xs text-muted-foreground mb-1">
            {message.sender.first_name || message.sender.email}
          </span>
        )}

        <div className={cn("flex items-center gap-1 group/bubble relative", !isOwn ? "flex-row-reverse" : "")}>
          {/* Reaction Picker Button */}
          <div
            className={cn(
              "opacity-0 group-hover/bubble:opacity-100 transition-opacity duration-200",
              isOwn ? "mr-1" : "ml-1",
            )}
          >
            <ReactionPicker onSelect={onToggleReaction} />
          </div>

          <div
            className={cn("flex flex-col min-w-0", isOwn ? "items-end" : "items-start")}
          >
            {/* Reply Preview */}
            {message.reply_to_preview && (
              <div
                className={cn(
                  "px-3 py-1 mb-1 rounded-lg text-xs border-l-2",
                  isOwn
                    ? "bg-button/10 border-button/50"
                    : "bg-secondary border-muted-foreground",
                )}
              >
                <p className="font-medium text-muted-foreground">
                  {message.reply_to_preview.sender_name}
                </p>
                <p className="truncate text-muted-foreground">
                  {message.reply_to_preview.content}
                </p>
              </div>
            )}

            {/* Message Bubble Container */}
            <div
              className={cn(
                "px-4 py-2 rounded-2xl relative max-w-full overflow-hidden",
                message.message_type === "voice" ? "p-1" : "px-4 py-2",
                isOwn
                  ? "bg-button text-white rounded-br-md"
                  : "bg-secondary text-foreground rounded-bl-md",
              )}
            >
              {/* Voice Player */}
              {message.message_type === "voice" && (
                <AudioPlayer
                  src={message.attachment_url}
                  attachmentKey={message.attachment_key}
                  duration={message.attachment_duration}
                  isOwnMessage={isOwn}
                />
              )}

              {/* File Attachment */}
              {message.message_type === "file" && message.attachment_name && (
                <div
                  className={cn(
                    "flex items-center gap-2 mb-2 p-2 rounded cursor-pointer hover:opacity-80",
                    isOwn ? "bg-white/10" : "bg-black/10",
                  )}
                >
                  <FileText className="w-5 h-5 shrink-0" />
                  <span className="text-sm truncate flex-1">
                    {message.attachment_name}
                  </span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </div>
              )}

              {/* Folder Attachment */}
              {message.message_type === "folder" && message.attachment_name && (
                <div
                  className={cn(
                    "flex items-center gap-2 mb-2 p-2 rounded cursor-pointer hover:opacity-80",
                    isOwn ? "bg-white/10" : "bg-black/10",
                  )}
                >
                  <Folder className="w-5 h-5 shrink-0 text-yellow-500" />
                  <span className="text-sm truncate flex-1">
                    {message.attachment_name}
                  </span>
                  <ExternalLink className="w-4 h-4 shrink-0" />
                </div>
              )}

              {/* Image Attachment */}
              {message.message_type === "image" &&
                (message.attachment_key || message.attachment_url) && (
                  <div className="mb-2 max-w-full overflow-hidden rounded">
                    <ContaboImage
                      src={message.attachment_key || message.attachment_url}
                      alt={message.attachment_name || "Sent image"}
                      className="max-w-[300px] h-auto object-cover rounded cursor-pointer hover:opacity-90"
                      onClick={() => {}}
                      isFullSize={true}
                    />
                  </div>
                )}

              {/* GIF Attachment */}
              {message.message_type === "gif" && message.attachment_url && (
                <div className="mb-2 max-w-full overflow-hidden rounded">
                  <img
                    src={message.attachment_url}
                    alt={message.attachment_name || "Sent GIF"}
                    className="max-w-[250px] sm:max-w-[300px] h-auto object-contain rounded cursor-pointer hover:opacity-95"
                    loading="lazy"
                    onClick={() =>
                      window.open(message.attachment_url, "_blank")
                    }
                  />
                </div>
              )}

              {/* Text Content */}
              {message.content && (
                <p
                  className="whitespace-pre-wrap break-words overflow-wrap-anywhere"
                  style={{ 
                    fontSize: `${currentUser?.chat_font_size || 14}px`,
                    wordBreak: 'break-word',
                    overflowWrap: 'anywhere'
                  }}
                >
                  {(() => {
                    const urlRegex = /(https?:\/\/[^\s]+|www\.[^\s]+)/gi;
                    const parts = message.content.split(urlRegex);
                    return parts.map((part, i) => {
                      if (part.match(urlRegex)) {
                        const href = part.toLowerCase().startsWith('http') ? part : `http://${part}`;
                        return (
                          <a 
                            key={i} 
                            href={href} 
                            target="_blank" 
                            rel="noopener noreferrer" 
                            className={cn(
                              "underline transition-opacity hover:opacity-80 break-all",
                              isOwn ? "text-white font-medium" : "text-button font-medium"
                            )}
                          >
                            {part}
                          </a>
                        );
                      }
                      return part;
                    });
                  })()}
                </p>
              )}

              {/* Time & Status */}
              <div
                className={cn(
                  "flex items-center gap-1 mt-1",
                  isOwn ? "justify-end" : "justify-start",
                )}
              >
                <span
                  className={cn(
                    "text-xs",
                    isOwn ? "text-white/70" : "text-muted-foreground",
                  )}
                >
                  {formatTime(message.created_at)}
                  {message.is_edited && " · Edited"}
                </span>
                {isOwn && (
                  <MessageStatusIcon status={message.read_status || "sent"} />
                )}
              </div>
            </div>

            {/* Reactions Display (Luxury Style) */}
            {message.reactions && message.reactions.length > 0 && (
              <div
                className={cn(
                  "flex flex-wrap gap-1 mt-1",
                  isOwn ? "justify-end" : "justify-start",
                )}
              >
                <div className="flex flex-wrap gap-1">
                  {Array.from(
                    new Set(message.reactions.map((r) => r.emoji)),
                  ).map((emoji) => {
                    const count = message.reactions.filter(
                      (r) => r.emoji === emoji,
                    ).length;
                    const hasReacted = message.reactions.some(
                      (r) => r.emoji === emoji && r.user.id === currentUser?.id,
                    );
                    return (
                      <button
                        key={emoji}
                        onClick={() => onToggleReaction(emoji)}
                        className={cn(
                          "flex items-center gap-1 px-2 py-0.5 rounded-full text-xs border transition-all duration-200",
                          hasReacted
                            ? "bg-button text-white border-button shadow-sm scale-105"
                            : "bg-secondary border-border text-foreground hover:bg-secondary/80",
                        )}
                      >
                        <span>{emoji}</span>
                        {count > 1 && (
                          <span className="font-semibold">{count}</span>
                        )}
                      </button>
                    );
                  })}
                </div>
              </div>
            )}
          </div>
        </div>

        {/* Action Menu (Reply, Delete, etc.) */}
        <div
          className={cn(
            "opacity-0 group-hover:opacity-100 transition-opacity flex gap-1 mt-1",
            isOwn ? "flex-row-reverse" : "",
          )}
        >
          <Button
            variant="ghost"
            size="icon"
            className="h-6 w-6"
            onClick={onReply}
          >
            <Reply className="w-3 h-3" />
          </Button>

          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button variant="ghost" size="icon" className="h-6 w-6">
                <MoreVertical className="w-3 h-3" />
              </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align={isOwn ? "end" : "start"}>
              {isOwn && message.message_type === "text" && (
                <DropdownMenuItem onClick={onEdit}>
                  <Edit className="w-3 h-3 mr-2" />
                  Edit message
                </DropdownMenuItem>
              )}
              {isOwn && (
                <DropdownMenuItem
                  onClick={() => onDelete("everyone")}
                  className="text-red-500 focus:text-red-500"
                >
                  <Trash className="w-3 h-3 mr-2" />
                  Delete for everyone
                </DropdownMenuItem>
              )}
              {isOwn && isGroup && (
                <DropdownMenuItem onClick={onInfo}>
                  <Info className="w-3 h-3 mr-2" />
                  Message Info
                </DropdownMenuItem>
              )}
              <DropdownMenuItem onClick={() => onDelete("me")}>
                <Trash className="w-3 h-3 mr-2" />
                Delete for me
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </div>
      </div>
    </div>
  );
}

// Fixed Reaction Picker Component
function ReactionPicker({ onSelect }) {
  const [showFullPicker, setShowFullPicker] = useState(false);
  const quickEmojis = ["👍", "❤️", "😂", "😮", "😢", "🔥"];

  return (
    <Popover onOpenChange={(open) => !open && setShowFullPicker(false)}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className="h-6 w-6 rounded-full bg-background border border-border shadow-sm hover:scale-110 transition-transform"
        >
          <Smile className="w-4 h-4 text-muted-foreground" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        className={cn(
          "p-1 border border-border bg-card shadow-lg animate-in zoom-in-50 duration-200",
          showFullPicker
            ? "w-80 rounded-xl"
            : "w-auto rounded-full flex items-center gap-1",
        )}
      >
        {!showFullPicker ? (
          <>
            {quickEmojis.map((emoji) => (
              <button
                key={emoji}
                onClick={() => onSelect(emoji)}
                className="w-8 h-8 flex items-center justify-center hover:bg-secondary rounded-full transition-colors text-xl hover:scale-125 duration-200"
              >
                {emoji}
              </button>
            ))}
            <div className="w-px h-6 bg-border mx-1" />
            <button
              onClick={() => setShowFullPicker(true)}
              className="w-8 h-8 flex items-center justify-center hover:bg-secondary rounded-full transition-colors text-muted-foreground hover:text-foreground hover:scale-125 duration-200"
            >
              <Plus className="w-4 h-4" />
            </button>
          </>
        ) : (
          <div className="flex flex-col">
            <div className="p-2 border-b border-border flex items-center justify-between">
              <span className="text-xs font-medium text-muted-foreground ml-1">
                Select Reaction
              </span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setShowFullPicker(false)}
              >
                <ArrowLeft className="w-3 h-3" />
              </Button>
            </div>
            <div className="p-1">
              <EmojiPicker
                onSelect={(emoji) => {
                  onSelect(emoji);
                  setShowFullPicker(false);
                }}
                className="hidden" // We want to hide the nested trigger
                isEmbedded={true}
              />
            </div>
          </div>
        )}
      </PopoverContent>
    </Popover>
  );
}

// Message Status Icon Component
function MessageStatusIcon({ status }) {
  if (status === "read") {
    return <CheckCheck className="w-3 h-3 text-blue-500" />;
  }
  if (status === "delivered") {
    return <CheckCheck className="w-3 h-3 text-muted-foreground/70" />;
  }
  return <Check className="w-3 h-3 text-muted-foreground/70" />;
}

export default ChatWindow;
