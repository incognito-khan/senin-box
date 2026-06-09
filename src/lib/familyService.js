/**
 * Family Service
 * Handles all API calls related to family management
 * Similar to organizationService but for family feature
 */

import axios from "axios";
import { uploadMultipart } from "@/lib/uploadMultipart";
import { e2eCrypto } from "@/lib/e2eCrypto";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

class FamilyService {
  constructor() {
    this.axiosInstance = axios.create({
      baseURL: API_URL,
    });

    // Add request interceptor to include auth token
    this.axiosInstance.interceptors.request.use(
      (config) => {
        const token = localStorage.getItem("authToken");
        if (token) {
          config.headers.Authorization = `Token ${token}`;
        }
        return config;
      },
      (error) => {
        return Promise.reject(error);
      },
    );

    // Deduplication cache
    this.promiseCache = new Map();
    // Persistent data cache for the session
    this.dataCache = new Map();
  }

  /**
   * Executes a function with deduplication based on a key.
   */
  async withDedupe(key, fn) {
    if (this.promiseCache.has(key)) {
      return this.promiseCache.get(key);
    }

    const promise = fn().finally(() => {
      // Clear the cache after a longer delay (5 seconds) to handle re-renders better
      setTimeout(() => this.promiseCache.delete(key), 5000);
    });

    this.promiseCache.set(key, promise);
    return promise;
  }

  // ============================================
  // FAMILY MANAGEMENT
  // ============================================

