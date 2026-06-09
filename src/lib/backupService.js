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
  return config;
});

export const backupService = {
  /**
   * List all backups for the user, optionally filtered by type
   * @param {string|null} type - 'personal', 'organization', 'family', or null for all
   */
  listBackups: async (type = null) => {
    try {
      const params = type ? { type } : {};
      const response = await api.get("/backup/", { params });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch backups",
        }
      );
    }
  },

  /**
   * List only organization backups
   */
  listOrgBackups: async () => {
    try {
      const response = await api.get("/backup/", {
        params: { type: "organization" },
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch organization backups",
        }
      );
    }
  },

  /**
   * List only family backups
   */
  listFamilyBackups: async () => {
    try {
      const response = await api.get("/backup/", {
        params: { type: "family" },
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch family backups",
        }
      );
    }
  },

  /**
   * Get contents of a backed up folder
   */
  getFolderDetail: async (folderId) => {
    try {
      const response = await api.get(`/backup/folder/${folderId}/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch folder details",
        }
      );
    }
  },

  /**
   * Backup all personal files and folders
   */
  backupAllPersonal: async (folderName) => {
    try {
      const response = await api.post("/backup/all-personal/", {
        folder_name: folderName,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to backup all personal items",
        }
      );
    }
  },

  /**
   * Backup files and folders
   */
  backupItems: async (fileIds, folderIds, type = "personal") => {
    try {
      const response = await api.post("/backup/items/", {
        file_ids: fileIds,
        folder_ids: folderIds,
        type: type,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to backup items",
        }
      );
    }
  },

  /**
   * Restore items from backup
   */
  restoreItems: async (fileIds, folderIds) => {
    try {
      const response = await api.post("/backup/restore/", {
        file_ids: fileIds,
        folder_ids: folderIds,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to restore items",
        }
      );
    }
  },

  /**
   * Sync a backup folder with its original counterpart
   */
  syncBackup: async (backupFolderId) => {
    try {
      const response = await api.post("/backup/sync/", {
        backup_folder_id: backupFolderId,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to sync backup",
        }
      );
    }
  },

  /**
   * Remove items from backup
   * Supports both backup IDs and original IDs
   */
  removeFromBackup: async (fileIds, folderIds, originalOptions = {}) => {
    try {
      const { originalFileIds, originalFolderIds, type } = originalOptions;
      const response = await api.delete("/backup/remove/", {
        data: {
          file_ids: fileIds,
          folder_ids: folderIds,
          original_file_ids: originalFileIds,
          original_folder_ids: originalFolderIds,
          original_type: type,
        },
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to remove items from backup",
        }
      );
    }
  },

  /**
   * Remove all backups for the user
   */
  removeAllBackups: async () => {
    try {
      const response = await api.delete("/backup/remove-all/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to remove all backups",
        }
      );
    }
  },
};
