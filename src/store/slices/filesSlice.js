import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { fileService } from "@/lib/fileService";

// Async thunks
export const fetchFiles = createAsyncThunk(
  "files/fetchFiles",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { folderId, fileId, password, limit, page, type, light = false } = params;
      const result = await fileService.getFiles(folderId, fileId, password, limit, page, type, null, light);

      if (result.success) {
        return {
          files: result.files || [],
          pagination: result.pagination || null
        };
      }

      return rejectWithValue({ message: "Failed to fetch files" });
    } catch (error) {
      console.error("Error fetching files:", error);
      return rejectWithValue({ message: error.message });
    }
  },
  {
    condition: (params, { getState }) => {
      const { files } = getState();
      
      // Prevent concurrent requests
      if (files.loading) return false;

      // If params are provided (like limit/page/type), we usually want to fetch even if not stale
      if (params && (params.limit || params.page || params.type)) return true;
      
      const isStale =
        !files.filesLastFetched || Date.now() - files.filesLastFetched > 120000;
      if (!isStale) return false;
    },
  },
);

export const fetchFolders = createAsyncThunk(
  "files/fetchFolders",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { showAll = true, parentId, password, limit, page, light = false } = params;
      const result = await fileService.getFolders(showAll, parentId, password, limit, page, light);

      if (result.success) {
        return {
          folders: result.folders || [],
          pagination: result.pagination || null
        };
      }

      return rejectWithValue({ message: "Failed to fetch folders" });
    } catch (error) {
      console.error("Error fetching folders:", error);
      return rejectWithValue({ message: error.message });
    }
  },
  {
    condition: (params, { getState }) => {
      const { files } = getState();
      
      // Prevent concurrent requests
      if (files.loading) return false;

      if (params && (params.limit || params.page)) return true;

      const isStale =
        !files.foldersLastFetched || Date.now() - files.foldersLastFetched > 120000;
      if (!isStale) return false;
    },
  },
);

let isFetchingAllData = false;

export const fetchAllData = createAsyncThunk(
  "files/fetchAllData",
  async (params = {}, { rejectWithValue }) => {
    isFetchingAllData = true;
    try {
      const { foldersLimit, filesLimit, foldersPage, filesPage } = params;
      
      // Optimized single-call retrieval for dashboard
      if (filesLimit) {
        const [foldersResult, filesResult] = await Promise.all([
          fileService.getFolders(true, null, null, foldersLimit, foldersPage),
          fileService.getFiles(null, null, null, null, null, null, true), // dashboard: true
        ]);

        return {
          folders: foldersResult.success ? foldersResult.folders || [] : [],
          files: filesResult.success ? filesResult.files || [] : [],
          foldersPagination: foldersResult.pagination || null,
          filesPagination: filesResult.pagination || null,
        };
      }

      // Default behavior (fetch all)
      const [foldersResult, filesResult] = await Promise.all([
        fileService.getFolders(true, null, null, foldersLimit, foldersPage),
        fileService.getFiles(null, null, null, filesLimit, filesPage),
      ]);

      return {
        folders: foldersResult.success ? foldersResult.folders || [] : [],
        files: filesResult.success ? filesResult.files || [] : [],
        foldersPagination: foldersResult.pagination || null,
        filesPagination: filesResult.pagination || null,
      };
    } finally {
      isFetchingAllData = false;
    }
  },
  {
    condition: (params, { getState }) => {
      const { files } = getState();
      
      // Prevent concurrent requests
      if (files.loading || isFetchingAllData) return false;

      if (params && (params.foldersLimit || params.filesLimit)) return true;

      // Fetch all if either files or folders are stale/missing
      const isStale =
        !files.filesLastFetched || !files.foldersLastFetched || 
        Date.now() - Math.min(files.filesLastFetched || 0, files.foldersLastFetched || 0) > 120000;
      if (!isStale) return false;
    },
  },
);

export const fetchTrashedFiles = createAsyncThunk(
  "files/fetchTrashedFiles",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { limit, page, light = true } = params;
      const result = await fileService.getTrashedFiles(limit, page, light);

      if (result.success) {
        return {
          files: result.files || [],
          pagination: result.pagination || null
        };
      }

      return rejectWithValue({ message: "Failed to fetch trashed files" });
    } catch (error) {
      console.error("Error fetching trashed files:", error);
      return rejectWithValue({ message: error.message });
    }
  },
  {
    condition: (params, { getState }) => {
      const { files } = getState();
      if (params && (params.limit || params.page)) return true;
      if (files.trashedLoading) return false;
      const isStale =
        !files.trashLastFetched || Date.now() - files.trashLastFetched > 300000;
      if (!isStale) return false;
    },
  },
);

