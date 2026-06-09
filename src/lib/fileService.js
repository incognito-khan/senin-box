import axios from "axios";
import { uploadMultipart } from "./uploadMultipart";
import { e2eCrypto } from "./e2eCrypto";
import { authService } from "./authService";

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

/**
 * Executes a function with deduplication based on a key.
 * If a request with the same key is already in flight, returns the existing promise.
 */
const withDedupe = async (key, fn) => {
  if (promiseCache.has(key)) {
    console.log(`[Dedupe] Using existing promise for: ${key}`);
    return promiseCache.get(key);
  }

  const promise = fn().finally(() => {
    // Clear the cache after a short delay
    setTimeout(() => promiseCache.delete(key), 500);
  });

  promiseCache.set(key, promise);
  return promise;
};

// Add token to requests if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  console.log("Sending request to:", config.url, "with token:", !!token);
  return config;
});

export const fileService = {
  /**
   * Get folders for the current user
   */
  getFolders: async (showAll = false, parentId = null, password = null, limit = null, page = null, light = false) => {
    const cacheKey = `getFolders:${showAll}:${parentId || "root"}:${limit || "all"}:${page || "1"}:${light}`;
    return withDedupe(cacheKey, async () => {
      try {
        const params = {};
        if (showAll) params.all = "true";
        if (parentId) params.parent_id = parentId;
        if (limit) params.limit = limit;
        if (page) params.page = page;
        if (light) params.light = "true";
        const headers = {};
        if (password) headers["X-Item-Password"] = password;
        const response = await api.get("/folders/", { params, headers });
        return response.data;
      } catch (error) {
        throw (
          error.response?.data || {
            success: false,
            message: "Failed to fetch folders",
          }
        );
      }
    });
  },

  /**
   * Create a new folder
   */
  createFolder: async (folderData) => {
    try {
      const response = await api.post("/folders/", folderData);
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
   * Update a folder
   */
  updateFolder: async (folderId, folderData) => {
    try {
      const response = await api.patch(`/folders/${folderId}/`, folderData);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update folder",
        }
      );
    }
  },

  /**
   * Delete a folder
   */
  deleteFolder: async (folderId) => {
    try {
      const response = await api.delete(`/folders/${folderId}/`);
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
   * Get files for the current user
   */
  getFiles: async (folderId = null, fileId = null, password = null, limit = null, page = null, type = null, dashboard = null, light = false) => {
    const cacheKey = `getFiles:${folderId || "all"}:${fileId || "none"}:${limit || "all"}:${page || "1"}:${type || "all"}:${dashboard || "false"}:${light}`;
    return withDedupe(cacheKey, async () => {
      try {
        const params = folderId
          ? { folder_id: folderId }
          : fileId
            ? { file_id: fileId }
            : {};
        if (limit) params.limit = limit;
        if (page) params.page = page;
        if (type) params.type = type;
        if (dashboard) params.dashboard = dashboard;
        if (light) params.light = "true";
        const headers = {};
        if (password) headers["X-Item-Password"] = password;
        const response = await api.get("/files/", { params, headers });
        return response.data;
      } catch (error) {
        throw (
          error.response?.data || {
            success: false,
            message: "Failed to fetch files",
          }
        );
      }
    });
  },

  /**
   * Get a presigned URL for direct upload to storage
   * This bypasses the backend for file data, resulting in much faster uploads
   */
  getPresignedUploadUrl: async (
    fileName,
    contentType,
    fileSize,
    folderId = null,
    storageType = "personal",
    encryptionMeta = null,
  ) => {
    try {
      const data = {
        file_name: fileName,
        content_type: contentType,
        file_size: fileSize,
      };
      if (folderId) {
        data.folder_id = folderId;
      }
      if (encryptionMeta) {
        Object.assign(data, encryptionMeta);
      }

      let endpoint = "/files/presigned-url/";
      if (storageType === "organization") {
        endpoint = "/organization/files/presigned-url/";
      } else if (storageType === "family") {
        endpoint = "/family/files/presigned-url/";
        // Family endpoint uses 'filename' instead of 'file_name'
        data.filename = fileName;
        delete data.file_name;
      }

      const response = await api.post(endpoint, data);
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
   * Confirm a direct upload and create the file record in the database
   * Called after successfully uploading directly to storage
   */
  confirmDirectUpload: async (fileData, storageType = "personal") => {
    try {
      let endpoint = "/files/confirm-upload/";
      let data = fileData;

      if (storageType === "organization") {
        endpoint = "/organization/files/confirm-upload/";
        // Org endpoint uses 'fileName' camelCase
        data = {
          file_name: fileData.file_name,
          file_key: fileData.file_key,
          file_url: fileData.file_url,
          file_size: fileData.file_size,
          file_type: fileData.content_type,
          folder_id: fileData.folder_id,
          is_encrypted: fileData.is_encrypted,
          encryption_algorithm: fileData.encryption_algorithm,
          encryption_key_id: fileData.encryption_key_id,
          encryption_nonce: fileData.encryption_nonce,
        };
      } else if (storageType === "family") {
        endpoint = "/family/files/confirm-upload/";
        // Family endpoint uses 'name' instead of 'file_name'
        data = {
          name: fileData.file_name,
          file_url: fileData.file_url,
          file_key: fileData.file_key,
          file_size: fileData.file_size,
          file_type: fileData.content_type,
          folder: fileData.folder_id,
          is_encrypted: fileData.is_encrypted,
          encryption_algorithm: fileData.encryption_algorithm,
          encryption_key_id: fileData.encryption_key_id,
          encryption_nonce: fileData.encryption_nonce,
        };
      }

      const response = await api.post(endpoint, data);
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
   * Multipart Upload API calls
   */
  initiateMultipartUpload: async (
    fileName,
    contentType,
    fileSize,
    storageType = "personal",
  ) => {
    try {
      let endpoint = "/files/multipart/initiate/";
      if (storageType === "organization") {
        endpoint = "/organization/files/multipart/initiate/";
      } else if (storageType === "family") {
        endpoint = "/family/files/multipart/initiate/";
      }

      const response = await api.post(endpoint, {
        file_name: fileName,
        content_type: contentType,
        file_type: contentType,
        file_size: fileSize,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to initiate multipart upload",
        }
      );
    }
  },

  getMultipartPartUrl: async (
    fileKey,
    uploadId,
    partNumber,
    storageType = "personal",
  ) => {
    try {
      let endpoint = "/files/multipart/part-url/";
      if (storageType === "organization") {
        endpoint = "/organization/files/multipart/part-url/";
      } else if (storageType === "family") {
        endpoint = "/family/files/multipart/part-url/";
      }

      const response = await api.post(endpoint, {
        file_key: fileKey,
        upload_id: uploadId,
        part_number: partNumber,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get part upload URL",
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
    contentType,
    folderId = null,
    storageType = "personal",
  ) => {
    try {
      let endpoint = "/files/multipart/complete/";
      if (storageType === "organization") {
        endpoint = "/organization/files/multipart/complete/";
      } else if (storageType === "family") {
        endpoint = "/family/files/multipart/complete/";
      }

      const response = await api.post(endpoint, {
        file_name: fileName,
        file_key: fileKey,
        upload_id: uploadId,
        parts: parts,
        file_size: fileSize,
        content_type: contentType,
        folder_id: folderId,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to complete multipart upload",
        }
      );
    }
  },

  abortMultipartUpload: async (fileKey, uploadId, storageType = "personal") => {
    try {
      let endpoint = "/files/multipart/abort/";
      if (storageType === "organization") {
        endpoint = "/organization/files/multipart/abort/";
      } else if (storageType === "family") {
        endpoint = "/family/files/multipart/abort/";
      }

      const response = await api.post(endpoint, {
        file_key: fileKey,
        upload_id: uploadId,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to abort multipart upload",
        }
      );
    }
  },

  /**
   * Upload a file directly to storage (like Google Drive)
   * Uses presigned URLs for fast, direct uploads that bypass the backend
   * Automatically switches to multipart for large files (>= 500MB)
   * Shows notification for very large files (>= 2GB)
   */
  uploadFileDirect: async (
    file,
    folderId = null,
    onProgress = null,
    abortSignal = null,
    onLargeFileNotification = null,
    onDuplicateCheck = null,
    newName = null,
    storageType = "personal",
    encryptionOptions = { enabled: true, scope: null },
  ) => {
    // Optimized thresholds for large file support
    const MULTIPART_THRESHOLD = 500 * 1024 * 1024; // 500MB - use multipart for better reliability
    const LARGE_FILE_THRESHOLD = 2 * 1024 * 1024 * 1024; // 2GB - show user notification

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

    const user = authService.getStoredUser();
    const userId = user?.id || user?.email || "anon";
    const encryptionScope =
      encryptionOptions?.scope ||
      `file:${storageType}:${folderId || "root"}:${userId}`;

    let fileToUpload = file;
    let encryptionMeta = null;

    if (encryptionOptions?.enabled) {
      const encrypted = await e2eCrypto.encryptFile(encryptionScope, file);
      fileToUpload = encrypted.encryptedFile;
      encryptionMeta = encrypted.metadata;
    }

    if (fileToUpload.size >= MULTIPART_THRESHOLD) {
      console.log(
        "FileService: Starting MULTIPART upload for large file:",
        fileToUpload.name,
        `(${(fileToUpload.size / (1024 * 1024)).toFixed(2)} MB)`,
      );

      return await uploadMultipart(fileToUpload, {
        initiateFn: (name, type) =>
          fileService.initiateMultipartUpload(name, type, fileToUpload.size, storageType),
        getPartUrlFn: (key, id, num) =>
          fileService.getMultipartPartUrl(key, id, num, storageType),
        completeFn: (name, key, id, parts, size, type) =>
          fileService.completeMultipartUpload(
            newName || name,
            key,
            id,
            parts,
            size,
            type,
            folderId,
            storageType,
          ),
        abortFn: (key, id) =>
          fileService.abortMultipartUpload(key, id, storageType),
        onProgress,
        abortSignal,
      });
    }

    try {
      console.log(
        "FileService: Starting DIRECT upload for file:",
        fileToUpload.name,
        "size:",
        fileToUpload.size,
      );

      let presignedResult;
      try {
        presignedResult = await fileService.getPresignedUploadUrl(
          newName || file.name,
          fileToUpload.type || "application/octet-stream",
          fileToUpload.size,
          folderId,
          storageType,
          encryptionMeta,
        );
      } catch (error) {
        // Handle duplicate file error if callback provided
        if (
          error.code === "duplicate_file" &&
          onDuplicateCheck &&
          typeof onDuplicateCheck === "function"
        ) {
          const newName = await onDuplicateCheck(file.name);
          if (newName && newName !== file.name) {
            // Create a new File object with the new name
            // Note: We can't actually rename a File object easily,
            // but we can pass the new name to the backend
            return await fileService.uploadFileDirect(
              file, // Keep same file object
              folderId,
              onProgress,
              abortSignal,
              onLargeFileNotification,
              onDuplicateCheck,
              newName, // Pass new name as an optional override
              storageType,
            );
          } else {
            return {
              success: false,
              cancelled: true,
              message: "Upload cancelled by user",
            };
          }
        }
        throw error;
      }

      if (!presignedResult.success) {
        throw new Error(presignedResult.message || "Failed to get upload URL");
      }

      console.log(
        "FileService: Got presigned URL, uploading directly to storage...",
      );

      // Step 2: Upload directly to storage using presigned URL
      // Using XMLHttpRequest for better progress tracking and abort support
      const uploadResult = await new Promise((resolve, reject) => {
        let isCancelled = false;

        const xhr = new XMLHttpRequest();

        // Remove strict timeout to allow slower connections to finish uploading.
        // The user can still cancel via the AbortController if it hangs.
        xhr.timeout = 0;

        // Handle abort signal
        if (abortSignal) {
          abortSignal.addEventListener("abort", () => {
            isCancelled = true;
            xhr.abort();
          });
        }

        // Track upload progress
        xhr.upload.addEventListener("progress", (event) => {
          if (event.lengthComputable && onProgress) {
            const percentComplete = Math.round(
              (event.loaded / event.total) * 100,
            );
            onProgress(percentComplete);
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
          reject(new Error("Upload timeout exceeded"));
        });

        xhr.addEventListener("abort", () => {
          if (isCancelled) {
            // Don't reject if cancelled - resolve with cancelled status
            resolve({ success: false, cancelled: true });
          } else {
            reject(new Error("Upload was aborted"));
          }
        });

        xhr.open("PUT", presignedResult.upload_url);
        xhr.setRequestHeader(
          "Content-Type",
          fileToUpload.type || "application/octet-stream",
        );
        xhr.send(fileToUpload);
      });

      // Handle cancelled upload
      if (uploadResult.cancelled) {
        return { success: false, cancelled: true };
      }

      if (!uploadResult.success) {
        throw new Error("Direct upload to storage failed");
      }

      console.log(
        "FileService: Direct upload complete, confirming with backend...",
      );

      // Step 3: Confirm upload with backend to create file record
      const confirmResult = await fileService.confirmDirectUpload(
        {
          file_name: newName || file.name,
          file_key: presignedResult.file_key,
          file_url: presignedResult.file_url,
          file_size: fileToUpload.size,
          content_type: fileToUpload.type || "application/octet-stream",
          folder_id: folderId,
          ...encryptionMeta,
        },
        storageType,
      );

      console.log("FileService: Upload confirmed:", confirmResult);
      return confirmResult;
    } catch (error) {
      console.error("Direct upload error:", error);
      // If error is already a plain data object (e.g. from confirmDirectUpload throw),
      // re-throw it directly so callers receive the full payload (including malware_detected).
      if (
        error &&
        typeof error === "object" &&
        !error.response &&
        (error.malware_detected || error.code || error.success === false)
      ) {
        throw error;
      }
      throw (
        error.response?.data || {
          success: false,
          message: error.message || "Direct upload failed",
        }
      );
    }
  },

  /**
   * Upload a file with progress tracking (legacy method - goes through backend)
   * Use uploadFileDirect for faster uploads
   */
  uploadFile: async (file, folderId = null, onProgress = null) => {
    try {
      console.log(
        "FileService: Starting upload for file:",
        file.name,
        "folderId:",
        folderId,
      );

      const formData = new FormData();
      formData.append("file", file);
      if (folderId && folderId !== null && folderId !== undefined) {
        formData.append("folder_id", folderId.toString());
      }

      // Log FormData contents
      for (let [key, value] of formData.entries()) {
        console.log(
          "FormData entry:",
          key,
          value instanceof File ? `File: ${value.name}` : value,
        );
      }

      // Create a new axios instance for file upload to avoid global headers
      const uploadApi = axios.create({
        baseURL: API_BASE_URL,
      });

      // Add token to request
      const token = localStorage.getItem("authToken");
      const config = {
        headers: {
          Authorization: token ? `Token ${token}` : undefined,
          // Don't set Content-Type for FormData - let browser set it
        },
        onUploadProgress: (progressEvent) => {
          if (onProgress) {
            const percentCompleted = Math.round(
              (progressEvent.loaded * 100) / progressEvent.total,
            );
            onProgress(percentCompleted);
          }
        },
      };

      console.log("Making upload request to:", `${API_BASE_URL}/files/`);
      const response = await uploadApi.post("/files/", formData, config);
      console.log("Upload response:", response.data);
      return response.data;
    } catch (error) {
      console.error("Upload error details:", error.response?.data);
      console.error("Upload error status:", error.response?.status);
      console.error("Upload error headers:", error.response?.headers);
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to upload file",
        }
      );
    }
  },

  /**
   * Get upload progress for a specific upload ID
   */
  getUploadProgress: async (uploadId) => {
    try {
      const response = await api.get(`/upload-progress/${uploadId}/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get upload progress",
        }
      );
    }
  },

  /**
   * Update a file
   */
  updateFile: async (fileId, fileData) => {
    try {
      // Convert folder_id to folder for API
      const apiData = { ...fileData };
      if (apiData.folder_id !== undefined) {
        apiData.folder = apiData.folder_id;
        delete apiData.folder_id;
      }
      const response = await api.patch(`/files/${fileId}/`, apiData);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update file",
        }
      );
    }
  },

  /**
   * Rename a file
   */
  renameFile: async (fileId, newName) => {
    try {
      const response = await api.patch(`/files/${fileId}/rename/`, {
        name: newName,
      });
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
   * Delete a file
   */
  deleteFile: async (fileId) => {
    try {
      const response = await api.delete(`/files/${fileId}/`);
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
   * Move a file to trash (soft delete)
   */
  moveToTrash: async (file_ids) => {
    try {
      const response = await api.post(`/files/trash/`, {
        file_ids: file_ids,
      });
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
   * Toggle a file starred
   */
  toggleStarred: async (fileId) => {
    try {
      const response = await api.post(`/files/${fileId}/starred/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to toggle starred file",
        }
      );
    }
  },

  /**
   * Restore a file from trash
   */
  restoreFromTrash: async (file_ids) => {
    try {
      const response = await api.post(`/files/restore/`, {
        file_ids: file_ids,
      });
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
   * Move a folders to trash (soft delete)
   */
  moveFoldersToTrash: async (folder_ids) => {
    try {
      const response = await api.post(`/folders/trash/`, {
        folder_ids: folder_ids,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to move folders to trash",
        }
      );
    }
  },

  /**
   * Permanently delete a folders from trash
   */
  permanentlyDeleteFolders: async (folder_ids) => {
    try {
      console.log(folder_ids, "folder_ids");
      const response = await api.delete(`/folders/permanent-delete/`, {
        data: {
          folder_ids: folder_ids,
        },
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to permanently delete folders",
        }
      );
    }
  },

  /**
   * Get all trashed files
   */
  getTrashedFolders: async (limit = null, page = null, light = false) => {
    try {
      const params = {};
      if (limit) params.limit = limit;
      if (page) params.page = page;
      if (light) params.light = "true";
      const response = await api.get("/folders/get-trash/", { params });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch trashed folders",
        }
      );
    }
  },

  /**
   * Restore a folders from trash
   */
  restoreFoldersFromTrash: async (folder_ids) => {
    try {
      const response = await api.post(`/folders/restore/`, {
        folder_ids: folder_ids,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to restore folders",
        }
      );
    }
  },

  /**
   * Permanently delete a file from trash
   */
  permanentlyDelete: async (file_ids) => {
    try {
      const response = await api.delete(`/files/permanent-delete/`, {
        data: {
          file_ids: file_ids,
        },
      });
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
   * Get all trashed files
   */
  getTrashedFiles: async (limit = null, page = null, light = false) => {
    try {
      const params = {};
      if (limit) params.limit = limit;
      if (page) params.page = page;
      if (light) params.light = "true";
      const response = await api.get("/files/get-trash/", { params });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch trashed files",
        }
      );
    }
  },

  /**
   * Get all starrred files
   */
  getStarredFiles: async () => {
    try {
      const response = await api.get("/files/starred/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch starrred files",
        }
      );
    }
  },

  /**
   * Get recently uploaded files
   */
  getRecentFiles: async () => {
    try {
      const response = await api.get("/files/recent/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to fetch recent files",
        }
      );
    }
  },

  /**
   * Empty all files from trash
   */
  emptyTrash: async () => {
    try {
      const response = await api.delete("/files/trash/empty/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to empty files trash",
        }
      );
    }
  },

  /**
   * Empty all files from trash
   */
  emptyFolderTrash: async () => {
    try {
      const response = await api.delete("/folders/trash/empty/");
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to empty folders trash",
        }
      );
    }
  },

  /**
   * Get download URL for a file (triggers browser download)
   */
  getDownloadUrl: async (fileId) => {
    try {
      const response = await api.get(`/files/${fileId}/download/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get download URL",
        }
      );
    }
  },

  /**
   * Download a file - gets the download URL and triggers browser download
   */
  /**
   * Download and decrypt an E2E encrypted file
   */
  downloadEncryptedFile: async (file) => {
    try {
      console.log("FileService: Starting E2E download and decryption for:", file.name);

      const user = authService.getStoredUser();
      let aesKey = null;

      // 1. Get the AES session key
      // Case A: Owner — first try discoverKey (uses encryption_key_id fingerprint for exact match),
      //         then fall back to scope-based derivation.
      if (!file.shared_by || file.shared_by.email === user?.email) {
        console.log("FileService: Owner detected, resolving key...");

        // Try exact key discovery via encryption_key_id fingerprint
        if (file.encryption_key_id) {
          console.log("FileService: Attempting discoverKey with encryption_key_id:", file.encryption_key_id);
          try {
            aesKey = await e2eCrypto.discoverKey(file, user);
            if (aesKey) {
              console.log("FileService: discoverKey matched a scope successfully.");
            }
          } catch (err) {
            console.warn("FileService: discoverKey threw an error:", err);
            aesKey = null;
          }
        }

        // Fallback: derive from the expected complex scope
        if (!aesKey) {
          const userId = user?.id || user?.email || "anon";
          const storageType = file.organization ? "organization" : file.family ? "family" : "personal";
          const folderId = file.folder_id != null ? String(file.folder_id)
            : file.folder != null ? String(file.folder)
            : "root";
          const complexScope = `file:${storageType}:${folderId}:${userId}`;
          console.log("FileService: Falling back to complex scope:", complexScope);
          try {
            aesKey = await e2eCrypto.deriveAesKey(complexScope);
          } catch (err) {
            console.warn("FileService: Complex scope failed, falling back to 'personal'");
            aesKey = await e2eCrypto.deriveAesKey("personal");
          }
        }
      }
      // Case B: Recipient — decrypt the received FileShareKey
      else if (file.received_keys && file.received_keys.length > 0) {
        console.log("FileService: Recipient detected, decrypting received session key...");
        const myKeyEntry = file.received_keys.find(
          rk => rk.user === user?.id || rk.user_email === user?.email
        );
        if (!myKeyEntry) {
          throw new Error("No encrypted session key found for your user");
        }
        aesKey = await e2eCrypto.decryptSessionKey(myKeyEntry.encrypted_key);
      } else {
        throw new Error("Encryption key not available for this file");
      }

      // 2. Fetch the encrypted file content.
      //    - Personal files: use the original /files/${id}/download/ endpoint which returns
      //      a presigned URL from Contabo storage (fetched directly — no backend overhead).
      //      This preserves the existing working behavior for personal files.
      //    - Org/Family files: use file.download_url (set by the serializer to proxy_download
      //      e.g. /files/download/org/56/) because the personal endpoint only handles File objects.
      //      The proxy_download endpoint supports ?token= query-param authentication.
      let downloadUrl;
      if (!file.organization && !file.family) {
        // Personal file — original working flow: get presigned URL from backend, fetch directly
        console.log("FileService: Personal file — fetching via presigned URL endpoint.");
        const resp = await api.get(`/files/${file.id}/download/`);
        if (!resp.data.success || !resp.data.download_url) {
          throw new Error("Failed to get download URL from server");
        }
        downloadUrl = resp.data.download_url; // presigned URL, no auth header needed
      } else {
        // Org or Family file — use the pre-built proxy URL from the serializer
        console.log("FileService: Org/Family file — fetching via proxy_download endpoint.");
        downloadUrl = file.download_url;
        if (!downloadUrl) {
          throw new Error("Download URL not available for this org/family file");
        }
        // Append auth token for the backend proxy_download streaming endpoint
        const token = typeof window !== "undefined" ? localStorage.getItem("authToken") : null;
        if (token) {
          const sep = downloadUrl.includes("?") ? "&" : "?";
          downloadUrl = `${downloadUrl}${sep}token=${token}`;
        }
      }

      console.log("FileService: Fetching encrypted file content...");
      const fileResponse = await axios.get(downloadUrl, {
        responseType: 'arraybuffer'
      });

      // 3. Decrypt the content — with fallback chain for legacy-encrypted files
      let decryptedBuffer;
      try {
        decryptedBuffer = await e2eCrypto.decryptFileWithKey(aesKey, fileResponse.data);
      } catch (err) {
        if (!file.shared_by || file.shared_by.email === user?.email) {
          console.log("FileService: Decryption failed with primary key, trying 'personal' fallback...");
          const legacyKey = await e2eCrypto.deriveAesKey("personal");
          try {
            decryptedBuffer = await e2eCrypto.decryptFileWithKey(legacyKey, fileResponse.data);
            console.log("FileService: Success with 'personal' fallback!");
          } catch (retryErr) {
            console.log("FileService: Trying literal user-string fallback...");
            try {
              const userString = localStorage.getItem("user") || "anon";
              const storageType = file.organization ? "organization" : file.family ? "family" : "personal";
              const folderId = file.folder_id != null ? String(file.folder_id)
                : file.folder != null ? String(file.folder)
                : "root";
              const literalScope = `file:${storageType}:${folderId}:${userString}`;
              const literalKey = await e2eCrypto.deriveAesKey(literalScope);
              decryptedBuffer = await e2eCrypto.decryptFileWithKey(literalKey, fileResponse.data);
              console.log("FileService: Success with literal user-string fallback!");
            } catch (literalErr) {
              console.error("FileService: All decryption attempts failed.");
              throw new Error("Decryption failed. The file might have been encrypted on a different device or with a different key.");
            }
          }
        } else {
          throw err;
        }
      }

      // 4. Trigger download of the decrypted content
      const blob = new Blob([decryptedBuffer], { type: file.file_type || 'application/octet-stream' });
      const blobUrl = window.URL.createObjectURL(blob);
      const link = document.createElement('a');
      link.href = blobUrl;
      const finalName = file.name.endsWith('.enc') ? file.name.slice(0, -4) : file.name;
      link.setAttribute('download', finalName);
      document.body.appendChild(link);
      link.click();
      setTimeout(() => {
        document.body.removeChild(link);
        window.URL.revokeObjectURL(blobUrl);
      }, 200);

      return { success: true };
    } catch (error) {
      console.error("FileService: E2E Download failed:", error);
      throw error;
    }
  },

  downloadFile: async (fileId, fileName) => {
    try {
      const response = await api.get(`/files/${fileId}/download/`);
      if (response.data.success && response.data.download_url) {
        // Create a temporary link and trigger download
        const link = document.createElement("a");
        link.href = response.data.download_url;
        link.download = fileName || response.data.file_name;
        link.style.display = "none";
        document.body.appendChild(link);
        link.click();
        setTimeout(() => document.body.removeChild(link), 200);
        return { success: true };
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to download file",
        }
      );
    }
  },

  // ============================================
  // FILE SHARING
  // ============================================

  /**
   * Search for users to share files with
   */
  searchUsers: async (query) => {
    try {
      const response = await api.get(
        `/users/search/?q=${encodeURIComponent(query)}`,
      );
      return response.data;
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
   * Share a file with users or create shareable link
   */
  shareFile: async (
    fileId,
    shareType = "private",
    userIds = [],
    comment = "",
    sharePassword = "",
    passwordHint = "",
    shareEncryptionKey = "",
    encryptedKeys = {},
  ) => {
    try {
      const response = await api.post(`/files/${fileId}/share/`, {
        share_type: shareType,
        user_ids: userIds,
        comment,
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
   * Get sharing info for a file
   */
  getFileShareInfo: async (fileId) => {
    try {
      const response = await api.get(`/files/${fileId}/share/info/`);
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
   * Update sharing settings for a file
   */
  updateShare: async (fileId, shareType) => {
    try {
      const response = await api.put(`/files/${fileId}/share/update/`, {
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
  removeShare: async (fileId) => {
    try {
      const response = await api.delete(`/files/${fileId}/share/remove/`);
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
  removeUserFromShare: async (fileId, userId) => {
    try {
      const response = await api.delete(
        `/files/${fileId}/share/remove-user/${userId}/`,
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
   * Get files shared with the current user
   */
  getFilesSharedWithMe: async () => {
    try {
      const response = await api.get("/files/shared-with-me/");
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
   * Get files the current user has shared
   */
  getMySharedFiles: async () => {
    try {
      const response = await api.get("/files/my-shared/");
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

  /**
   * Get shared file by share key (public endpoint)
   */
  getSharedFileByKey: async (shareKey) => {
    try {
      const response = await api.get(`/share/${shareKey}/`);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to get shared file",
        }
      );
    }
  },

  /**
   * Add a comment to a file
   */
  addFileComment: async (fileId, comment) => {
    try {
      const response = await api.patch(`/files/${fileId}/comment/`, {
        comment: comment,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to add comment to file",
        }
      );
    }
  },
};
