import { createSlice } from "@reduxjs/toolkit";

const initialState = {
  uploads: [],
};

const uploadProgressSlice = createSlice({
  name: "uploadProgress",
  initialState,
  reducers: {
    startUpload: (state, action) => {
      const { id, fileName, fileSize } = action.payload;

      state.uploads.push({
        id,
        fileName,
        fileSize,
        progress: 0,
        status: "uploading", // uploading | scanning | complete | error | malware_detected
        message: "Uploading...",
        threat: null,
        startedAt: Date.now(),
      });
    },

    updateProgress: (state, action) => {
      const { id, progress, status = "uploading", message } = action.payload;
      const upload = state.uploads.find((u) => u.id === id);
      if (!upload) return;

      const statusMessages = {
        uploading: "Uploading...",
        scanning: "🔍 Scanning for threats...",
        processing: "Processing...",
        complete: "✅ Upload complete",
        error: "Upload failed",
        malware_detected: "⚠️ Threat detected — file blocked",
      };

      upload.progress = progress;
      upload.status = status;
      upload.message = message || statusMessages[status] || upload.message;
    },

    startScanning: (state, action) => {
      const upload = state.uploads.find((u) => u.id === action.payload.id);
      if (!upload) return;
      upload.progress = 100;
      upload.status = "scanning";
      upload.message = "🔍 Scanning for threats...";
    },

    setMalwareDetected: (state, action) => {
      const { id, threat } = action.payload;
      const upload = state.uploads.find((u) => u.id === id);
      if (!upload) return;
      upload.progress = 100;
      upload.status = "malware_detected";
      upload.message = "⚠️ Threat detected — file blocked";
      upload.threat = threat || null;
    },

    finishUpload: (state, action) => {
      const upload = state.uploads.find(
        (u) => u.id === action.payload.id
      );
      if (!upload) return;

      upload.progress = 100;
      upload.status = "complete";
      upload.message = "✅ Upload complete";
    },

    cancelUpload: (state, action) => {
      state.uploads = state.uploads.filter(
        (u) => u.id !== action.payload.id
      );
    },

    setUploadError: (state, action) => {
      const { id, message } = action.payload;
      const upload = state.uploads.find((u) => u.id === id);
      if (!upload) return;

      upload.status = "error";
      upload.message = message || "Upload failed";
    },

    clearCompletedUploads: (state) => {
      state.uploads = state.uploads.filter(
        (u) => u.status !== "complete"
      );
    },
  },
});

export const {
  startUpload,
  updateProgress,
  startScanning,
  setMalwareDetected,
  finishUpload,
  cancelUpload,
  setUploadError,
  clearCompletedUploads,
} = uploadProgressSlice.actions;

export default uploadProgressSlice.reducer;