export const fetchTrashedFolders = createAsyncThunk(
  "files/fetchTrashedFolders",
  async (params = {}, { rejectWithValue }) => {
    try {
      const { limit, page, light = true } = params;
      const result = await fileService.getTrashedFolders(limit, page, light);

      if (result.success) {
        return {
          folders: result.folders || [],
          pagination: result.pagination || null
        };
      }

      return rejectWithValue({ message: "Failed to fetch trashed folders" });
    } catch (error) {
      console.error("Error fetching trashed folders:", error);
      return rejectWithValue({ message: error.message });
    }
  },
  {
    condition: (params, { getState }) => {
      const { files } = getState();
      if (params && (params.limit || params.page)) return true;
      if (files.trashedLoading) return false;
      const isStale =
        !files.trashLastFetched || Date.now() - files.trashLastFetched > 300000;
      if (!isStale) return false;
    },
  },
);

export const fetchRecentFiles = createAsyncThunk(
  "files/fetchRecentFiles",
  async (_, { rejectWithValue }) => {
    try {
      const result = await fileService.getRecentFiles();

      if (result.success) {
        return result.files || [];
      }

      return rejectWithValue({ message: "Failed to fetch recent files" });
    } catch (error) {
      console.error("Error fetching recent files:", error);
      return rejectWithValue({ message: error.message });
    }
  },
  {
    condition: (force, { getState }) => {
      const { files } = getState();
      if (!force && files.recentLoading) return false;
    },
  },
);

// Initial state
const initialState = {
  folders: [],
  files: [],
  trashedFiles: [],
  trashedFolders: [],
  recentFiles: [],
  loading: false,
  trashedLoading: false,
  recentLoading: false,
  error: null,
  recentLastFetched: null,
  starredLastFetched: null,
  pagination: {
    folders: null,
    files: null,
    trashedFiles: null,
    trashedFolders: null,
  },
};

