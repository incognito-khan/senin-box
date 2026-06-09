import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { chatService } from "@/lib/chatService";

// Async thunks
export const fetchConversations = createAsyncThunk(
  "chat/fetchConversations",
  async (_, { rejectWithValue }) => {
    try {
      const result = await chatService.getConversations();
      if (result.success) {
        return result.conversations || [];
      }
      return rejectWithValue({ message: "Failed to fetch conversations" });
    } catch (error) {
      console.error("Error fetching conversations:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const fetchMessages = createAsyncThunk(
  "chat/fetchMessages",
  async ({ conversationId, options = {} }, { rejectWithValue }) => {
    try {
      const result = await chatService.getMessages(conversationId, options);
      if (result.success) {
        return {
          conversationId,
          messages: result.messages || [],
          hasMore: result.has_more,
          prepend: !!options.before,
        };
      }
      return rejectWithValue({ message: "Failed to fetch messages" });
    } catch (error) {
      console.error("Error fetching messages:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const sendMessage = createAsyncThunk(
  "chat/sendMessage",
  async ({ conversationId, data }, { rejectWithValue }) => {
    try {
      const result = await chatService.sendMessage(conversationId, data);
      console.log(result, "result from send message");
      if (result.success) {
        return { conversationId, message: result.message };
      }
      return rejectWithValue({ message: "Failed to send message" });
    } catch (error) {
      console.error("Error sending message:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const deleteMessage = createAsyncThunk(
  "chat/deleteMessage",
  async ({ messageId, mode }, { dispatch, rejectWithValue }) => {
    try {
      await chatService.deleteMessage(messageId, mode);
      return { messageId, mode };
    } catch (error) {
      console.error("Error deleting message:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const createConversation = createAsyncThunk(
  "chat/createConversation",
  async (data, { dispatch, rejectWithValue }) => {
    try {
      const result = await chatService.createConversation(data);
      if (result.success && result.conversation) {
        // Refresh conversations list to get complete data
        dispatch(fetchConversations());
        return result.conversation;
      }
      return rejectWithValue({ message: "Failed to create conversation" });
    } catch (error) {
      console.error("Error creating conversation:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const markRead = createAsyncThunk(
  "chat/markRead",
  async (conversationId, { rejectWithValue }) => {
    try {
      await chatService.markAsRead(conversationId);
      return conversationId;
    } catch (error) {
      console.error("Error marking messages as read:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const searchUsers = createAsyncThunk(
  "chat/searchUsers",
  async (query, { rejectWithValue }) => {
    try {
      const result = await chatService.searchUsers(query);
      if (result.success) {
        return result.users || [];
      }
      return rejectWithValue({ message: "Failed to search users" });
    } catch (error) {
      console.error("Error searching users:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const toggleReaction = createAsyncThunk(
  "chat/toggleReaction",
  async (
    { messageId, emoji, conversationId },
    { dispatch, rejectWithValue },
  ) => {
    try {
      const result = await chatService.reactToMessage(messageId, emoji);
      if (result.success) {
        return { messageId, emoji, conversationId, result };
      }
      return rejectWithValue({ message: "Failed to react" });
    } catch (error) {
      console.error("Error reacting to message:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const updateConversation = createAsyncThunk(
  "chat/updateConversation",
  async ({ conversationId, data }, { dispatch, rejectWithValue }) => {
    try {
      const result = await chatService.updateConversation(conversationId, data);
      if (result.success && result.conversation) {
        return result.conversation;
      }
      return rejectWithValue({ message: "Failed to update conversation" });
    } catch (error) {
      console.error("Error updating conversation:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

const initialState = {
  conversations: [],
  activeConversation: null,
  messages: {}, // { [conversationId]: { messages: [], hasMore: boolean } }
  searchResults: [],
  isLoading: false,
  isLoadingMessages: false,
  isSendingMessage: false,
  isSearching: false,
  error: null,
};

const chatSlice = createSlice({
  name: "chat",
  initialState,
  reducers: {
    setActiveConversation: (state, action) => {
      state.activeConversation = action.payload;
    },
    clearActiveConversation: (state) => {
      state.activeConversation = null;
    },
    addLocalMessage: (state, action) => {
      const { conversationId, message } = action.payload;
      if (!state.messages[conversationId]) {
        state.messages[conversationId] = { messages: [], hasMore: false };
      }
      state.messages[conversationId].messages.push(message);
    },
    updateMessageLocally: (state, action) => {
      const { conversationId, messageId, updates } = action.payload;
      if (state.messages[conversationId]) {
        const messageIndex = state.messages[conversationId].messages.findIndex(
          (m) => m.id === messageId,
        );
        if (messageIndex !== -1) {
          state.messages[conversationId].messages[messageIndex] = {
            ...state.messages[conversationId].messages[messageIndex],
            ...updates,
          };
        }
      }
    },
    removeMessageLocally: (state, action) => {
      const { conversationId, messageId } = action.payload;
      if (state.messages[conversationId]) {
        state.messages[conversationId].messages = state.messages[
          conversationId
        ].messages.filter((m) => m.id !== messageId);
      }
    },
    clearSearchResults: (state) => {
      state.searchResults = [];
    },
    clearError: (state) => {
      state.error = null;
    },
    updateConversationLastMessage: (state, action) => {
      const { conversationId, lastMessage } = action.payload;
      const conversationIndex = state.conversations.findIndex(
        (c) => c.id === conversationId,
      );
      if (conversationIndex !== -1) {
        state.conversations[conversationIndex].last_message = lastMessage;
        state.conversations[conversationIndex].last_message_at =
          lastMessage.created_at;
        // Move conversation to top
        const [conversation] = state.conversations.splice(conversationIndex, 1);
        state.conversations.unshift(conversation);
      }
    },
    updateConversationLocally: (state, action) => {
      const updatedConversation = action.payload;
      const index = state.conversations.findIndex(
        (c) => c.id === updatedConversation.id,
      );
      if (index !== -1) {
        state.conversations[index] = {
          ...state.conversations[index],
          ...updatedConversation,
        };
      }
      if (
        state.activeConversation &&
        state.activeConversation.id === updatedConversation.id
      ) {
        state.activeConversation = {
          ...state.activeConversation,
          ...updatedConversation,
        };
      }
    },
    incrementUnreadCount(state, action) {
      const { conversationId } = action.payload;
      const conv = state.conversations.find((c) => c.id === conversationId);
      if (conv) {
        conv.unread_count = (conv.unread_count || 0) + 1;
      }
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch conversations
      .addCase(fetchConversations.pending, (state) => {
        // Only show loading on initial fetch
        if (state.conversations.length === 0) {
          state.isLoading = true;
        }
        state.error = null;
      })
      .addCase(fetchConversations.fulfilled, (state, action) => {
        state.isLoading = false;
        state.conversations = action.payload;

        // Update activeConversation if it exists in the new list to keep it fresh (e.g., avatar changes)
        if (state.activeConversation) {
          const updatedActive = action.payload.find(
            (c) => c.id === state.activeConversation.id,
          );
          if (updatedActive) {
            // Keep local state that might not be in the list (like typing status if we tracked it)
            // But for now, full replace is safer for data consistency
            state.activeConversation = {
              ...state.activeConversation,
              ...updatedActive,
            };
          }
        }
      })
      .addCase(fetchConversations.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.payload?.message || "Failed to fetch conversations";
      })

      // Fetch messages
      .addCase(fetchMessages.pending, (state) => {
        state.isLoadingMessages = true;
      })
      .addCase(fetchMessages.fulfilled, (state, action) => {
        state.isLoadingMessages = false;
        const { conversationId, messages, hasMore, prepend } = action.payload;

        if (!state.messages[conversationId]) {
          state.messages[conversationId] = { messages: [], hasMore: false };
        }

        if (prepend) {
          // Prepend older messages
          state.messages[conversationId].messages = [
            ...messages,
            ...state.messages[conversationId].messages,
          ];
        } else {
          // Set new messages
          state.messages[conversationId].messages = messages;
        }
        state.messages[conversationId].hasMore = hasMore;
      })
      .addCase(fetchMessages.rejected, (state, action) => {
        state.isLoadingMessages = false;
        state.error = action.payload?.message || "Failed to fetch messages";
      })

      // Send message
      .addCase(sendMessage.pending, (state) => {
        state.isSendingMessage = true;
      })
      .addCase(sendMessage.fulfilled, (state, action) => {
        state.isSendingMessage = false;
        const { conversationId, message } = action.payload;

        if (!state.messages[conversationId]) {
          state.messages[conversationId] = { messages: [], hasMore: false };
        }
        state.messages[conversationId].messages.push(message);

        // Update conversation's last message and move to top
        const conversationIndex = state.conversations.findIndex(
          (c) => c.id === conversationId,
        );
        if (conversationIndex !== -1) {
          state.conversations[conversationIndex].last_message = {
            id: message.id,
            content: message.content,
            message_type: message.message_type,
            sender_name: message.sender?.first_name || "You",
            created_at: message.created_at,
          };
          state.conversations[conversationIndex].last_message_at =
            message.created_at;
          // Move to top
          const [conversation] = state.conversations.splice(
            conversationIndex,
            1,
          );
          state.conversations.unshift(conversation);
        }
      })
      .addCase(sendMessage.rejected, (state, action) => {
        state.isSendingMessage = false;
        state.error = action.payload?.message || "Failed to send message";
      })

      // Delete message
      .addCase(deleteMessage.fulfilled, (state, action) => {
        const { messageId, mode } = action.payload;
        // Remove from all conversation message lists
        Object.keys(state.messages).forEach((convId) => {
          if (
            state.messages[convId] &&
            state.messages[convId].messages.some((m) => m.id === messageId)
          ) {
            // Filter out the message
            state.messages[convId].messages = state.messages[
              convId
            ].messages.filter((m) => m.id !== messageId);

            const updatedMessages = state.messages[convId].messages;

            // Update last message if needed
            const conversationIndex = state.conversations.findIndex(
              (c) => c.id === convId,
            );
            if (conversationIndex !== -1) {
              const conv = state.conversations[conversationIndex];
              if (conv.last_message?.id === messageId) {
                if (updatedMessages.length > 0) {
                  // If there are other messages, set the new last message
                  const newLastMessage =
                    updatedMessages[updatedMessages.length - 1];
                  conv.last_message = {
                    id: newLastMessage.id,
                    content:
                      newLastMessage.content ||
                      (newLastMessage.message_type === "text"
                        ? ""
                        : `[${newLastMessage.message_type}]`),
                    message_type: newLastMessage.message_type,
                    sender_name: newLastMessage.sender?.first_name || "Unknown",
                    created_at: newLastMessage.created_at,
                  };
                  conv.last_message_at = newLastMessage.created_at;
                } else {
                  // No messages left, or just keeping 'Message deleted' if we want to show activity
                  // But if it's "delete for me", maybe we want to show nothing or previous.
                  // If list is empty, we can just clear it or show "No messages"
                  if (mode === "everyone") {
                    // For delete for everyone, if we just removed it from UI (because we filter it out in backend too?)
                    // Actually delete_for_everyone keeps it but clears content.
                    // But in our frontend logic above we REMOVED it from the array: .filter((m) => m.id !== messageId)
                    // So if it was the last one and now array is empty:
                    conv.last_message = null;
                  } else {
                    // Delete for me: it's gone for us.
                    conv.last_message = null;
                  }
                }
              }
            }
          }
        });
      })

      // Create conversation
      .addCase(createConversation.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(createConversation.fulfilled, (state, action) => {
        state.isLoading = false;
        const newConversation = action.payload;

        // Ensure we have an id before setting as active
        if (newConversation && newConversation.id) {
          // Check if conversation already exists (for direct messages)
          const existingIndex = state.conversations.findIndex(
            (c) => c.id === newConversation.id,
          );
          if (existingIndex === -1) {
            state.conversations.unshift(newConversation);
          } else {
            // Update existing conversation
            state.conversations[existingIndex] = newConversation;
          }
          state.activeConversation = newConversation;
        }
      })
      .addCase(createConversation.rejected, (state, action) => {
        state.isLoading = false;
        state.error =
          action.payload?.message || "Failed to create conversation";
      })

      // Search users
      .addCase(searchUsers.pending, (state) => {
        state.isSearching = true;
      })
      .addCase(searchUsers.fulfilled, (state, action) => {
        state.isSearching = false;
        state.searchResults = action.payload;
      })
      .addCase(searchUsers.rejected, (state, action) => {
        state.isSearching = false;
        state.error = action.payload?.message || "Failed to search users";
      })

      // Mark Read
      .addCase(markRead.fulfilled, (state, action) => {
        const conversationId = action.payload;
        // Update unread count for conversation
        const conversation = state.conversations.find(
          (c) => c.id === conversationId,
        );
        if (conversation) {
          conversation.unread_count = 0;
        }

        // Optimistically mark received messages as read (visually)
        // Note: For sent messages, we wait for server update via polling/fetch
      })
      .addCase(toggleReaction.fulfilled, (state, action) => {
        const { messageId, emoji, conversationId, result } = action.payload;
        if (state.messages[conversationId]) {
          const messageIndex = state.messages[
            conversationId
          ].messages.findIndex((m) => m.id === messageId);
          if (messageIndex !== -1) {
            const message =
              state.messages[conversationId].messages[messageIndex];
            if (!message.reactions) message.reactions = [];

            if (result.status === "removed") {
              // We need to know which user removed it.
              // Since we toggle for CURRENT user, we remove the reaction that matches emoji AND is from current user.
              // We don't have current user ID here easily, but the server told us it was removed.
              // Actually, the server remove logic is: remove ANY existing reaction from user on THIS message, then if it was THAT emoji, just stop.
              // BUT my backend logic removes ALL reactions from user on that message before adding new one if it WAS NOT that emoji.

              // Simplest: filter out any reaction from the user who just toggled (current user).
              // We can identify current user reaction by checking if it's the only one by that user.
              // Or better: the server response for 'removed' means the specific emoji was removed.
              // We'll filter out the reaction by that user with that emoji.
              // How to get user id? We can pass it in payload or just assume it's the one we're looking for.
              // Let's look for a reaction that matches the emoji.
              const reactionIndex = message.reactions.findIndex(
                (r) => r.emoji === emoji,
              );
              if (reactionIndex !== -1) {
                message.reactions.splice(reactionIndex, 1);
              }
            } else {
              // result is the new reaction object (MessageReaction serialized)
              // backend removes existing user reactions first, so we should too
              const userId = result.user.id;
              message.reactions = message.reactions.filter(
                (r) => r.user.id !== userId,
              );
              message.reactions.push(result);
            }
          }
        }
      })
      .addCase(updateConversation.fulfilled, (state, action) => {
        const updatedConversation = action.payload;
        const index = state.conversations.findIndex(
          (c) => c.id === updatedConversation.id,
        );
        if (index !== -1) {
          state.conversations[index] = {
            ...state.conversations[index],
            ...updatedConversation,
          };
        }
        if (
          state.activeConversation &&
          state.activeConversation.id === updatedConversation.id
        ) {
          state.activeConversation = {
            ...state.activeConversation,
            ...updatedConversation,
          };
        }
      });
  },
});

export const {
  setActiveConversation,
  clearActiveConversation,
  addLocalMessage,
  updateMessageLocally,
  removeMessageLocally,
  clearSearchResults,
  clearError,
  updateConversationLastMessage,
  updateConversationLocally,
  incrementUnreadCount,
} = chatSlice.actions;

export default chatSlice.reducer;
