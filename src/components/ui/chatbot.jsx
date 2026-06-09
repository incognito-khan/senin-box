"use client";

import React, { useState, useRef, useEffect } from "react";
import { useRouter, usePathname } from "next/navigation";
import { queryChatbot, getChatbotHistory } from "@/lib/chatbotService";
import { cn } from "@/lib/utils";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { fetchUserProfile } from "@/store/slices/authSlice";
import {
  fetchFiles,
  fetchFolders,
  fetchTrashedFiles,
  fetchTrashedFolders,
} from "@/store/slices/filesSlice";
import { fileService } from "@/lib/fileService";
import {
  LucideLightbulb,
  LucideX,
  LucideExternalLink,
  Folder,
} from "lucide-react";

export default function Chatbot() {
  const router = useRouter();
  const pathname = usePathname();
  const [isOpen, setIsOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [loading, setLoading] = useState(false);
  const [initialLoading, setInitialLoading] = useState(true);
  const [page, setPage] = useState(1);
  const [hasNextPage, setHasNextPage] = useState(false);
  const [isFetchingMore, setIsFetchingMore] = useState(false);
  const messagesEndRef = useRef(null);
  const hasFetchedHistory = useRef(false);
  const currentSuggestionIdRef = useRef(null); // Fix: Added missing ref
  const dispatch = useAppDispatch();

  // Redux state for suggestions
  const { user, storage, storageLimit, isAuthenticated } = useAppSelector(
    (state) => state.auth,
  );
  const { files, folders, trashedFiles, trashedFolders } = useAppSelector(
    (state) => state.files,
  );

  const [suggestions, setSuggestions] = useState([]);
  const [currentIdx, setCurrentIdx] = useState(0);
  const [showSuggestion, setShowSuggestion] = useState(false);
  const [dismissedUntil, setDismissedUntil] = useState(0);
  const [folderContext, setFolderContext] = useState(null); // Context for drag-and-drop
  const [isDraggingOver, setIsDraggingOver] = useState(false);

  // Reset dismissal or check expiry on navigation
  useEffect(() => {
    const now = Date.now();
    if (now > dismissedUntil) {
      setDismissedUntil(0);
    }
  }, [pathname, dismissedUntil]);

  const scrollToBottom = () => {
    messagesEndRef.current?.scrollIntoView({ behavior: "smooth" });
  };

  useEffect(() => {
    if (isOpen) {
      scrollToBottom();
    }
  }, [messages, isOpen]);

  // Fetch history when chat is first opened
  useEffect(() => {
    const fetchHistory = async () => {
      try {
        const data = await getChatbotHistory(1, 50);
        if (data.history && data.history.length > 0) {
          setMessages(data.history);
          setHasNextPage(data.pagination?.has_next || false);
          setPage(1);
        } else {
          setMessages([
            {
              role: "bot",
              content:
                "Hi there! 👋 I'm your Senin Bot helper. Ask me anything, or say **'Take me to Settings'** to navigate! ✨",
            },
          ]);
        }
      } catch (err) {
        console.error("Failed to fetch chat history:", err);
        setMessages([
          {
            role: "bot",
            content:
              "Hi there! 👋 I'm your Senin Bot helper. How can I help you today? ✨",
          },
        ]);
      } finally {
        setInitialLoading(false);
      }
    };

    if (isOpen && !hasFetchedHistory.current) {
      fetchHistory();
      hasFetchedHistory.current = true;
    }
  }, [isOpen]);

  const handleLoadMore = async () => {
    if (isFetchingMore || !hasNextPage) return;

    try {
      setIsFetchingMore(true);
      const nextPage = page + 1;
      const data = await getChatbotHistory(nextPage, 50);
      
      if (data.history) {
        setMessages((prev) => [...data.history, ...prev]);
        setHasNextPage(data.pagination?.has_next || false);
        setPage(nextPage);
      }
    } catch (err) {
      console.error("Failed to load more history:", err);
    } finally {
      setIsFetchingMore(false);
    }
  };

  // 1. Suggestion Selection Logic (Updates only when recommendation changes)
  useEffect(() => {
    if (!user || isOpen || user?.ai_suggestions_enabled === false) {
      if (suggestions.length > 0) setSuggestions([]);
      return;
    }

    const generateSuggestions = () => {
      const list = [];

      // 0. Next Plan Suggestion (Highest Priority for Family/Organization pages)
      if (
        pathname === "/dashboard/family" ||
        pathname === "/dashboard/organization"
      ) {
        const PLANS = [
          { id: "free", name: "Free", storage: "25GB" },
          { id: "starter", name: "Starter", storage: "50GB" },
          { id: "plus", name: "Plus", storage: "200GB" },
          { id: "pro", name: "Pro", storage: "1TB" },
          { id: "ultra", name: "Ultra", storage: "2TB" },
        ];

        const currentPlanId = user?.subscription_plan || "free";
        const currentIndex = PLANS.findIndex((p) => p.id === currentPlanId);

        if (currentIndex !== -1 && currentIndex < PLANS.length - 1) {
          const nextPlan = PLANS[currentIndex + 1];
          list.push({
            id: `upgrade-plan-${nextPlan.id}`,
            text: `Need more space for your team? Upgrade to the ${nextPlan.name} plan for an extra ${nextPlan.storage} of storage! 🚀`,
            actionLabel: "View Benefits",
            actionUrl: "/dashboard/pricing",
            icon: "💎",
          });
        }
      }

      // 0.5. Subscription Expiry Reminder (Starting 7 days before)
      if (user?.subscription_expires_at && user?.subscription_plan !== "free") {
        const expiryDate = new Date(user.subscription_expires_at);
        const now = new Date();
        const diffDays = Math.ceil((expiryDate - now) / (1000 * 60 * 60 * 24));

        if (diffDays <= 7 && diffDays > 0) {
          list.push({
            id: "subscription-expiry-reminder",
            text: `Your subscription expires in ${diffDays} day${diffDays > 1 ? "s" : ""}! 📅 Renew now to keep your storage and features. ✨`,
            actionLabel: "Renew Plan",
            actionUrl: "/dashboard/pricing",
            icon: "🚨",
          });
        } else if (diffDays <= 0) {
          // Grace period notice
          const graceDiff = Math.ceil(
            (expiryDate.getTime() + 7 * 24 * 60 * 60 * 1000 - now.getTime()) /
              (1000 * 60 * 60 * 24),
          );
          if (graceDiff > 0) {
            list.push({
              id: "subscription-grace-period",
              text: `Your subscription has expired, but you are in a 7-day grace period! ⏳ Renew now to avoid data pruning. ⚠️`,
              actionLabel: "Renew Now",
              actionUrl: "/dashboard/pricing",
              icon: "⏳",
            });
          }
        }
      }

      // 1. Critical Storage (>99%)
      if (storageLimit && storage >= storageLimit * 0.99) {
        list.push({
          id: "crit-storage",
          text: "You've hit your storage limit! Clear some space to keep uploading. ⚠️",
          actionLabel: "Upgrade Plan",
          actionUrl: "/dashboard/pricing",
          icon: "⚠️",
        });
      }

      // 2. Trash Cleanup (>10 items total in trash)
      const totalTrash =
        (trashedFiles?.length || 0) + (trashedFolders?.length || 0);
      if (totalTrash > 10) {
        list.push({
          id: "trash-cleanup",
          text: `You have ${totalTrash} items in your trash. Empty it to free up some space! 🧹`,
          actionLabel: "View Trash",
          actionUrl: "/dashboard/trash",
          icon: "🧹",
        });
      }

      // 3. Low Storage (>80%)
      if (storageLimit && storage >= storageLimit * 0.8) {
        list.push({
          id: "low-storage",
          text: "Running low on storage. Consider upgrading your plan for more space. 🚀",
          actionLabel: "See Pricing",
          actionUrl: "/dashboard/pricing",
          icon: "💎",
        });
      }

      // 4. Profile Completion
      if (!user.profile_picture) {
        list.push({
          id: "profile-pic",
          text: "A profile picture helps people recognize you. Want to upload one? 👤",
          actionLabel: "Go to Profile",
          actionUrl: "/dashboard/profile",
          icon: "👤",
        });
      }

      // 5. Welcome / New User (No files)
      if (files?.length === 0 && folders?.length === 0) {
        list.push({
          id: "welcome-files",
          text: "Welcome! Ready to secure your first file? Click 'New' on the sidebar! ✨",
          actionLabel: "How it works",
          actionUrl: "/help",
          icon: "✨",
        });
      }

      // 6. Permanent / General Hint: Disable suggestions
      list.push({
        id: "disable-hint",
        text: "Tip: You can disable these AI suggestions from the settings page! ⚙️",
        actionLabel: "Settings",
        actionUrl: "/dashboard/settings",
        icon: "⚙️",
      });

      return list;
    };

    const newSuggestions = generateSuggestions();

    // Only update if the list has changed meaningfully
    const currentIds = suggestions.map((s) => s.id).join(",");
    const newIds = newSuggestions.map((s) => s.id).join(",");

    if (currentIds !== newIds) {
      setSuggestions(newSuggestions);
      setCurrentIdx(0);
    }
  }, [
    user,
    storage,
    storageLimit,
    files,
    folders,
    trashedFiles,
    trashedFolders,
    isOpen,
    suggestions,
    pathname, // Added pathname here
  ]);

  // 2. Suggestion Display Logic (Handles looping and delays)
  useEffect(() => {
    const isSuppressed = Date.now() < dismissedUntil;

    if (suggestions.length > 0 && !isOpen && !isSuppressed) {
      // Show first suggestion after 2s
      const initialTimer = setTimeout(() => {
        setShowSuggestion(true);
      }, 2000);

      // If multiple suggestions, start a loop
      let loopTimer;
      if (suggestions.length > 1) {
        loopTimer = setInterval(() => {
          setShowSuggestion(false);
          // Small delay for fade-out before switching and fading-in
          setTimeout(() => {
            setCurrentIdx((prev) => (prev + 1) % suggestions.length);
            setShowSuggestion(true);
          }, 600);
        }, 8000); // Cycle every 8 seconds
      }

      return () => {
        clearTimeout(initialTimer);
        if (loopTimer) clearInterval(loopTimer);
      };
    } else {
      setShowSuggestion(false);
    }
  }, [suggestions.length, isOpen]);

  // Expose for testing
  useEffect(() => {
    if (typeof window !== "undefined") {
      window.testSuggestions = (type) => {
        if (type === "clear") {
          setSuggestions([]);
          return;
        }
        const mock = [
          {
            id: "test-profile",
            text: "Test: Upload a profile picture! 👤",
            actionLabel: "Go to Profile",
            icon: "👤",
          },
          {
            id: "test-storage",
            text: "Test: Storage is almost full! ⚠️",
            actionLabel: "Upgrade",
            icon: "⚠️",
          },
        ];
        setSuggestions(mock);
        setCurrentIdx(0);
        setShowSuggestion(true);
      };
    }
  }, []);

  const handleSend = async (e) => {
    e.preventDefault();
    if (!input.trim() || loading) return;

    const userMessage = input.trim();
    setInput("");
    setMessages((prev) => [...prev, { role: "user", content: userMessage }]);
    setLoading(true);

    try {
      const data = await queryChatbot(
        folderContext
          ? `${userMessage} (Context: This refers to folder ID ${folderContext.id} named "${folderContext.name}")`
          : userMessage,
      );

      console.log("DEBUG: Chatbot Response:", data);

      const isDeleteRequest = data.action?.type === "request_delete_folder";
      const aiName = data.action?.name || folderContext?.name || null;
      const aiId = data.action?.folder_id || folderContext?.id || null;

      const botMessage = {
        role: "bot",
        content: data.response,
        action: data.action || null,
        // Always show buttons for delete — resolve ID at confirm time
        isConfirmation: isDeleteRequest,
        folderToDelete: isDeleteRequest ? { id: aiId, name: aiName } : null,
      };

      setMessages((prev) => [...prev, botMessage]);

      // Handle other custom folder actions
      if (data.action?.type === "create_folder" && data.action.name) {
        handleCreateFolder(data.action.name, data.action.parent_folder_id);
      } else if (
        data.action?.type === "rename_folder" &&
        data.action.new_name
      ) {
        handleRenameFolder(data.action.folder_id, data.action.new_name, data.action.name || null);
      }
    } catch (err) {
      console.error("Chatbot query error:", err);
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          content:
            "Oops! 🤖 I'm having a little trouble connecting. Please try again later!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateFolder = async (name, parentFolderId) => {
    try {
      setLoading(true);
      const data = { name };

      // Use parentFolderId from AI action or folderContext
      const resolvedParentId = parentFolderId || folderContext?.id;
      if (resolvedParentId) {
        data.parent_folder_id = resolvedParentId;
      }

      const result = await fileService.createFolder(data);
      if (result.success) {
        dispatch(fetchFolders()); // Refresh UI
        const confirmMsg = resolvedParentId
          ? `Successfully created subfolder "${name}" inside "${folderContext?.name || "the folder"}"! 📁✨`
          : `Successfully created folder "${name}" for you! 📁✨`;

        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            content: confirmMsg,
          },
        ]);
      }
    } catch (error) {
      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          content: "Failed to create the folder. Please try again!",
        },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const addConfirmationMessage = (folderId, folderName) => {
    setMessages((prev) => [
      ...prev,
      {
        role: "bot",
        content: `Are you sure you want to delete the folder "${folderName}"? This cannot be undone! ⚠️`,
        isConfirmation: true,
        folderToDelete: { id: folderId, name: folderName },
      },
    ]);
  };

  const handleRenameFolder = async (folderId, newName, oldName = null) => {
    try {
      setLoading(true);
      let resolvedId = folderId;

      // Reject the AI placeholder literal "id_if_known"
      if (resolvedId && resolvedId.toString().includes("id_if_known")) {
        resolvedId = null;
      }

      // Use folderContext as fallback for rename if ID missing
      if (!resolvedId && folderContext) {
        resolvedId = folderContext.id;
      }

      // If still no ID, try to match by old folder name
      if (!resolvedId && oldName) {
        let liveFolders = folders || [];

        // Try to get fresh folder list from API for accuracy
        try {
          const freshData = await fileService.getFolders();
          if (freshData?.folders?.length) {
            liveFolders = freshData.folders;
          }
        } catch (_) {
          // fallback to Redux state
        }

        const keyword = oldName.toLowerCase();

        // 1. Prefer exact match
        let matched = liveFolders.find(
          (f) => f.name?.toLowerCase() === keyword,
        );
        // 2. Fallback: folder name contains keyword
        if (!matched) {
          matched = liveFolders.find((f) =>
            f.name?.toLowerCase().includes(keyword),
          );
        }
        // 3. Fallback: keyword contains folder name
        if (!matched) {
          matched = liveFolders.find((f) =>
            keyword.includes(f.name?.toLowerCase()),
          );
        }

        if (matched) {
          resolvedId = matched.id;
        }
      }

      if (!resolvedId) {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            content:
              "I'm not sure which folder you want to rename. Please drag it onto me so I can identify it! 🤖",
          },
        ]);
        return;
      }

      await fileService.updateFolder(resolvedId, { name: newName });
      dispatch(fetchFolders());

      // Update local context name if it was the renamed folder
      if (String(folderContext?.id) === String(resolvedId)) {
        setFolderContext((prev) => ({ ...prev, name: newName }));
      }

      setMessages((prev) => [
        ...prev,
        {
          role: "bot",
          content: `Successfully renamed the folder to "**${newName}**"! ✨`,
        },
      ]);
      setFolderContext(null);
    } catch (error) {
      const errorMsg = error?.message || "Failed to rename the folder.";
      setMessages((prev) => [
        ...prev,
        { role: "bot", content: `${errorMsg} ❌` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmDelete = async (folder, msgIndex) => {
    try {
      setLoading(true);

      let resolvedId = folder?.id;
      let resolvedName = folder?.name;

      // If we don't have an ID yet, fetch fresh folder list and match by name
      if (!resolvedId && resolvedName) {
        let liveFolders = folders || [];

        // Try to get fresh folder list from API for accuracy
        try {
          const freshData = await fileService.getFolders();
          if (freshData?.folders?.length) {
            liveFolders = freshData.folders;
          }
        } catch (_) {
          // fallback to Redux state
        }

        const keyword = resolvedName.toLowerCase();

        // 1. Prefer exact match
        let matched = liveFolders.find(
          (f) => f.name?.toLowerCase() === keyword,
        );
        // 2. Fallback: folder name contains the keyword (e.g. "bot" → "bot folder")
        if (!matched) {
          matched = liveFolders.find((f) =>
            f.name?.toLowerCase().includes(keyword),
          );
        }
        // 3. Fallback: keyword contains the folder name (e.g. "bot folder" → "bot")
        if (!matched) {
          matched = liveFolders.find((f) =>
            keyword.includes(f.name?.toLowerCase()),
          );
        }

        if (matched) {
          resolvedId = matched.id;
          resolvedName = matched.name;
        }
      }

      // Last resort: use folderContext
      if (!resolvedId && folderContext) {
        resolvedId = folderContext.id;
        resolvedName = folderContext.name;
      }

      if (!resolvedId) {
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            content: `I couldn't find a folder matching "${resolvedName}". Please drag the folder onto me so I can identify it exactly! 🤖`,
          },
        ]);
        return;
      }

      await fileService.deleteFolder(resolvedId);
      dispatch(fetchFolders());
      setFolderContext(null);

      setMessages((prev) =>
        prev
          .map((msg, i) =>
            i === msgIndex ? { ...msg, isConfirmation: false } : msg,
          )
          .concat([
            {
              role: "bot",
              content: `Folder "${resolvedName}" has been deleted. 🗑️`,
            },
          ]),
      );
    } catch (error) {
      const errorMsg = error?.message || "Failed to delete the folder.";
      setMessages((prev) => [
        ...prev,
        { role: "bot", content: `${errorMsg} ❌` },
      ]);
    } finally {
      setLoading(false);
    }
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDraggingOver(false);
    try {
      const data = e.dataTransfer.getData("folder_context");
      if (data) {
        const folder = JSON.parse(data);
        setFolderContext(folder);
        setMessages((prev) => [
          ...prev,
          {
            role: "bot",
            content: `Received! I'm now looking at the folder: **${folder.name}**. What should I do with it? 📁`,
          },
        ]);
        if (!isOpen) setIsOpen(true);
      }
    } catch (err) {
      console.error("Drop error:", err);
    }
  };

  const handleNavigate = (url) => {
    setIsOpen(false);
    router.push(url);
  };

  // Quick action suggestions shown in the chat
  const quickActions = [
    { label: "⚙️ Settings", url: "/dashboard/settings" },
    { label: "👤 Profile", url: "/dashboard/profile" },
    { label: "📁 My Files", url: "/dashboard/my-box" },
    { label: "💎 Pricing", url: "/dashboard/pricing" },
  ];

  if (!isAuthenticated) return null;

  return (
    <div className="fixed bottom-6 right-6 z-9999 flex flex-col items-end">
      {/* Chat Suggestion Bubble */}
      {showSuggestion && suggestions[currentIdx] && Date.now() >= dismissedUntil && (
        <div className="mb-4 mr-2 max-w-[280px] animate-in slide-in-from-bottom-5 fade-in duration-500">
          <div className="relative group">
            <div className="absolute -inset-0.5 bg-gradient-to-r from-primary/50 to-teal-500/50 rounded-2xl blur opacity-30 group-hover:opacity-100 transition duration-1000 group-hover:duration-200"></div>
            <div className="relative bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border border-white/20 dark:border-zinc-800/50 p-4 rounded-2xl shadow-xl">
              <button
                onClick={() => {
                  setDismissedUntil(Date.now() + 90000); // 90 seconds
                  setShowSuggestion(false);
                }}
                className="absolute top-2 right-2 p-1 cursor-pointer text-zinc-400 hover:text-zinc-600 dark:hover:text-zinc-200 transition-colors"
              >
                <LucideX size={14} />
              </button>

              <div className="flex gap-3">
                <div className="flex-shrink-0 w-10 h-10 bg-primary/10 dark:bg-primary/20 rounded-xl flex items-center justify-center text-xl">
                  {suggestions[currentIdx].icon}
                </div>
                <div className="flex-1 min-w-0">
                  <p className="text-sm font-medium text-zinc-900 dark:text-zinc-100 leading-snug mb-2">
                    {suggestions[currentIdx].text}
                  </p>
                  <button
                    onClick={() => {
                      if (suggestions[currentIdx].actionUrl) {
                        handleNavigate(suggestions[currentIdx].actionUrl);
                      }
                      setShowSuggestion(false);
                    }}
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-teal-600 cursor-pointer hover:underline group/btn"
                  >
                    {suggestions[currentIdx].actionLabel}
                    <LucideExternalLink
                      size={12}
                      className="group-hover/btn:translate-x-0.5 group-hover/btn:-translate-y-0.5 transition-transform"
                    />
                  </button>
                </div>
              </div>
            </div>

            {/* Arrow */}
            <div className="absolute -bottom-2 right-6 w-4 h-4 bg-white/80 dark:bg-zinc-900/80 backdrop-blur-xl border-r border-b border-white/20 dark:border-zinc-800/50 rotate-45"></div>
          </div>
        </div>
      )}

      {/* Chat Window */}
      {isOpen && (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDrop}
          className="mb-4 w-[350px] sm:w-[400px] h-[550px] bg-card rounded-3xl shadow-2xl border-2 border-primary/20 flex flex-col overflow-hidden animate-in slide-in-from-bottom-5 duration-300 relative"
        >
          {/* Drag Overlay */}
          {isDraggingOver && (
            <div className="absolute inset-0 z-50 flex flex-col items-center justify-center bg-primary/10 backdrop-blur-sm border-4 border-dashed border-secondary-background rounded-3xl pointer-events-none animate-in fade-in zoom-in duration-200">
              <div className="w-20 h-20 bg-teal-600 rounded-full flex items-center justify-center text-white animate-bounce mb-4">
                <Folder size={40} />
              </div>
              <p className="text-teal-600 font-bold text-lg">
                Drop folder here! 📁
              </p>
              <p className="text-primary/70 text-sm">to set as chat context</p>
            </div>
          )}
          {/* Header */}
          <div className="bg-card p-4 text-foreground flex justify-between items-center shadow-md">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 bg-white/20 rounded-2xl flex items-center justify-center text-2xl backdrop-blur-sm">
                <img
                  src="/logo.png"
                  alt="🤖"
                  className="w-full h-full object-cover"
                />
              </div>
              <div>
                <h3 className="font-bold leading-tight">Senin Bot</h3>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 bg-green-400 rounded-full animate-pulse"></span>
                  <span className="text-[10px] opacity-80 uppercase tracking-wider font-semibold">
                    Online & Ready
                  </span>
                </div>
              </div>
            </div>
            <button
              onClick={() => setIsOpen(false)}
              className="w-8 h-8 rounded-full hover:bg-white/20 flex items-center justify-center transition-colors cursor-pointer"
            >
              ✕
            </button>
          </div>

          {/* Quick Actions Bar */}
          <div className="px-3 py-2 border-b border-border bg-secondary flex gap-1.5 overflow-x-auto scrollbar-hide shrink-0">
            {quickActions.map((qa) => (
              <button
                key={qa.url}
                onClick={() => handleNavigate(qa.url)}
                className="text-[10px] font-semibold whitespace-nowrap bg-chatbot-links hover:bg-chatbot-links/50 text-teal-600 cursor-pointer px-2.5 py-1 rounded-full transition-colors shrink-0"
              >
                {qa.label}
              </button>
            ))}
          </div>

          {/* Messages */}
          <div className="flex-1 overflow-y-auto p-4 space-y-4 scrollbar-hide scrollbar-thumb-zinc-200 dark:scrollbar-thumb-zinc-800">
            {initialLoading ? (
              <div className="flex items-center justify-center h-full">
                <div className="w-8 h-8 border-4 border-primary/30 border-t-primary rounded-full animate-spin"></div>
              </div>
            ) : (
              <>
                {hasNextPage && (
                  <div className="flex justify-center pb-2">
                    <button
                      onClick={handleLoadMore}
                      disabled={isFetchingMore}
                      className="text-xs font-bold text-teal-600 hover:text-teal-700 disabled:opacity-50 cursor-pointer py-1 px-3 rounded-full bg-teal-50 dark:bg-teal-900/20 transition-colors"
                    >
                      {isFetchingMore ? "Loading..." : "Load Older Messages"}
                    </button>
                  </div>
                )}
                {messages.map((msg, idx) => (
                  <div
                    key={idx}
                    className={cn(
                      "flex flex-col max-w-[85%]",
                      msg.role === "user"
                        ? "ml-auto items-end"
                        : "mr-auto items-start",
                    )}
                  >
                    <div
                      className={cn(
                        "px-4 py-2.5 rounded-2xl text-sm leading-relaxed whitespace-pre-wrap",
                        msg.role === "user"
                          ? "bg-message-card text-message-card-foreground border border-message-border rounded-tr-none shadow-lg shadow-primary/20"
                          : "bg-message-card text-message-card-foreground border border-message-border rounded-tl-none",
                      )}
                    >
                      {msg.content}
                    </div>

                    {/* Confirmation Buttons */}
                    {msg.isConfirmation && (
                      <div className="flex gap-2 mt-2">
                        <button
                          onClick={() =>
                            handleConfirmDelete(msg.folderToDelete, idx)
                          }
                          className="bg-red-500 text-white text-xs font-bold px-4 py-2 rounded-xl hover:bg-red-600 transition-colors cursor-pointer"
                        >
                          Yes, Delete
                        </button>
                        <button
                          onClick={() => {
                            setMessages((prev) =>
                              prev
                                .map((m, i) =>
                                  i === idx
                                    ? { ...m, isConfirmation: false }
                                    : m,
                                )
                                .concat([
                                  {
                                    role: "bot",
                                    content: "Okay, I won't delete it! 😌",
                                  },
                                ]),
                            );
                          }}
                          className="bg-zinc-200 dark:bg-zinc-700 text-zinc-900 dark:text-zinc-100 text-xs font-bold px-4 py-2 rounded-xl cursor-pointer"
                        >
                          Cancel
                        </button>
                      </div>
                    )}

                    {/* Navigation Action Button */}
                    {msg.role === "bot" && msg.action?.type === "navigate" && (
                      <button
                        onClick={() => handleNavigate(msg.action.url)}
                        className="mt-2 flex items-center gap-1.5 bg-message-card text-message-card-foreground border border-message-border text-xs cursor-pointer font-semibold px-3.5 py-1.5 rounded-full hover:opacity-90 active:scale-95 transition-all shadow-md shadow-primary/20"
                      >
                        <svg
                          className="w-3 h-3"
                          fill="none"
                          stroke="currentColor"
                          viewBox="0 0 24 24"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2.5}
                            d="M13 7l5 5m0 0l-5 5m5-5H6"
                          />
                        </svg>
                        {msg.action.label}
                      </button>
                    )}

                    <span className="text-[10px] text-zinc-400 mt-1 px-1">
                      {msg.role === "user" ? "You" : "Senin Bot"}
                    </span>
                  </div>
                ))}
                {loading && (
                  <div className="flex flex-col items-start mr-auto max-w-[85%]">
                    <div className="bg-message-card p-4 rounded-2xl rounded-tl-none border border-message-border">
                      <div className="flex gap-1.5">
                        <div className="w-2 h-2 bg-teal-600 rounded-full animate-bounce"></div>
                        <div className="w-2 h-2 bg-teal-600 rounded-full animate-bounce [animation-delay:0.2s]"></div>
                        <div className="w-2 h-2 bg-teal-600 rounded-full animate-bounce [animation-delay:0.4s]"></div>
                      </div>
                    </div>
                  </div>
                )}
              </>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input */}
          <form
            onSubmit={handleSend}
            className="p-4 border-t border-border bg-secondary"
          >
            <div className="relative flex items-center gap-2">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                placeholder="Ask me anything or say 'go to settings'..."
                className="flex-1 bg-background text-foreground border border-gray-400 rounded-2xl px-4 py-3 text-sm focus:outline-none focus:border-gray-400 transition-all pr-12 placeholder:text-gray-400"
              />
              <button
                type="submit"
                disabled={!input.trim() || loading || initialLoading}
                className="absolute right-2 w-9 h-9 bg-primary text-white rounded-xl flex items-center justify-center hover:scale-105 active:scale-95 transition-all disabled:opacity-50 disabled:scale-100 shadow-lg shadow-primary/20"
              >
                <svg
                  className="w-5 h-5"
                  fill="none"
                  stroke="currentColor"
                  viewBox="0 0 24 24"
                >
                  <path
                    strokeLinecap="round"
                    strokeLinejoin="round"
                    strokeWidth={2}
                    d="M12 19l9 2-9-18-9 18 9-2zm0 0v-8"
                  />
                </svg>
              </button>
            </div>
            <p className="text-[10px] text-center text-zinc-400 mt-2">
              Powered by Senin AI
            </p>
          </form>
        </div>
      )}

      {/* Toggle Button / Drop zone */}
      <button
        onClick={() => setIsOpen(!isOpen)}
        onDragOver={(e) => {
          e.preventDefault();
          setIsDraggingOver(true);
        }}
        onDragLeave={() => setIsDraggingOver(false)}
        onDrop={handleDrop}
        className={cn(
          "w-16 h-16 rounded-3xl bg-card/50 cursor-pointer text-foreground shadow-2xl flex items-center justify-center text-3xl transition-all duration-300 hover:scale-110 active:scale-80 group relative overflow-hidden",
          isOpen ? "rotate-90" : "hover:shadow-primary/40",
          isDraggingOver &&
            "ring-4 ring-primary ring-offset-4 dark:ring-offset-zinc-950 scale-110 bg-primary/20",
        )}
      >
        <div className="absolute inset-0 bg-white/10 group-hover:scale-150 transition-transform duration-500 rounded-full -z-10"></div>
        {isOpen ? (
          "✕"
        ) : (
          <div className="w-12 h-12 overflow-hidden pointer-events-none">
            <img
              src="/logo.png"
              alt="🤖"
              className="w-full h-full object-cover"
            />
          </div>
        )}

        {/* Folder Context Indicator (Mini) */}
        {/* {folderContext && !isOpen && (
          <div className="absolute -top-1 -left-1 w-6 h-6 bg-teal-500 rounded-full border-2 border-white dark:border-zinc-900 flex items-center justify-center animate-bounce shadow-lg">
            <Folder size={12} className="text-white" />
          </div>
        )} */}
      </button>

      {/* Floating Context Bar when Chat is Open */}
      {isOpen && folderContext && (
        <div className="absolute bottom-24 right-0 w-[350px] sm:w-[400px] px-4 pointer-events-none">
          <div className="bg-teal-500/90 backdrop-blur-md text-white px-3 py-1.5 rounded-t-2xl flex items-center justify-between pointer-events-auto shadow-lg animate-in slide-in-from-bottom-2">
            <div className="flex items-center gap-2 overflow-hidden">
              <Folder size={14} className="shrink-0" />
              <span className="text-[10px] font-bold truncate">
                Context: {folderContext.name}
              </span>
            </div>
            <button
              onClick={() => setFolderContext(null)}
              className="hover:bg-white/20 rounded-full p-0.5"
            >
              <LucideX size={12} />
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
