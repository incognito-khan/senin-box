"use client";

import React, { createContext, useContext, useState, useEffect } from "react";

const ViewContext = createContext();

export function ViewProvider({ children }) {
  const [viewMode, setViewMode] = useState("grid");

  useEffect(() => {
    // Load persisted view mode on mount
    const savedView = localStorage.getItem("fileViewMode");
    if (savedView) {
      setViewMode(savedView);
    }
  }, []);

  const toggleView = () => {
    setViewMode((prev) => {
      const newMode = prev === "grid" ? "list" : "grid";
      localStorage.setItem("fileViewMode", newMode);
      return newMode;
    });
  };

  const setView = (mode) => {
    if (mode === "grid" || mode === "list") {
      setViewMode(mode);
      localStorage.setItem("fileViewMode", mode);
    }
  };

  return (
    <ViewContext.Provider value={{ viewMode, toggleView, setView }}>
      {children}
    </ViewContext.Provider>
  );
}

export function useView() {
  const context = useContext(ViewContext);
  if (!context) {
    throw new Error("useView must be used within a ViewProvider");
  }
  return context;
}
