"use client";

import { useEffect, useRef } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { useWebSocket } from "@/hooks/useWebSocket";

export default function ChatNotificationListener() {
  const dispatch = useAppDispatch();
  const { conversations, activeConversation } = useAppSelector(
    (state) => state.chat,
  );
  const { isAuthenticated } = useAppSelector((state) => state.auth);
  const prevConversationsRef = useRef([]);

  // ✅ WebSocket replaces the polling interval
  useWebSocket(isAuthenticated);

  useEffect(() => {
    if (!isAuthenticated) return;

    if (typeof window !== "undefined" && "Notification" in window) {
      if (Notification.permission === "default") {
        Notification.requestPermission();
      }
    }
  }, [isAuthenticated]);

  useEffect(() => {
    if (conversations.length > 0 && prevConversationsRef.current.length > 0) {
      conversations.forEach((conv) => {
        const prevConv = prevConversationsRef.current.find(
          (pc) => pc.id === conv.id,
        );
        if (
          prevConv &&
          conv.unread_count > prevConv.unread_count &&
          conv.id !== activeConversation?.id
        ) {
          triggerBrowserNotification(conv);
        }
      });
    }
    prevConversationsRef.current = conversations;
  }, [conversations, activeConversation?.id]);

  const triggerBrowserNotification = (conversation) => {
    if (typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission !== "granted") return;

    const lastMsg = conversation.last_message;
    let body = "You have a new message";
    if (lastMsg) {
      if (lastMsg.message_type === "text") body = lastMsg.content;
      else if (lastMsg.message_type === "image") body = "📷 Sent an image";
      else if (lastMsg.message_type === "voice") body = "🎤 Sent a voice note";
      else if (lastMsg.message_type === "gif") body = "🎬 Sent a GIF";
    }

    const notification = new Notification(
      conversation.display_name || "New Message",
      {
        body,
        icon: "/favicon.ico",
        tag: `chat-${conversation.id}`,
        renotify: true,
      },
    );

    notification.onclick = (e) => {
      e.preventDefault();
      window.focus();
    };
  };

  return null;
}
