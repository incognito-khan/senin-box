import axios from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

export const contactService = {
  /**
   * Get all contacts for the current user
   */
  getContacts: async (search = "", statusFilter = "all", providerFilter = "all", page = 1, pageSize = 20) => {
    try {
      const params = { page, page_size: pageSize };
      if (search) params.search = search;
      if (statusFilter && statusFilter !== "all") params.status = statusFilter;
      if (providerFilter && providerFilter !== "all") params.provider = providerFilter;
      const response = await api.get("/contacts/", { params });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch contacts",
        }
      );
    }
  },

  /**
   * Get a single contact by ID
   */
  getContact: async (contactId) => {
    try {
      const response = await api.get(`/contacts/${contactId}/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch contact",
        }
      );
    }
  },

  /**
   * Create a new contact
   */
  createContact: async (contactData) => {
    try {
      const response = await api.post("/contacts/", contactData);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to create contact",
        }
      );
    }
  },

  /**
   * Update an existing contact
   */
  updateContact: async (contactId, contactData) => {
    try {
      const response = await api.patch(`/contacts/${contactId}/`, contactData);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update contact",
        }
      );
    }
  },

  /**
   * Delete a contact
   */
  deleteContact: async (contactId) => {
    try {
      const response = await api.delete(`/contacts/${contactId}/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to delete contact",
        }
      );
    }
  },

  /**
   * Get contact statistics
   */
  getStats: async () => {
    try {
      const response = await api.get("/contacts/stats/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch contact stats",
        }
      );
    }
  },

  /**
   * Get Google OAuth authorization URL
   */
  getGoogleAuthUrl: async () => {
    try {
      const response = await api.get("/contacts/google/auth-url/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get Google auth URL",
        }
      );
    }
  },

  /**
   * Exchange OAuth code for Google tokens and import contacts
   */
  connectGoogle: async (code) => {
    try {
      const response = await api.post("/contacts/google/callback/", { code });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to connect Google account",
        }
      );
    }
  },

  /**
   * Trigger manual sync from Google
   */
  syncGoogle: async () => {
    try {
      const response = await api.post("/contacts/google/sync/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to sync Google contacts",
        }
      );
    }
  },

  /**
   * Disconnect Google account integration
   */
  disconnectGoogle: async () => {
    try {
      const response = await api.post("/contacts/google/disconnect/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to disconnect Google account",
        }
      );
    }
  },

  /**
   * Get Outlook OAuth authorization URL
   */
  getOutlookAuthUrl: async () => {
    try {
      const response = await api.get("/contacts/outlook/auth-url/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get Outlook auth URL",
        }
      );
    }
  },

  /**
   * Exchange OAuth code for Outlook tokens and import contacts
   */
  connectOutlook: async (code) => {
    try {
      const response = await api.post("/contacts/outlook/callback/", { code });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to connect Outlook account",
        }
      );
    }
  },

  /**
   * Trigger manual sync from Outlook
   */
  syncOutlook: async () => {
    try {
      const response = await api.post("/contacts/outlook/sync/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to sync Outlook contacts",
        }
      );
    }
  },

  /**
   * Disconnect Outlook account integration
   */
  disconnectOutlook: async () => {
    try {
      const response = await api.post("/contacts/outlook/disconnect/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to disconnect Outlook account",
        }
      );
    }
  },
};

