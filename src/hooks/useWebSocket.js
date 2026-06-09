import { useEffect, useRef, useCallback } from "react";
import { useDispatch } from "react-redux";
import {
  addLocalMessage,
  updateConversationLastMessage,
  incrementUnreadCount,
} from "@/store/slices/chatSlice";
import { e2eCrypto } from "@/lib/e2eCrypto";

const WS_BASE =
  process.env.NEXT_PUBLIC_WS_URL || "ws://localhost:8000/ws/chat/";

export function useWebSocket(isAuthenticated) {
  const dispatch = useDispatch();
  const ws = useRef(null);
  const reconnectTimer = useRef(null);

  const connect = useCallback(() => {
    const token = localStorage.getItem("authToken");
    if (!token) return;

    const socket = new WebSocket(`${WS_BASE}?token=${token}`);
    ws.current = socket;

    socket.onopen = () => {
      // console.log("WebSocket connected");
      if (reconnectTimer.current) {
        clearTimeout(reconnectTimer.current);
        reconnectTimer.current = null;
      }
    };

    socket.onmessage = async (e) => {
      const data = JSON.parse(e.data);

      if (data.type === "new_message") {
        let message = data.message;
        if (message?.is_encrypted && message?.encrypted_content) {
          try {
            const plain = await e2eCrypto.decryptText(
              `chat:${data.conversation_id}`,
              message.encrypted_content,
            );
            message = {
              ...message,
              content: plain || "",
            };
          } catch (error) {
            message = {
              ...message,
              content: "[Unable to decrypt message on this device]",
            };
          }
        }

        dispatch(
          addLocalMessage({
            conversationId: data.conversation_id,
            message,
          }),
        );
        dispatch(
          updateConversationLastMessage({
            conversationId: data.conversation_id,
            lastMessage: message,
          }),
        );
        dispatch(
          incrementUnreadCount({
            conversationId: data.conversation_id,
          }),
        );
      }
    };

    socket.onclose = () => {
      // console.log("WebSocket closed, reconnecting in 3s...");
      reconnectTimer.current = setTimeout(() => connect(), 3000);
    };

    socket.onerror = (err) => {
      // console.error("WebSocket error:", err);
      socket.close();
    };
  }, [dispatch]);

  useEffect(() => {
    // Temporarily disabled to clear console for encryption debugging
    // if (!isAuthenticated) return;
    // connect();

    return () => {
      ws.current?.close();
      if (reconnectTimer.current) clearTimeout(reconnectTimer.current);
    };
  }, [isAuthenticated, connect]);

  const sendTyping = (conversationId, isTyping) => {
    if (ws.current?.readyState === WebSocket.OPEN) {
      ws.current.send(
        JSON.stringify({
          type: "typing",
          conversation_id: conversationId,
          is_typing: isTyping,
        }),
      );
    }
  };

  return { sendTyping };
}
