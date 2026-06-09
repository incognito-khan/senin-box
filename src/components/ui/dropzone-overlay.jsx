"use client";

import React, { useState, useEffect } from "react";
import { Upload, FilePlus, ShieldCheck } from "lucide-react";

const DropzoneOverlay = ({ onDrop, context = "personal" }) => {
  const [isDragging, setIsDragging] = useState(false);
  const [dragCounter, setDragCounter] = useState(0);

  useEffect(() => {
    const handleDragEnter = (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDragCounter((prev) => prev + 1);
      if (e.dataTransfer.items && e.dataTransfer.items.length > 0) {
        setIsDragging(true);
      }
    };

    const handleDragLeave = (e) => {
      e.preventDefault();
      e.stopPropagation();
      setDragCounter((prev) => prev - 1);
      if (dragCounter - 1 === 0) {
        setIsDragging(false);
      }
    };

    const handleDragOver = (e) => {
      e.preventDefault();
      e.stopPropagation();
    };

    const handleDrop = (e) => {
      e.preventDefault();
      e.stopPropagation();
      setIsDragging(false);
      setDragCounter(0);

      const files = e.dataTransfer.files;
      if (files && files.length > 0) {
        if (onDrop) {
          onDrop(files);
        }
      }
    };

    window.addEventListener("dragenter", handleDragEnter);
    window.addEventListener("dragleave", handleDragLeave);
    window.addEventListener("dragover", handleDragOver);
    window.addEventListener("drop", handleDrop);

    return () => {
      window.removeEventListener("dragenter", handleDragEnter);
      window.removeEventListener("dragleave", handleDragLeave);
      window.removeEventListener("dragover", handleDragOver);
      window.removeEventListener("drop", handleDrop);
    };
  }, [dragCounter, onDrop]);

  if (!isDragging) return null;

  return (
    <div className="fixed inset-0 z-9999 flex items-center justify-center pointer-events-none">
      <div className="absolute inset-0 bg-primary/10 backdrop-blur-xs transition-all duration-300 animate-in fade-in" />
      
      <div className="relative bg-card/90 border-2 border-dashed border-primary rounded-3xl p-12 shadow-2xl scale-in-center animate-in zoom-in-95 duration-200 flex flex-col items-center gap-6 max-w-md w-[90%] text-center">
        <div className="w-24 h-24 bg-primary/20 rounded-full flex items-center justify-center animate-bounce">
          <Upload className="text-primary w-12 h-12" />
        </div>
        
        <div className="space-y-2">
          <h3 className="text-2xl font-bold text-foreground">
            Drop to upload
          </h3>
          <p className="text-muted-foreground text-sm">
            Your files will be uploaded to your <span className="font-semibold text-primary">{context}</span> space
          </p>
        </div>

        <div className="flex items-center gap-4 py-4 px-6 bg-secondary/50 rounded-2xl w-full">
           <ShieldCheck className="text-green-500 w-5 h-5 shrink-0" />
           <p className="text-xs text-left text-muted-foreground">
             Antivirus scanning enabled. Your files are automatically scanned for threats.
           </p>
        </div>

        <div className="flex gap-2">
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-sidebar rounded-full text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
            <FilePlus size={12} />
            Multiple Files
          </div>
          <div className="flex items-center gap-1.5 px-3 py-1.5 bg-sidebar rounded-full text-[10px] font-medium text-muted-foreground uppercase tracking-wider">
            Drag & Drop
          </div>
        </div>
      </div>
    </div>
  );
};

export default DropzoneOverlay;