  /**
   * Get user's family (owned or member of)
   */
  async getUserFamily() {
    return this.withDedupe("getUserFamily", async () => {
      try {
        const response = await this.axiosInstance.get("/family/");
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * Create a new family
   */
  async createFamily(name) {
    try {
      const response = await this.axiosInstance.post("/family/create/", {
        name,
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get family details
   */
  async getFamilyDetails(familyId) {
    try {
      const response = await this.axiosInstance.get(`/family/${familyId}/`);
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Update family details
   */
  async updateFamily(familyId, data) {
    try {
      const response = await this.axiosInstance.patch(
        `/family/${familyId}/`,
        data,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Delete family
   */
  async deleteFamily(familyId) {
    try {
      const response = await this.axiosInstance.delete(
        `/family/${familyId}/delete/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Set active family
   */
  async setActiveFamily(familyId) {
    try {
      const response = await this.axiosInstance.post(
        `/family/${familyId}/set-active/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // ============================================
  // FAMILY MEMBERS
  // ============================================

  /**
   * Get all family members
   */
  async getFamilyMembers() {
    return this.withDedupe("getFamilyMembers", async () => {
      try {
        const response = await this.axiosInstance.get("/family/members/");
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * Remove a member from family
   */
  async removeMember(familyId, userId) {
    try {
      const response = await this.axiosInstance.delete(
        `/family/${familyId}/members/${userId}/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Search family members
   */
  async searchMembers(query) {
    try {
      const response = await this.axiosInstance.get("/family/members/search/", {
        params: { query },
      });
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // ============================================
  // FAMILY INVITATIONS
  // ============================================

  /**
   * Get family invitations
   */
  async getInvitations(familyId) {
    return this.withDedupe(`getInvitations:${familyId}`, async () => {
      try {
        const response = await this.axiosInstance.get(
          `/family/${familyId}/invitations/`,
        );
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * Send family invitation
   */
  async sendInvitation(familyId, email) {
    try {
      const response = await this.axiosInstance.post(
        `/family/${familyId}/invitations/send/`,
        { email },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Cancel family invitation
   */
  async cancelInvitation(familyId, invitationId) {
    try {
      const response = await this.axiosInstance.delete(
        `/family/${familyId}/invitations/${invitationId}/cancel/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get invitation details by key
   */
  async getInvitationDetails(invitationKey) {
    try {
      const response = await this.axiosInstance.get(
        `/family/invitation/${invitationKey}/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Accept family invitation
   */
  async acceptInvitation(invitationKey) {
    try {
      const response = await this.axiosInstance.post(
        `/family/invitation/${invitationKey}/accept/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // ============================================
  // FAMILY FILES & FOLDERS
  // ============================================

  /**
   * Get family folders
   */
  async getFolders(parentId = null, showAll = false, password = null) {
    const cacheKey = `getFolders:${parentId || "root"}:${showAll}:${password || ""}`;
    return this.withDedupe(cacheKey, async () => {
      try {
        const params = {};
        if (parentId) params.parent_id = parentId;
        if (showAll) params.all = "true";
        const response = await this.axiosInstance.get("/family/folders/", {
          params,
          headers: password ? { "X-Item-Password": password } : {},
        });
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * Create family folder
   */
  async createFolder(name, parentId = null) {
    try {
      const response = await this.axiosInstance.post("/family/folders/", {
        name,
        parent_folder: parentId,
      });
      return response.data;
    } catch (error) {
      console.error("Create folder error:", error);
      console.error("Error response:", error.response);
      console.error("Error request:", error.request);
      console.error("Error message:", error.message);
      throw this.handleError(error);
    }
  }

  /**
   * Get family files
   */
  async getFiles(folderId = null, password = null) {
    const cacheKey = `getFiles:${folderId || "root"}:${password || ""}`;
    return this.withDedupe(cacheKey, async () => {
      try {
        const params = folderId ? { folder_id: folderId } : {};
        const response = await this.axiosInstance.get("/family/files/", {
          params,
          headers: password ? { "X-Item-Password": password } : {},
        });
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  async getPresignedUploadUrl(
    filename,
    contentType,
    fileSize,
    folderId = null,
    encryptionMeta = null,
  ) {
    try {
      const data = {
        filename,
        content_type: contentType,
        file_size: fileSize,
        folder_id: folderId,
        ...(encryptionMeta || {}),
      };
      const response = await this.axiosInstance.post(
        "/family/files/presigned-url/",
        data,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Confirm file upload after presigned URL upload
   */
  async confirmUpload(fileData) {
    try {
      const response = await this.axiosInstance.post(
        "/family/files/confirm-upload/",
        fileData,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async initiateMultipartUpload(fileName, contentType, fileSize) {
    try {
      const response = await this.axiosInstance.post(
        "/family/files/multipart/initiate/",
        {
          file_name: fileName,
          content_type: contentType,
          file_size: fileSize,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async getMultipartPartUrl(fileKey, uploadId, partNumber) {
    try {
      const response = await this.axiosInstance.post(
        "/family/files/multipart/part-url/",
        {
          file_key: fileKey,
          upload_id: uploadId,
          part_number: partNumber,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }
  async completeMultipartUpload(
    fileName,
    fileKey,
    uploadId,
    parts,
    fileSize,
    contentType,
    folderId = null,
    encryptionMeta = null,
  ) {
    try {
      const data = {
        file_name: fileName,
        file_key: fileKey,
        upload_id: uploadId,
        parts,
        file_size: fileSize,
        content_type: contentType,
        folder_id: folderId,
        ...(encryptionMeta || {}),
      };
      const response = await this.axiosInstance.post(
        "/family/files/multipart/complete/",
        data,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  async abortMultipartUpload(fileKey, uploadId) {
    try {
      const response = await this.axiosInstance.post(
        "/family/files/multipart/abort/",
        {
          file_key: fileKey,
          upload_id: uploadId,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Upload family file with multipart fallback and large-file warning.
   */
  async uploadFile(
    file,
    folderId = null,
    onProgress = () => { },
    abortSignal = null,
    onLargeFileNotification = null,
  ) {
    const MULTIPART_THRESHOLD = 500 * 1024 * 1024;
    const LARGE_FILE_THRESHOLD = 2 * 1024 * 1024 * 1024;

    if (file.size >= LARGE_FILE_THRESHOLD && onLargeFileNotification) {
      const fileSizeGB = (file.size / (1024 * 1024 * 1024)).toFixed(2);
      const shouldContinue = await onLargeFileNotification({
        fileName: file.name,
        fileSizeGB,
        message: `Your file appears to be larger than 2GB (${fileSizeGB}GB). It will be uploaded in large chunks and may take longer.`,
      });

      if (!shouldContinue) {
        return {
          success: false,
          cancelled: true,
          message: "Upload cancelled by user",
        };
      }
    }

    const storageType = "family";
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
      return await uploadMultipart(fileToUpload, {
        initiateFn: (name, type) =>
          this.initiateMultipartUpload(name, type, fileToUpload.size),
        getPartUrlFn: (key, id, num) => this.getMultipartPartUrl(key, id, num),
        completeFn: (name, key, id, parts, size, type) =>
          this.completeMultipartUpload(name, key, id, parts, size, type, folderId, encryptionMeta),
        abortFn: (key, id) => this.abortMultipartUpload(key, id),
        onProgress,
        abortSignal,
      });
    }

    const presignedData = await this.getPresignedUploadUrl(
      fileToUpload.name,
      fileToUpload.type || "application/octet-stream",
      fileToUpload.size,
      folderId,
      encryptionMeta,
    );

    await new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      if (abortSignal) {
        abortSignal.addEventListener("abort", () => xhr.abort());
      }

      xhr.timeout = 0;

      xhr.upload.addEventListener("progress", (event) => {
        if (event.lengthComputable) {
          onProgress(Math.round((event.loaded * 100) / event.total));
        }
      });

      xhr.addEventListener("load", () => {
        if (xhr.status >= 200 && xhr.status < 300) resolve({ success: true });
        else reject(new Error(`Upload failed with status ${xhr.status}`));
      });

      xhr.addEventListener("error", () => reject(new Error("Network error during upload")));
      xhr.addEventListener("abort", () => resolve({ success: false, cancelled: true }));

      xhr.open("PUT", presignedData.url, true);
      xhr.setRequestHeader("Content-Type", fileToUpload.type || "application/octet-stream");
      xhr.send(fileToUpload);
    });

    return await this.confirmUpload({
      name: fileToUpload.name,
      file_url: presignedData.file_url,
      file_key: presignedData.file_key,
      file_size: fileToUpload.size,
      file_type: fileToUpload.type || "application/octet-stream",
      folder: folderId,
      ...(encryptionMeta || {}),
    });
  }

  /**
   * Rename family file
   */
  async renameFile(fileId, newName) {
    try {
      const response = await this.axiosInstance.patch(
        `/family/files/${fileId}/rename/`,
        {
          name: newName,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Update family file (e.g., comment)
   */
  async updateFile(fileId, data) {
    try {
      const response = await this.axiosInstance.patch(
        `/family/files/${fileId}/`,
        data,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Move file to trash
   */
  async moveToTrash(fileId) {
    try {
      const response = await this.axiosInstance.post(
        `/family/files/${fileId}/trash/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Restore file from trash
   */
  async restoreFile(fileId) {
    try {
      const response = await this.axiosInstance.post(
        `/family/files/${fileId}/restore/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Permanently delete file
   */
  async permanentDeleteFile(fileId) {
    try {
      const response = await this.axiosInstance.delete(
        `/family/files/${fileId}/permanent-delete/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get trashed files
   */
  async getTrashedFiles() {
    try {
      const response = await this.axiosInstance.get("/family/trash/");
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Empty trash
   */
  async emptyTrash() {
    try {
      const response = await this.axiosInstance.post("/family/trash/empty/");
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Rename folder
   */
  async renameFolder(folderId, newName) {
    try {
      const response = await this.axiosInstance.patch(
        `/family/folders/${folderId}/`,
        {
          name: newName,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Delete folder
   */
  async deleteFolder(folderId) {
    try {
      const response = await this.axiosInstance.delete(
        `/family/folders/${folderId}/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get folder sharing information
   */
  async getFolderShareInfo(folderId) {
    const cacheKey = `getFolderShareInfo:${folderId}`;
    if (this.dataCache.has(cacheKey)) {
      return this.dataCache.get(cacheKey);
    }

    return this.withDedupe(cacheKey, async () => {
      try {
        const response = await this.axiosInstance.get(
          `/family/folders/${folderId}/share/info/`,
        );
        if (response.data?.success) {
          this.dataCache.set(cacheKey, response.data);
        }
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * Update sharing settings for a folder
   */
  async updateFolderShare(folderId, shareType) {
    try {
      const response = await this.axiosInstance.put(
        `/family/folders/${folderId}/share/update/`,
        {
          share_type: shareType,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Update folder (e.g., comment)
   */
  async updateFolder(folderId, data) {
    try {
      const response = await this.axiosInstance.patch(
        `/family/folders/${folderId}/`,
        data,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Stop folder share
   */
  async removeFolderShare(folderId) {
    try {
      const response = await this.axiosInstance.delete(
        `/family/folders/${folderId}/share/remove/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Remove specific user from folder share
   */
  async removeUserFromFolderShare(folderId, userId) {
    try {
      const response = await this.axiosInstance.post(
        `/family/folders/${folderId}/share/remove-user/`,
        { user_id: userId },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  // ============================================
  // FAMILY SHARING
  // ============================================

  /**
   * Share file with family members
   */
  async shareFile(
    fileId,
    userIds,
    shareType = "private",
    password = "",
    passwordHint = "",
    shareEncryptionKey = "",
    recipientKeys = {},
  ) {
    try {
      const response = await this.axiosInstance.post(
        `/family/files/${fileId}/share/`,
        {
          user_ids: userIds,
          share_type: shareType,
          password: password,
          password_hint: passwordHint,
          share_encryption_key: shareEncryptionKey,
          recipient_keys: recipientKeys,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get file sharing information
   */
  async getFileShareInfo(fileId) {
    const cacheKey = `getFileShareInfo:${fileId}`;
    if (this.dataCache.has(cacheKey)) {
      return this.dataCache.get(cacheKey);
    }

    return this.withDedupe(cacheKey, async () => {
      try {
        const response = await this.axiosInstance.get(
          `/family/files/${fileId}/share/info/`,
        );
        if (response.data?.success) {
          this.dataCache.set(cacheKey, response.data);
        }
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * Update sharing settings for a file
   */
  async updateFileShare(
    fileId,
    shareType,
    password = "",
    passwordHint = "",
    shareEncryptionKey = "",
  ) {
    try {
      const response = await this.axiosInstance.put(
        `/family/files/${fileId}/share/update/`,
        {
          share_type: shareType,
          password: password,
          password_hint: passwordHint,
          share_encryption_key: shareEncryptionKey,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Stop file share
   */
  async removeFileShare(fileId) {
    try {
      const response = await this.axiosInstance.delete(
        `/family/files/${fileId}/share/remove/`,
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Remove specific user from file share
   */
  async removeUserFromFileShare(fileId, userId) {
    try {
      const response = await this.axiosInstance.post(
        `/family/files/${fileId}/share/remove-user/`,
        { user_id: userId },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get files shared with me
   */
  async getFilesSharedWithMe() {
    return this.withDedupe("getFilesSharedWithMe", async () => {
      try {
        const response = await this.axiosInstance.get(
          "/family/files/shared-with-me/",
        );
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  /**
   * Share folder with family members
   */
  async shareFolder(
    folderId,
    userIds,
    shareType = "private",
    includeSubfolders = true,
    password = "",
    passwordHint = "",
    shareEncryptionKey = "",
  ) {
    try {
      const response = await this.axiosInstance.post(
        `/family/folders/${folderId}/share/`,
        {
          user_ids: userIds,
          share_type: shareType,
          include_subfolders: includeSubfolders,
          password: password,
          password_hint: passwordHint,
          share_encryption_key: shareEncryptionKey,
        },
      );
      return response.data;
    } catch (error) {
      throw this.handleError(error);
    }
  }

  /**
   * Get folders shared with me
   */
  async getFoldersSharedWithMe() {
    return this.withDedupe("getFoldersSharedWithMe", async () => {
      try {
        const response = await this.axiosInstance.get(
          "/family/folders/shared-with-me/",
        );
        return response.data;
      } catch (error) {
        throw this.handleError(error);
      }
    });
  }

  // ============================================
  // ERROR HANDLING
  // ============================================

  handleError(error) {
    let errorMessage = "An error occurred";

    console.error("Full error object:", error);

    if (error.response) {
      // Server responded with error
      console.error("Server error response:", error.response.data);
      errorMessage =
        error.response.data.message ||
        error.response.data.error ||
        JSON.stringify(error.response.data) ||
        "An error occurred";
    } else if (error.request) {
      // Request made but no response
      errorMessage = "No response from server";
    } else {
      // Something else happened
      errorMessage = error.message || "An error occurred";
    }

    const err = new Error(errorMessage);
    if (error.response) {
      err.status = error.response.status;
      err.data = error.response.data;
    }
    return err;
  }
}

export const familyService = new FamilyService();