// Slice
const filesSlice = createSlice({
  name: "files",
  initialState,
  reducers: {
    addFile: (state, action) => {
      console.log(action.payload, "action.payload from add file");
      state.files = [action.payload, ...state.files];
    },
    addFolder: (state, action) => {
      state.folders = [action.payload, ...state.folders];
    },
    removeFile: (state, action) => {
      state.files = state.files.filter((file) => file.id !== action.payload);
    },
    removeFolder: (state, action) => {
      state.folders = state.folders.filter(
        (folder) => folder.id !== action.payload,
      );
    },
    updateFolder: (state, action) => {
      const { folderId, updatedFolder } = action.payload;
      state.folders = state.folders.map((folder) =>
        folder.id === folderId ? { ...folder, ...updatedFolder } : folder,
      );
    },
    updateFile: (state, action) => {
      const { fileId, updatedFile } = action.payload;
      state.files = state.files.map((file) =>
        file.id === fileId ? { ...file, ...updatedFile } : file,
      );
    },
    updateFileName: (state, action) => {
      const { fileId, name } = action.payload;
      const file = state.files.find((f) => f.id === fileId);
      if (file) {
        file.name = name; // SAFE inside reducer (Immer handles immutability)
      }
    },
    updateComment: (state, action) => {
      const { fileId, comment } = action.payload;
      const file = state.files.find((f) => f.id === fileId);
      if (file) {
        file.comment = comment; // SAFE inside reducer (Immer handles immutability)
      }
    },
    // Move file to trash (remove from files list)
    moveFileToTrash: (state, action) => {
      const fileId = action.payload;
      const file = state.files.find((f) => f.id === fileId);
      if (file) {
        state.files = state.files.filter((f) => f.id !== fileId);
        state.trashedFiles = [
          { ...file, is_trashed: true, trashed_at: new Date().toISOString() },
          ...state.trashedFiles,
        ];
      }
    },
    // Move file to trash (remove from files list)
    moveFolderToTrash: (state, action) => {
      const folderId = action.payload;
      const folder = state.folders.find((f) => f.id === folderId);
      if (folder) {
        state.folders = state.folders.filter((f) => f.id !== folderId);
        state.trashedFolders = [
          { ...folder, is_trashed: true, trashed_at: new Date().toISOString() },
          ...state.trashedFolders,
        ];
      }
    },
    moveFileToStarred: (state, action) => {
      const fileId = action.payload;
      const file = state.files.find((f) => f.id === fileId);
      if (file) {
        file.is_starred = !file.is_starred;
      }
    },
    // Restore file from trash
    restoreFileFromTrash: (state, action) => {
      const fileId = action.payload;
      const file = state.trashedFiles.find((f) => f.id === fileId);
      if (file) {
        state.trashedFiles = state.trashedFiles.filter((f) => f.id !== fileId);
        state.files = [
          { ...file, is_trashed: false, trashed_at: null },
          ...state.files,
        ];
      }
    },
    restoreFolderFromTrash: (state, action) => {
      const folderId = action.payload;
      const folder = state.trashedFolders.find((f) => f.id === folderId);
      if (folder) {
        state.trashedFolders = state.trashedFolders.filter(
          (f) => f.id !== folderId,
        );
        state.folders = [
          { ...folder, is_trashed: false, trashed_at: null },
          ...state.folders,
        ];
      }
    },
    // Remove file from trash (permanent delete)
    removeFileFromTrash: (state, action) => {
      state.trashedFiles = state.trashedFiles.filter(
        (file) => file.id !== action.payload,
      );
    },
    // Remove file from trash (permanent delete)
    removeFolderFromTrash: (state, action) => {
      state.trashedFolders = state.trashedFolders.filter(
        (folder) => folder.id !== action.payload,
      );
    },
    // Clear all trashed files
    clearTrashedFiles: (state) => {
      state.trashedFiles = [];
    },
    // Clear all trashed folders
    clearTrashedFolders: (state) => {
      state.trashedFolders = [];
    },
    clearFilesData: (state) => {
      state.folders = [];
      state.files = [];
      state.trashedFiles = [];
      state.recentFiles = [];
    },
  },
  extraReducers: (builder) => {
    builder
      // Fetch all data
      .addCase(fetchAllData.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchAllData.fulfilled, (state, action) => {
        state.folders = action.payload.folders;
        state.files = action.payload.files;
        state.pagination.folders = action.payload.foldersPagination;
        state.pagination.files = action.payload.filesPagination;
        state.loading = false;
        state.error = null;
        state.filesLastFetched = Date.now();
        state.foldersLastFetched = Date.now();
      })
      .addCase(fetchAllData.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || "Failed to fetch data";
      })

      // Fetch files
      .addCase(fetchFiles.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFiles.fulfilled, (state, action) => {
        state.files = action.payload.files;
        state.pagination.files = action.payload.pagination;
        state.loading = false;
        state.error = null;
        state.filesLastFetched = Date.now();
      })
      .addCase(fetchFiles.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || "Failed to fetch files";
      })

      // Fetch folders
      .addCase(fetchFolders.pending, (state) => {
        state.loading = true;
        state.error = null;
      })
      .addCase(fetchFolders.fulfilled, (state, action) => {
        state.folders = action.payload.folders;
        state.pagination.folders = action.payload.pagination;
        state.loading = false;
        state.error = null;
        state.foldersLastFetched = Date.now();
      })
      .addCase(fetchFolders.rejected, (state, action) => {
        state.loading = false;
        state.error = action.payload?.message || "Failed to fetch folders";
      })

      // Fetch trashed files
      .addCase(fetchTrashedFiles.pending, (state) => {
        state.trashedLoading = true;
        state.error = null;
      })
      .addCase(fetchTrashedFiles.fulfilled, (state, action) => {
        state.trashedFiles = action.payload.files;
        state.pagination.trashedFiles = action.payload.pagination;
        state.trashedLoading = false;
        state.error = null;
        state.trashLastFetched = Date.now();
      })
      .addCase(fetchTrashedFiles.rejected, (state, action) => {
        state.trashedLoading = false;
        state.error =
          action.payload?.message || "Failed to fetch trashed files";
      })

      // Fetch trashed folders
      .addCase(fetchTrashedFolders.pending, (state) => {
        state.trashedLoading = true;
        state.error = null;
      })
      .addCase(fetchTrashedFolders.fulfilled, (state, action) => {
        state.trashedFolders = action.payload.folders;
        state.pagination.trashedFolders = action.payload.pagination;
        state.trashedLoading = false;
        state.error = null;
        state.trashLastFetched = Date.now();
      })
      .addCase(fetchTrashedFolders.rejected, (state, action) => {
        state.trashedLoading = false;
        state.error =
          action.payload?.message || "Failed to fetch trashed folders";
      })

      // Fetch recent files
      .addCase(fetchRecentFiles.pending, (state) => {
        state.recentLoading = true;
        state.error = null;
      })
      .addCase(fetchRecentFiles.fulfilled, (state, action) => {
        state.recentFiles = action.payload;
        state.recentLoading = false;
        state.error = null;
        state.recentLastFetched = Date.now();
      })
      .addCase(fetchRecentFiles.rejected, (state, action) => {
        state.recentLoading = false;
        state.error = action.payload?.message || "Failed to fetch recent files";
      });
  },
});

export const {
  addFile,
  addFolder,
  removeFile,
  removeFolder,
  updateFolder,
  updateFile,
  updateComment,
  updateFileName,
  moveFileToTrash,
  moveFileToStarred,
  restoreFileFromTrash,
  removeFileFromTrash,
  clearTrashedFiles,
  clearFilesData,
  moveFolderToTrash,
  restoreFolderFromTrash,
  removeFolderFromTrash,
  clearTrashedFolders,
} = filesSlice.actions;

export default filesSlice.reducer;
