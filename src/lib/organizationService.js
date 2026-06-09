import axios from "axios";
import { uploadMultipart } from "./uploadMultipart";
import { e2eCrypto } from "./e2eCrypto";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Promise cache for deduplication
const promiseCache = new Map();
// Persistent data cache
const dataCache = new Map();
// Track active organization to prevent cross-org data leakage
let activeOrgId = typeof window !== "undefined" ? localStorage.getItem("org_active_id") : null;

/**
 * Executes a function with deduplication based on a key.
 * If a request with the same key is already in flight, returns the existing promise.
 */
const withDedupe = async (key, fn) => {
  if (promiseCache.has(key)) {
    return promiseCache.get(key);
  }

  const promise = fn().finally(() => {
    // Clear the cache after a short delay to allow immediate subsequent calls
    // but prevent long-term stale data.
    setTimeout(() => promiseCache.delete(key), 1000);
  });

  promiseCache.set(key, promise);
  return promise;
};

/**
 * Executes a function with persistent caching.
 */
const withCache = async (key, fn, force = false) => {
  if (!force) {
    // Check memory cache first
    if (dataCache.has(key)) {
      return dataCache.get(key);
    }
    
    // Check localStorage for persistent data
    if (typeof window !== "undefined") {
      const cached = localStorage.getItem(`org_cache_${key}`);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          dataCache.set(key, parsed);
          return parsed;
        } catch (e) {
          localStorage.removeItem(`org_cache_${key}`);
        }
      }
    }
  }

  const result = await fn();
  dataCache.set(key, result);
  
  // Persist to localStorage
  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(`org_cache_${key}`, JSON.stringify(result));
    } catch (e) {
      console.warn("Failed to persist organization cache:", e);
    }
  }
  
  return result;
};

/**
 * Invalidates specific cache keys or the entire cache.
 */
const invalidateCache = (key = null) => {
  if (key) {
    dataCache.delete(key);
    promiseCache.delete(key);
    if (typeof window !== "undefined") {
      localStorage.removeItem(`org_cache_${key}`);
    }
  } else {
    dataCache.clear();
    promiseCache.clear();
    if (typeof window !== "undefined") {
      // Clear all items with org_cache_ prefix
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("org_cache_")) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    }
  }
};

// Add token to requests if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

