"use client";

import React, { useState, useEffect, useCallback } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { ChatSidebar, ChatWindow } from "@/components/chat";
import {
  fetchConversations,
  fetchMessages,
  clearActiveConversation,
} from "@/store/slices/chatSlice";
import { cn } from "@/lib/utils";

export default function ChatPage() {
  const dispatch = useAppDispatch();
  const { activeConversation } = useAppSelector((state) => state.chat);
  const [showSidebar, setShowSidebar] = useState(true);

  // Track the ID of the conversation we actually clicked to open
  const [lastOpenedId, setLastOpenedId] = useState(null);

  // On mobile, when a NEW conversation is selected, hide sidebar
  useEffect(() => {
    if (activeConversation?.id && activeConversation.id !== lastOpenedId) {
      setShowSidebar(false);
      setLastOpenedId(activeConversation.id);
    }
  }, [activeConversation?.id, lastOpenedId]);

  // Poll for new messages every 5 seconds
  useEffect(() => {
    const interval = setInterval(() => {
      dispatch(fetchConversations());
      if (activeConversation?.id) {
        dispatch(fetchMessages({ conversationId: activeConversation.id }));
      }
    }, 5000);

    return () => clearInterval(interval);
  }, [dispatch, activeConversation?.id]);

  // Clear active conversation only when leaving the chat page entirely
  useEffect(() => {
    return () => {
      dispatch(clearActiveConversation());
    };
  }, [dispatch]);

  const handleBack = () => {
    setShowSidebar(true);
    setLastOpenedId(null);
    dispatch(clearActiveConversation());
  };

  const handleRefreshConversations = useCallback(() => {
    dispatch(fetchConversations());
  }, [dispatch]);

  return (
    <div className="flex h-[calc(100vh-64px)] md:h-[calc(100dvh-64px)] bg-background overflow-hidden w-full relative">
      {/* Chat Sidebar */}
      <ChatSidebar
        className={cn(
          "w-full md:w-80 lg:w-96 shrink-0 transition-all duration-300 ease-in-out",
          // On mobile, hide sidebar when viewing chat
          activeConversation && !showSidebar
            ? "hidden md:flex translate-x-[-100%] md:translate-x-0"
            : "flex translate-x-0",
        )}
      />

      {/* Chat Window */}
      <ChatWindow
        className={cn(
          "flex-1 transition-all duration-300 ease-in-out",
          // On mobile, hide chat window when viewing sidebar
          !activeConversation || showSidebar
            ? "hidden md:flex translate-x-[100%] md:translate-x-0"
            : "flex translate-x-0",
        )}
        onBack={handleBack}
        onRefreshConversations={handleRefreshConversations}
      />
    </div>
  );
}
