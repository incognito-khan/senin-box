import axios from "axios";
import { e2eCrypto } from "./e2eCrypto";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: `${API_BASE_URL}/chat`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

export const chatService = {
  // ============ CONVERSATIONS ============

  /**
   * Get all conversations for current user
   */
  getConversations: async () => {
    try {
      const response = await api.get("/conversations/");
      return { success: true, conversations: response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch conversations",
        }
      );
    }
  },

  /**
   * Get a single conversation by ID
   */
  getConversation: async (conversationId) => {
    try {
      const response = await api.get(`/conversations/${conversationId}/`);
      return { success: true, conversation: response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch conversation",
        }
      );
    }
  },

  /**
   * Create a new conversation (direct or group)
   * @param {Object} data - { participant_emails: [], name?: string, conversation_type: 'direct' | 'group' }
   */
  createConversation: async (data) => {
    try {
      const response = await api.post("/conversations/", data);
      return { success: true, conversation: response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to create conversation",
        }
      );
    }
  },

  /**
   * Update conversation (name, avatar for groups)
   */
  updateConversation: async (conversationId, data) => {
    try {
      const isFormData = data instanceof FormData;
      const response = await api.patch(
        `/conversations/${conversationId}/`,
        data,
        {
          headers: isFormData
            ? { "Content-Type": "multipart/form-data" }
            : { "Content-Type": "application/json" },
        },
      );
      return { success: true, conversation: response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update conversation",
        }
      );
    }
  },

  /**
   * Delete/Leave a conversation
   */
  leaveConversation: async (conversationId) => {
    try {
      const response = await api.post(
        `/conversations/${conversationId}/leave/`,
      );
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to leave conversation",
        }
      );
    }
  },

  // ============ MESSAGES ============

  /**
   * Get messages for a conversation
   * @param {string} conversationId
   * @param {Object} options - { before?: messageId, limit?: number }
   */
  getMessages: async (conversationId, options = {}) => {
    try {
      const params = new URLSearchParams();
      if (options.before) params.append("before", options.before);
      if (options.limit) params.append("limit", options.limit);

      const response = await api.get(
        `/conversations/${conversationId}/messages/?${params.toString()}`,
      );

      const decryptedMessages = await Promise.all(
        (response.data.messages || []).map(async (message) => {
          if (!message?.is_encrypted || !message?.encrypted_content) {
            return message;
          }

          try {
            const plain = await e2eCrypto.decryptText(
              `chat:${conversationId}`,
              message.encrypted_content,
            );
            return {
              ...message,
              content: plain || "",
            };
          } catch (error) {
            return {
              ...message,
              content: "[Unable to decrypt message on this device]",
            };
          }
        }),
      );

      return { success: true, ...response.data, messages: decryptedMessages };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch messages",
        }
      );
    }
  },

  /**
   * Send a message to a conversation
   * @param {string} conversationId
   * @param {Object} data - { content, message_type?, reply_to?, attached_file_id?, attached_folder_id? }
   */
  sendMessage: async (conversationId, data) => {
    try {
      let outboundData = data;
      const isFormData = data instanceof FormData;

      if (!isFormData && data?.content) {
        const encrypted = await e2eCrypto.encryptText(
          `chat:${conversationId}`,
          data.content,
        );

        if (encrypted) {
          outboundData = {
            ...data,
            content: "",
            is_encrypted: true,
            encrypted_content: encrypted.payload,
            encryption_algorithm: encrypted.algorithm,
            encryption_key_id: encrypted.keyId,
            encryption_nonce: encrypted.nonce,
          };
        }
      }

      const response = await api.post(
        `/conversations/${conversationId}/send_message/`,
        outboundData,
        {
          headers: isFormData
            ? { "Content-Type": "multipart/form-data" }
            : { "Content-Type": "application/json" },
        },
      );
      let message = response.data;
      if (message?.is_encrypted && message?.encrypted_content) {
        try {
          const plain = await e2eCrypto.decryptText(
            `chat:${conversationId}`,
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
      console.log(response, "response from send message service");
      return { success: true, message };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to send message",
        }
      );
    }
  },

  /**
   * Edit a message
   */
  editMessage: async (messageId, content) => {
    try {
      const encrypted = await e2eCrypto.encryptText(`message:${messageId}`, content);
      const response = await api.patch(`/messages/${messageId}/edit/`, encrypted ? {
        content: "",
        is_encrypted: true,
        encrypted_content: encrypted.payload,
        encryption_algorithm: encrypted.algorithm,
        encryption_key_id: encrypted.keyId,
        encryption_nonce: encrypted.nonce,
      } : {
        content,
      });
      return { success: true, message: response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to edit message",
        }
      );
    }
  },

  /**
   * Delete a message (soft delete)
   */
  deleteMessage: async (messageId, mode) => {
    try {
      const endpoint =
        mode === "everyone"
          ? `/messages/${messageId}/delete_for_everyone/`
          : `/messages/${messageId}/delete_for_me/`;
      const response = await api.delete(endpoint);
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to delete message",
        }
      );
    }
  },

  /**
   * Toggle a reaction on a message
   */
  reactToMessage: async (messageId, emoji) => {
    try {
      const response = await api.post(`/messages/${messageId}/react/`, {
        emoji,
      });
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to react to message",
        }
      );
    }
  },

  // ============ PARTICIPANTS ============

  /**
   * Add a single participant to a group conversation
   * @param {string} conversationId
   * @param {number} userId - User ID to add
   */
  addParticipant: async (conversationId, userId) => {
    try {
      const response = await api.post(
        `/conversations/${conversationId}/add_participants/`,
        { user_ids: [userId] },
      );
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to add participant",
        }
      );
    }
  },

  /**
   * Add participants to a group conversation
   * @param {string} conversationId
   * @param {string[]} emails - Array of email addresses
   */
  addParticipants: async (conversationId, emails) => {
    try {
      const response = await api.post(
        `/conversations/${conversationId}/add_participants/`,
        { emails },
      );
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to add participants",
        }
      );
    }
  },

  /**
   * Remove a participant from a group conversation
   */
  removeParticipant: async (conversationId, userId) => {
    try {
      const response = await api.post(
        `/conversations/${conversationId}/remove_participant/`,
        { user_id: userId },
      );
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to remove participant",
        }
      );
    }
  },

  /**
   * Make a participant an admin
   */
  makeAdmin: async (conversationId, userId) => {
    try {
      const response = await api.post(
        `/conversations/${conversationId}/make_admin/`,
        { user_id: userId },
      );
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to make admin",
        }
      );
    }
  },

  /**
   * Demote an admin to member
   */
  demoteAdmin: async (conversationId, userId) => {
    try {
      const response = await api.post(
        `/conversations/${conversationId}/demote_admin/`,
        { user_id: userId },
      );
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to demote admin",
        }
      );
    }
  },

  // ============ SETTINGS ============

  /**
   * Mark conversation as read
   */
  markAsRead: async (conversationId) => {
    try {
      const response = await api.post(
        `/conversations/${conversationId}/mark_read/`,
      );
      return { success: true, ...response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to mark as read",
        }
      );
    }
  },

  /**
   * Update conversation settings (mute, pin)
   */
  updateSettings: async (conversationId, settings) => {
    try {
      const response = await api.patch(
        `/conversations/${conversationId}/update_settings/`,
        settings,
      );
      return { success: true, participant: response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update settings",
        }
      );
    }
  },

  // ============ USER SEARCH ============

  /**
   * Search users by email or name
   */
  searchUsers: async (query) => {
    try {
      const response = await api.get(
        `/users/search/?q=${encodeURIComponent(query)}`,
      );
      return { success: true, users: response.data.users };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to search users",
        }
      );
    }
  },

  /**
   * Find user by exact email
   */
  findUserByEmail: async (email) => {
    try {
      const response = await api.get(
        `/users/by_email/?email=${encodeURIComponent(email)}`,
      );
      return { success: true, user: response.data };
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: error.response?.data?.error || "User not found",
        }
      );
    }
  },
};

export default chatService;
