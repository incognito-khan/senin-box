import axios from "axios";

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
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

export const superAdminService = {
  /**
   * Fetch system-wide statistics
   */
  getStats: async () => {
    try {
      const response = await api.get("/super-admin/stats/");
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: "Failed to fetch system stats" };
    }
  },

  /**
   * Fetch system-wide revenue statistics breakdown by plan
   */
  getRevenueStats: async () => {
    try {
      const response = await api.get("/super-admin/revenue/");
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: "Failed to fetch revenue stats" };
    }
  },

  /**
   * Fetch platform users
   * @param {string} search - Optional search query
   * @param {number} page - Optional page number
   */
  getUsers: async (search = "", page = 1, plan = "") => {
    try {
      const response = await api.get("/super-admin/users/", {
        params: { search, page, subscription_plan: plan }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: "Failed to fetch users" };
    }
  },

  /**
   * Perform administrative action on a user
   * @param {number} userId - ID of the user
   * @param {string} action - Action to perform (suspend, activate, change_subscription)
   * @param {object} data - Optional additional data for the action
   */
  userAction: async (userId, action, data = {}) => {
    try {
      const response = await api.post(`/super-admin/users/${userId}/action/`, { 
        action,
        ...data 
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: `Failed to ${action} user` };
    }
  },

  /**
   * Fetch detailed information for a specific user
   * @param {number} userId - ID of the user
   */
  getUserDetail: async (userId) => {
    try {
      const response = await api.get(`/super-admin/users/${userId}/`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: "Failed to fetch user details" };
    }
  },

  /**
   * Export all users to CSV
   */
  exportUsers: async () => {
    try {
      const response = await api.get("/super-admin/users/export/", {
        responseType: 'blob'
      });
      
      // Create a link and trigger download
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;
      link.setAttribute('download', 'users_export.csv');
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);
    } catch (error) {
      throw error.response?.data || { message: "Failed to export users" };
    }
  },

  /**
   * Fetch platform audit logs
   * @param {string} search - Optional search query
   * @param {number} page - Optional page number
   * @param {string} actionType - Optional action type filter
   */
  getAuditLogs: async (search = "", page = 1, actionType = "") => {
    try {
      const response = await api.get("/super-admin/audit-logs/", {
        params: { search, page, action_type: actionType }
      });
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: "Failed to fetch audit logs" };
    }
  },

  /**
   * Provision a new user account
   * @param {object} userData - User data (email, first_name, last_name, user_type, subscription_plan, password)
   */
  provisionUser: async (userData) => {
    try {
      const response = await api.post("/super-admin/users/provision/", userData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: "Failed to provision user" };
    }
  },

  /**
   * Fetch system-wide settings (storage limits)
   */
  getSystemSettings: async () => {
    try {
      const response = await api.get("/super-admin/settings/");
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: "Failed to fetch system settings" };
    }
  },

  /**
   * Update system-wide settings
   * @param {object} settingsData - Settings to update
   */
  updateSystemSettings: async (settingsData) => {
    try {
      const response = await api.post("/super-admin/settings/", settingsData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { message: "Failed to update system settings" };
    }
  }
};
