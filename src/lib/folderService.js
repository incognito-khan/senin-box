import axios from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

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
  console.log("Sending request to:", config.url, "with token:", !!token);
  return config;
});

export const folderService = {
  /**
   * Share a file with users or create shareable link
   */
  shareFolder: async (
    folderId,
    shareType = "private",
    userIds = [],
    comment = "",
  ) => {
    try {
      console.log(folderId, shareType, userIds, "folderId, shareType, userIds");
      const response = await api.post(`/folders/${folderId}/share/`, {
        share_type: shareType,
        user_ids: userIds,
        comment: comment,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to share folder",
        }
      );
    }
  },

  /**
   * Get sharing info for a folder
   */
  getFolderShareInfo: async (folderId) => {
    try {
      const response = await api.get(`/folders/${folderId}/share/info/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get share info",
        }
      );
    }
  },

  /**
   * Update sharing settings for a folder
   */
  updateFolderShare: async (folderId, shareType) => {
    try {
      const response = await api.put(`/folders/${folderId}/share/update/`, {
        share_type: shareType,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update share",
        }
      );
    }
  },

  /**
   * Remove all sharing for a file
   */
  removeFolderShare: async (folderId) => {
    try {
      const response = await api.delete(`/folders/${folderId}/share/remove/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to remove share",
        }
      );
    }
  },

  /**
   * Remove a specific user from file sharing
   */
  removeUserFromFolderShare: async (folderId, userId) => {
    try {
      const response = await api.delete(
        `/folders/${folderId}/share/remove-user/${userId}/`,
      );
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to remove user from share",
        }
      );
    }
  },

  /**
   * Get folders shared with the current user
   */
  getFoldersSharedWithMe: async () => {
    try {
      const response = await api.get("/folders/shared-with-me/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get shared folders",
        }
      );
    }
  },

  /**
   * Get folders the current user has shared
   */
  getMySharedFolders: async () => {
    try {
      const response = await api.get("/folders/my-shared/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get my shared folders",
        }
      );
    }
  },

  /**
   * Get shared folder by share key (public endpoint)
   */
  getSharedFolderByKey: async (shareKey) => {
    try {
      const response = await api.get(`/folders/${shareKey}/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get shared folder",
        }
      );
    }
  },

  /**
   * Add a comment to a folder
   */
  addFolderComment: async (folderId, comment) => {
    try {
      const response = await api.patch(`/folders/${folderId}/comment/`, {
        comment: comment,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to add comment to folder",
        }
      );
    }
  },
};
