'use client';

import React, { createContext, useContext, useState, useEffect } from 'react';
import { fileService } from '@/lib/fileService';
import { useAuth } from './AuthContext';

const FileContext = createContext();

export const FileProvider = ({ children }) => {
  const [folders, setFolders] = useState([]);
  const [files, setFiles] = useState([]);
  const [loading, setLoading] = useState(false);
  const { isAuthenticated } = useAuth();

  // Fetch initial data
  const fetchData = async () => {
    try {
      setLoading(true);
      const [foldersResult, filesResult] = await Promise.all([
        fileService.getFolders(),
        fileService.getFiles()
      ]);

      if (foldersResult.success) {
        setFolders(foldersResult.folders || []);
      }

      if (filesResult.success) {
        setFiles(filesResult.files || []);
      }
    } catch (err) {
      console.error('Error fetching data:', err);
    } finally {
      setLoading(false);
    }
  };

  // Initialize data on mount or when authentication changes
  useEffect(() => {
    if (isAuthenticated) {
      fetchData();
    } else {
      // Clear data when not authenticated
      setFolders([]);
      setFiles([]);
    }
  }, [isAuthenticated]);

  // Function to add a new file to the state
  const addFile = (newFile) => {
    setFiles(prevFiles => [newFile, ...prevFiles]);
  };

  // Function to add a new folder to the state
  const addFolder = (newFolder) => {
    setFolders(prevFolders => [newFolder, ...prevFolders]);
  };

  // Function to remove a file from the state
  const removeFile = (fileId) => {
    setFiles(prevFiles => prevFiles.filter(file => file.id !== fileId));
  };

  // Function to remove a folder from the state
  const removeFolder = (folderId) => {
    setFolders(prevFolders => prevFolders.filter(folder => folder.id !== folderId));
  };

  // Function to update a folder in the state
  const updateFolder = (folderId, updatedFolder) => {
    setFolders(prevFolders => prevFolders.map(folder =>
      folder.id === folderId ? { ...folder, ...updatedFolder } : folder
    ));
  };

  // Function to update a file in the state
  const updateFile = (fileId, updatedFile) => {
    setFiles(prevFiles => prevFiles.map(file =>
      file.id === fileId ? { ...file, ...updatedFile } : file
    ));
  };

  // Refresh data without setting global loading state
  const refreshData = async () => {
    try {
      const [foldersResult, filesResult] = await Promise.all([
        fileService.getFolders(),
        fileService.getFiles()
      ]);

      if (foldersResult.success) {
        setFolders(foldersResult.folders || []);
      }

      if (filesResult.success) {
        setFiles(filesResult.files || []);
      }
    } catch (err) {
      console.error('Error refreshing data:', err);
    }
  };

  const value = {
    folders,
    files,
    loading,
    addFile,
    addFolder,
    removeFile,
    removeFolder,
    updateFolder,
    updateFile,
    refreshData
  };

  return (
    <FileContext.Provider value={value}>
      {children}
    </FileContext.Provider>
  );
};

export const useFiles = () => {
  const context = useContext(FileContext);
  if (!context) {
    throw new Error('useFiles must be used within a FileProvider');
  }
  return context;
};