export const organizationService = {
  /**
   * Setup account type after email verification
   */
  setupAccountType: async (data) => {
    try {
      const response = await api.post("/auth/setup-account-type/", data);
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Setup failed" };
    }
  },

  /**
   * Mark welcome popup as seen
   */
  markWelcomeSeen: async () => {
    try {
      const response = await api.post("/auth/mark-welcome-seen/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || { success: false, message: "Failed to update" }
      );
    }
  },

  /**
   * Get user's organization
   */
  getOrganization: async (force = false) => {
    return withDedupe("getOrganization", async () => {
      return withCache("getOrganization", async () => {
        try {
          const response = await api.get("/organization/");
          const org = response.data.organization || response.data;
          const newOrgId = org?.id;
          
          // If organization changed, clear all organization-specific caches
          if (newOrgId && activeOrgId && String(newOrgId) !== String(activeOrgId)) {
            invalidateCache();
          }
          
          if (newOrgId) {
            activeOrgId = String(newOrgId);
            if (typeof window !== "undefined") {
              localStorage.setItem("org_active_id", activeOrgId);
            }
          }
          
          return response.data;
        } catch (error) {
          throw (
            error.response?.data || {
              success: false,
              message: "Failed to get organization",
            }
          );
        }
      }, force);
    });
  },

  /**
   * Get organization members
   */
  getMembers: async (force = false) => {
    return withDedupe("getMembers", async () => {
      return withCache("getMembers", async () => {
        try {
          const response = await api.get("/organization/members/");
          return response.data;
        } catch (error) {
          throw (
            error.response?.data || {
              success: false,
              message: "Failed to get members",
            }
          );
        }
      }, force);
    });
  },

  /**
   * Search organization members
   */
  searchMembers: async (query) => {
    try {
      const response = await api.get("/organization/members/search/", {
        params: { q: query },
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get members",
        }
      );
    }
  },

  /**
   * Remove organization member
   */
  removeMember: async (userId, organizationId) => {
    try {
      const response = await api.delete(
        `/organization/${organizationId}/members/${userId}/`,
      );
      if (response.data.success) {
        invalidateCache("getMembers");
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to remove member",
        }
      );
    }
  },

  /**
   * Toggle admin role for a member
   */
  toggleAdminRole: async (orgId, userId) => {
    try {
      const response = await api.post(
        `/organization/${orgId}/members/${userId}/toggle-admin/`,
      );
      if (response.data.success) {
        invalidateCache("getMembers");
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update role",
        }
      );
    }
  },

  /**
   * Send invitation to join organization
   */
  sendInvitation: async (email, organizationId) => {
    try {
      const response = await api.post(
        `/organization/${organizationId}/invitations/send/`,
        {
          email,
        },
      );
      if (response.data.success) {
        invalidateCache(`getInvitations:${organizationId}`);
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to send invitation",
        }
      );
    }
  },

  /**
   * Get pending invitations
   */
  getInvitations: async (organizationId, force = false) => {
    return withDedupe(`getInvitations:${organizationId}`, async () => {
      return withCache(`getInvitations:${organizationId}`, async () => {
        try {
          const response = await api.get(
            `/organization/${organizationId}/invitations/`,
          );
          return response.data;
        } catch (error) {
          throw (
            error.response?.data || {
              success: false,
              message: "Failed to get invitations",
            }
          );
        }
      }, force);
    });
  },

  /**
   * Cancel an invitation
   */
  cancelInvitation: async (invitationId, organizationId) => {
    try {
      const response = await api.post(
        `/organization/${organizationId}/invitations/${invitationId}/cancel/`,
      );
      if (response.data.success) {
        invalidateCache(`getInvitations:${organizationId}`);
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to cancel invitation",
        }
      );
    }
  },

  /**
   * Get invitation details by key
   */
  getInvitationDetails: async (invitationKey) => {
    try {
      const response = await api.get(`/invitation/${invitationKey}/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get invitation details",
        }
      );
    }
  },

  /**
   * Accept an invitation
   */
  acceptInvitation: async (invitationKey) => {
    try {
      const response = await api.post(`/invitation/${invitationKey}/accept/`);
      if (response.data.success) {
        invalidateCache(); // Clear all as it affects members and invites
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to accept invitation",
        }
      );
    }
  },

  // ============= Organization Files & Folders =============

  /**
   * Get organization folders
   */
  getFolders: async (parentId = null, showAll = false, page = null, pageSize = 20, password = null) => {
    const cacheKey = `getFolders:${parentId || "root"}:${showAll}:${page || "x"}:${pageSize}`;
    return withDedupe(cacheKey, async () => {
      try {
        const params = {};
        if (parentId) params.parent_id = parentId;
        if (showAll) params.all = "true";
        if (page) {
          params.page = page;
          params.page_size = pageSize;
        }
        const response = await api.get("/organization/folders/", { params, headers: password ? { "X-Item-Password": password } : {} });
        return response.data;
      } catch (error) {
        throw (
          error.response?.data || {
            success: false,
            message: "Failed to get folders",
          }
        );
      }
    });
  },

  /**
   * Create organization folder
   */
  createFolder: async (name, parentFolderId = null) => {
    try {
      const response = await api.post("/organization/folders/", {
        name,
        parent_folder: parentFolderId,
      });
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to create folder",
        }
      );
    }
  },

  /**
   * Get folder details with contents
   */
  getFolderDetails: async (folderId, page = null, pageSize = 50, password = null) => {
    try {
      const params = {};
      if (page) {
        params.page = page;
        params.page_size = pageSize;
      }
      const response = await api.get(`/organization/folders/${folderId}/`, {
        params,
        headers: password ? { "X-Item-Password": password } : {},
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get folder",
        }
      );
    }
  },

  /**
   * Rename organization folder
   */
  renameFolder: async (folderId, newName) => {
    try {
      const response = await api.put(
        `/organization/folders/${folderId}/rename/`,
        {
          name: newName,
        },
      );
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to rename folder",
        }
      );
    }
  },

  /**
   * Rename organization file
   */
  renameFile: async (fileId, newName) => {
    try {
      const response = await api.put(`/organization/files/${fileId}/rename/`, {
        name: newName,
      });
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to rename file",
        }
      );
    }
  },

  /**
   * Delete organization folder
   */
  deleteFolder: async (folderId) => {
    try {
      const response = await api.delete(
        `/organization/folders/${folderId}/delete/`,
      );
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to delete folder",
        }
      );
    }
  },

  /**
   * Get organization files
   */
  getFiles: async (folderId = null, page = null, pageSize = 20, password = null) => {
    const cacheKey = `getFiles:${folderId || "root"}:${page || "x"}:${pageSize}`;
    return withDedupe(cacheKey, async () => {
      try {
        const params = folderId ? { folder_id: folderId } : {};
        if (page) {
          params.page = page;
          params.page_size = pageSize;
        }
        const response = await api.get("/organization/files/", { params, headers: password ? { "X-Item-Password": password } : {} });
        return response.data;
      } catch (error) {
        throw (
          error.response?.data || {
            success: false,
            message: "Failed to get files",
          }
        );
      }
    });
  },

  /**
   * Get presigned URL for organization file upload
   */
  getPresignedUploadUrl: async (
    fileName,
    fileType,
    fileSize,
    folderId = null,
    encryptionMeta = null,
  ) => {
    try {
      const data = {
        file_name: fileName,
        file_type: fileType,
        file_size: fileSize,
        folder_id: folderId,
      };
      if (encryptionMeta) {
        Object.assign(data, encryptionMeta);
      }
      const response = await api.post("/organization/files/presigned-url/", data);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get upload URL",
        }
      );
    }
  },

  /**
   * Confirm organization file upload
   */
  confirmUpload: async (fileData) => {
    try {
      const response = await api.post("/organization/files/confirm-upload/", {
        file_name: fileData.fileName,
        file_key: fileData.fileKey,
        file_url: fileData.fileUrl,
        file_size: fileData.fileSize,
        file_type: fileData.fileType,
        folder_id: fileData.folderId,
        ...(fileData.encryptionMeta || {}),
      });
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to confirm upload",
        }
      );
    }
  },

  /**
   * Delete organization file
   */
  deleteFile: async (fileId) => {
    try {
      const response = await api.delete(
        `/organization/files/${fileId}/delete/`,
      );
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to delete file",
        }
      );
    }
  },

  /**
   * Move organization file to trash
   */
  moveFileToTrash: async (fileId) => {
    try {
      const response = await api.post(`/organization/files/${fileId}/trash/`);
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to move file to trash",
        }
      );
    }
  },

  /**
   * Restore organization file from trash
   */
  restoreFileFromTrash: async (fileId) => {
    try {
      const response = await api.post(`/organization/files/${fileId}/restore/`);
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to restore file",
        }
      );
    }
  },

  /**
   * Permanently delete organization file
   */
  permanentDeleteFile: async (fileId) => {
    try {
      const response = await api.delete(
        `/organization/files/${fileId}/permanent-delete/`,
      );
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to permanently delete file",
        }
      );
    }
  },

  /**
   * Get trashed organization files
   */
  getTrashedFiles: async () => {
    try {
      const response = await api.get("/organization/trash/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get trashed files",
        }
      );
    }
  },

  /**
   * Empty organization trash
   */
  emptyTrash: async () => {
    try {
      const response = await api.post("/organization/trash/empty/");
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to empty trash",
        }
      );
    }
  },

  /**
   * Move organization file to folder
   */
  moveFileToFolder: async (fileId, folderId) => {
    try {
      const response = await api.post(`/organization/files/${fileId}/move/`, {
        folder_id: folderId,
      });
      invalidateCache();
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to move file",
        }
      );
    }
  },

  /**
   * Multipart Upload API calls for Organizations
   */
  initiateMultipartUpload: async (fileName, fileType, fileSize) => {
    try {
      const response = await api.post(
        "/organization/files/multipart/initiate/",
        {
          file_name: fileName,
          file_type: fileType,
          file_size: fileSize,
        },
      );
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to initiate organization multipart upload",
        }
      );
    }
  },

  getMultipartPartUrl: async (fileKey, uploadId, partNumber) => {
    try {
      const response = await api.post(
        "/organization/files/multipart/part-url/",
        {
          file_key: fileKey,
          upload_id: uploadId,
          part_number: partNumber,
        },
      );
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get organization part upload URL",
        }
      );
    }
  },

  completeMultipartUpload: async (
    fileName,
    fileKey,
    uploadId,
    parts,
    fileSize,
    fileType,
    folderId = null,
    encryptionMeta = null,
  ) => {
    try {
      const data = {
        file_name: fileName,
        file_key: fileKey,
        upload_id: uploadId,
        parts: parts,
        file_size: fileSize,
        file_type: fileType,
        folder_id: folderId,
      };
      if (encryptionMeta) {
        Object.assign(data, encryptionMeta);
      }
      const response = await api.post(
        "/organization/files/multipart/complete/",
        data,
      );
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to complete organization multipart upload",
        }
      );
    }
  },

  abortMultipartUpload: async (fileKey, uploadId) => {
    try {
      const response = await api.post("/organization/files/multipart/abort/", {
        file_key: fileKey,
        upload_id: uploadId,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to abort organization multipart upload",
        }
      );
    }
  },

  /**
   * Upload a file for an organization
   * Automatically switches to multipart for large files (>= 500MB)
   * Shows notification for very large files (>= 2GB)
   */
  uploadFile: async (
    file,
    folderId = null,
    onProgress = () => {},
    abortSignal = null,
    onLargeFileNotification = null,
  ) => {
    // Optimized thresholds for large file support
    const MULTIPART_THRESHOLD = 500 * 1024 * 1024; // 500MB
    const LARGE_FILE_THRESHOLD = 2 * 1024 * 1024 * 1024; // 2GB

    // Notify user about large file upload
    if (file.size >= LARGE_FILE_THRESHOLD && onLargeFileNotification) {
      const fileSizeGB = (file.size / (1024 * 1024 * 1024)).toFixed(2);
      const shouldContinue = await onLargeFileNotification({
        fileName: file.name,
        fileSizeGB,
        message: `Your file appears to be larger than 2GB (${fileSizeGB}GB). To avoid network timeouts, the file will be uploaded in large chunks. This may take some time depending on your connection speed.`,
      });

      if (!shouldContinue) {
        return {
          success: false,
          cancelled: true,
          message: "Upload cancelled by user",
        };
      }
    }

    const storageType = "organization";
    const userStr = localStorage.getItem("user");
    let userId = "anon";
    if (userStr) {
      try {
        const userObj = JSON.parse(userStr);
        userId = userObj?.id || userObj?.email || "anon";
      } catch (e) {
        userId = userStr;
      }
    }
    const encryptionScope = `file:${storageType}:${folderId || "root"}:${userId}`;
    let fileToUpload = file;
    let encryptionMeta = null;

    try {
      const encrypted = await e2eCrypto.encryptFile(encryptionScope, file);
      fileToUpload = encrypted.encryptedFile;
      encryptionMeta = encrypted.metadata;
    } catch (e) {
      console.error("Encryption failed, falling back to plaintext:", e);
    }

    if (fileToUpload.size >= MULTIPART_THRESHOLD) {
      console.log(
        "OrganizationService: Starting MULTIPART upload for large file:",
        fileToUpload.name,
        `(${(fileToUpload.size / (1024 * 1024)).toFixed(2)} MB)`,
      );

      return await uploadMultipart(fileToUpload, {
        initiateFn: (name, type) =>
          organizationService.initiateMultipartUpload(name, type, fileToUpload.size),
        getPartUrlFn: (key, id, num) =>
          organizationService.getMultipartPartUrl(key, id, num),
        completeFn: (name, key, id, parts, size, type) =>
          organizationService.completeMultipartUpload(
            name,
            key,
            id,
            parts,
            size,
            type,
            folderId,
            encryptionMeta,
          ),
        abortFn: (key, id) => organizationService.abortMultipartUpload(key, id),
        onProgress,
        abortSignal,
      });
    }

    try {
      console.log("OrganizationService: Starting upload for file:", fileToUpload.name);
      // Get presigned URL
      const presignedData = await organizationService.getPresignedUploadUrl(
        fileToUpload.name,
        fileToUpload.type || "application/octet-stream",
        fileToUpload.size,
        folderId,
        encryptionMeta,
      );

      if (!presignedData.success) {
        throw new Error(presignedData.message);
      }

      // Upload directly to storage using PUT (same as normal file upload)
      await new Promise((resolve, reject) => {
        const xhr = new XMLHttpRequest();

        // Set timeout based on file size (minimum 5 minutes, add 1 minute per 100MB)
        const timeoutMinutes = Math.max(
          5,
          Math.ceil(file.size / (100 * 1024 * 1024)),
        );
        xhr.timeout = timeoutMinutes * 60 * 1000;

        // Handle abort signal
        if (abortSignal) {
          abortSignal.addEventListener("abort", () => {
            xhr.abort();
          });
        }

        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable) {
            const progress = Math.round((event.loaded * 100) / event.total);
            onProgress(progress);
          }
        });

        xhr.addEventListener("load", () => {
          if (xhr.status >= 200 && xhr.status < 300) {
            resolve({ success: true });
          } else {
            reject(new Error(`Upload failed with status ${xhr.status}`));
          }
        });

        xhr.addEventListener("error", () => {
          reject(new Error("Network error during upload"));
        });

        xhr.addEventListener("timeout", () => {
          reject(new Error(`Upload timeout after ${timeoutMinutes} minutes`));
        });

        xhr.addEventListener("abort", () => {
          resolve({ success: false, cancelled: true });
        });

        xhr.open("PUT", presignedData.upload_url, true);
        xhr.setRequestHeader(
          "Content-Type",
          fileToUpload.type || "application/octet-stream"
        );
        xhr.send(fileToUpload);
      });

      // Confirm upload
      return await organizationService.confirmUpload({
        fileName: fileToUpload.name,
        fileKey: presignedData.file_key,
        fileUrl: presignedData.file_url,
        fileSize: fileToUpload.size,
        fileType: fileToUpload.type || "application/octet-stream",
        folderId: folderId,
        encryptionMeta: encryptionMeta,
      });
    } catch (error) {
      throw (
        error.response?.data ||
        error || { success: false, message: "Upload failed" }
      );
    }
  },

  // ============================================
  // ORGANIZATION FILE SHARING
  // ============================================

  /**
   * Share an organization file
   */
  shareFile: async (
    fileId,
    shareType = "private",
    userIds = [],
    groupIds = [],
    organization_ids = [],
    comment = "",
    sharePassword = "",
    passwordHint = "",
    shareEncryptionKey = "",
    encryptedKeys = {},
  ) => {
    try {
      const response = await api.post(`/organization/files/${fileId}/share/`, {
        share_type: shareType,
        user_ids: userIds,
        group_ids: groupIds,
        organization_ids: organization_ids,
        comment: comment,
        share_password: sharePassword,
        password_hint: passwordHint,
        share_encryption_key: shareEncryptionKey,
        encrypted_keys: encryptedKeys,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to share file",
        }
      );
    }
  },

  /**
   * Get sharing info for an organization file
   */
  getFileShareInfo: async (fileId) => {
    try {
      const response = await api.get(
        `/organization/files/${fileId}/share/info/`,
      );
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
   * Update sharing settings for an organization file
   */
  updateFileShare: async (fileId, shareType, password = "", passwordHint = "", shareEncryptionKey = "") => {
    try {
      const response = await api.put(
        `/organization/files/${fileId}/share/update/`,
        {
          share_type: shareType,
          password: password,
          password_hint: passwordHint,
          share_encryption_key: shareEncryptionKey,
        },
      );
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
   * Remove all sharing for an organization file
   */
  removeFileShare: async (fileId) => {
    try {
      const response = await api.delete(
        `/organization/files/${fileId}/share/remove/`,
      );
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
   * Remove a user from organization file sharing
   */
  removeAccessFromFileShare: async (
    fileId,
    userId,
    groupId,
    organizationId,
  ) => {
    try {
      const response = await api.delete(
        `/organization/files/${fileId}/share/remove-user/`,
        {
          data: {
            user_id: userId,
            group_id: groupId,
            organization_id: organizationId,
          },
        },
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
   * Get organization files shared with me
   */
  getFilesSharedWithMe: async () => {
    try {
      const response = await api.get("/organization/files/shared-with-me/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get shared files",
        }
      );
    }
  },

  /**
   * Get organization files I have shared
   */
  getMySharedFiles: async () => {
    try {
      const response = await api.get("/organization/files/my-shared/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get my shared files",
        }
      );
    }
  },

  // ============================================
  // ORGANIZATION FOLDER SHARING
  // ============================================

  /**
   * Share an organization folder
   */
  shareFolder: async (
    folderId,
    shareType = "private",
    userIds = [],
    groupIds = [],
    organizationIds = [],
    comment = "",
    sharePassword = "",
    passwordHint = "",
    shareEncryptionKey = "",
  ) => {
    try {
      const response = await api.post(
        `/organization/folders/${folderId}/share/`,
        {
          share_type: shareType,
          user_ids: userIds,
          group_ids: groupIds,
          organization_ids: organizationIds,
          comment: comment,
          share_password: sharePassword,
          password_hint: passwordHint,
          share_encryption_key: shareEncryptionKey,
        },
      );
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
   * Get sharing info for an organization folder
   */
  getFolderShareInfo: async (folderId) => {
    try {
      const response = await api.get(
        `/organization/folders/${folderId}/share/info/`,
      );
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
   * Update sharing settings for an organization folder
   */
  updateFolderShare: async (folderId, shareType, password = "", passwordHint = "", shareEncryptionKey = "") => {
    try {
      const response = await api.put(
        `/organization/folders/${folderId}/share/update/`,
        {
          share_type: shareType,
          password: password,
          password_hint: passwordHint,
          share_encryption_key: shareEncryptionKey,
        },
      );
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
   * Remove all sharing for an organization folder
   */
  removeFolderShare: async (folderId) => {
    try {
      const response = await api.delete(
        `/organization/folders/${folderId}/share/remove/`,
      );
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
   * Remove a user from organization folder sharing
   */
  removeAccessFromFolderShare: async (
    folderId,
    userId,
    groupId,
    organizationId,
  ) => {
    try {
      const response = await api.delete(
        `/organization/folders/${folderId}/share/remove-user/`,
        {
          data: {
            user_id: userId,
            group_id: groupId,
            organization_id: organizationId,
          },
        },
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
   * Get organization folders shared with me
   */
  getFoldersSharedWithMe: async () => {
    try {
      const response = await api.get("/organization/folders/shared-with-me/");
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
   * Get organization folders I have shared
   */
  getMySharedFolders: async () => {
    try {
      const response = await api.get("/organization/folders/my-shared/");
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
   * Add a comment to a file
   */
  addFileComment: async (fileId, comment) => {
    try {
      const response = await api.patch(
        `/organization/files/${fileId}/comment/`,
        {
          comment: comment,
        },
      );
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to add file comment",
        }
      );
    }
  },

  /**
   * Add a comment to a folder
   */
  addFolderComment: async (folderId, comment) => {
    try {
      const response = await api.patch(
        `/organization/folders/${folderId}/comment/`,
        {
          comment: comment,
        },
      );
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to add folder comment",
        }
      );
    }
  },

  // ============================================
  // ORGANIZATION GROUPS
  // ============================================

  /**
   * Get organization groups
   */
  getGroups: async (force = false) => {
    return withDedupe("getGroups", async () => {
      return withCache("getGroups", async () => {
        try {
          const response = await api.get("/organization/groups/");
          return response.data;
        } catch (error) {
          throw (
            error.response?.data || {
              success: false,
              message: "Failed to get groups",
            }
          );
        }
      }, force);
    });
  },

  /**
   * Create an organization group
   */
  createGroup: async (name, memberIds = []) => {
    try {
      const response = await api.post("/organization/groups/", {
        name,
        member_ids: memberIds,
      });
      if (response.data.success) {
        invalidateCache("getGroups");
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to create group",
        }
      );
    }
  },

  /**
   * Add or remove members from a group
   * action: 'add' or 'set'
   */
  manageGroupMembers: async (groupId, memberIds, action = "add") => {
    try {
      if (action === "add") {
        const response = await api.post(
          `/organization/groups/${groupId}/members/`,
          {
            member_ids: memberIds,
          },
        );
        if (response.data.success) {
          invalidateCache("getGroups");
        }
        return response.data;
      } else if (action === "remove") {
        const response = await api.delete(
          `/organization/groups/${groupId}/members/`,
          {
            data: { member_ids: memberIds },
          },
        );
        if (response.data.success) {
          invalidateCache("getGroups");
        }
        return response.data;
      }
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update members",
        }
      );
    }
  },

  /**
   * Remove a member from a group by ID
   */
  removeGroupMember: async (groupId, memberId) => {
    try {
      const response = await api.delete(
        `/organization/groups/${groupId}/members/`,
        {
          data: { member_id: memberId },
        },
      );
      if (response.data.success) {
        invalidateCache("getGroups");
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to remove member",
        }
      );
    }
  },

  /**
   * Delete an organization group
   */
  deleteGroup: async (groupId) => {
    try {
      const response = await api.delete(
        `/organization/groups/${groupId}/delete/`,
      );
      if (response.data.success) {
        invalidateCache("getGroups");
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to delete group",
        }
      );
    }
  },

  // ============= Multi-Organization Support =============

  /**
   * List all organizations the user is part of
   */
  listUserOrganizations: async () => {
    return withDedupe("listUserOrganizations", async () => {
      try {
        const response = await api.get("/organizations/");
        return response.data;
      } catch (error) {
        throw (
          error.response?.data || {
            success: false,
            message: "Failed to get organizations list",
          }
        );
      }
    });
  },

  /**
   * Create a new organization
   */
  createOrganization: async (organizationName, subscriptionPlan = "free") => {
    try {
      const response = await api.post("/organizations/create/", {
        organization_name: organizationName,
        subscription_plan: subscriptionPlan,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to create organization",
        }
      );
    }
  },

  /**
   * Get organization details by ID
   */
  getOrganizationById: async (orgId) => {
    try {
      const response = await api.get(`/organizations/${orgId}/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get organization details",
        }
      );
    }
  },

  /**
   * Delete an organization by ID
   */
  deleteOrganizationById: async (orgId) => {
    try {
      const response = await api.delete(`/organizations/${orgId}/delete/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to delete organization",
        }
      );
    }
  },

  /**
   * Set the active organization for the current user
   */
  setActiveOrganization: async (orgId) => {
    try {
      const response = await api.post(`/organizations/${orgId}/set-active/`);
      if (response.data.success) {
        // Clear caches immediately on switch
        invalidateCache();
        activeOrgId = String(orgId);
        if (typeof window !== "undefined") {
          localStorage.setItem("org_active_id", activeOrgId);
        }
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to set active organization",
        }
      );
    }
  },
};
