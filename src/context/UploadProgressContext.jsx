'use client';

import React, { createContext, useContext, useState } from 'react';

const UploadProgressContext = createContext();

export const UploadProgressProvider = ({ children }) => {
  const [uploadProgress, setUploadProgress] = useState(null);

  const startUpload = (fileName, fileSize) => {
    setUploadProgress({
      fileName,
      fileSize,
      progress: 0,
      status: 'uploading', // uploading | scanning | complete | error | malware_detected
      message: 'Uploading...',
      threat: null,
    });
  };

  const updateProgress = (progress, status = 'uploading', message = null) => {
    setUploadProgress(prev => {
      if (!prev) return null;

      const statusMessages = {
        uploading: 'Uploading...',
        scanning: '🔍 Scanning for threats...',
        processing: 'Processing...',
        complete: 'Upload complete',
        error: 'Upload failed',
        malware_detected: '⚠️ Threat detected — file blocked',
      };

      return {
        ...prev,
        progress,
        status,
        message: message || statusMessages[status] || prev.message,
      };
    });
  };

  const startScanning = () => {
    setUploadProgress(prev =>
      prev
        ? {
            ...prev,
            progress: 100,
            status: 'scanning',
            message: '🔍 Scanning for threats...',
          }
        : null,
    );
  };

  const setMalwareDetected = (threatInfo) => {
    setUploadProgress(prev =>
      prev
        ? {
            ...prev,
            progress: 100,
            status: 'malware_detected',
            message: '⚠️ Threat detected — file blocked',
            threat: threatInfo,
          }
        : null,
    );
    // Keep the malware warning visible for 10 seconds
    setTimeout(() => setUploadProgress(null), 10000);
  };

  const finishUpload = () => {
    setUploadProgress(prev =>
      prev ? { ...prev, status: 'complete', message: '✅ Upload complete', progress: 100 } : null,
    );
    setTimeout(() => setUploadProgress(null), 3000);
  };

  const cancelUpload = () => {
    setUploadProgress(null);
  };

  const setUploadError = (errorMessage = 'Upload failed') => {
    setUploadProgress(prev =>
      prev ? { ...prev, status: 'error', message: errorMessage, progress: 0 } : null,
    );
    setTimeout(() => setUploadProgress(null), 5000);
  };

  return (
    <UploadProgressContext.Provider
      value={{
        uploadProgress,
        startUpload,
        updateProgress,
        startScanning,
        setMalwareDetected,
        finishUpload,
        cancelUpload,
        setUploadError,
      }}
    >
      {children}
    </UploadProgressContext.Provider>
  );
};

export const useUploadProgress = () => {
  const context = useContext(UploadProgressContext);
  if (!context) {
    throw new Error('useUploadProgress must be used within an UploadProgressProvider');
  }
  return context;
};
