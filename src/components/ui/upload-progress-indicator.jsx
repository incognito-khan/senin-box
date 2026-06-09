"use client";

import React, { useState, useEffect, useRef, useCallback } from "react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import {
  cancelUpload,
  clearUploadProgress,
} from "@/store/slices/uploadProgressSlice";
import { X, CheckCircle, AlertCircle, ShieldAlert, ShieldCheck, ScanSearch } from "lucide-react";
import { getUploadController } from "@/lib/uploadControllers";
import MalwareWarningAlert from "./malware-warning-alert";

// Inner component that handles the actual progress display
function UploadProgressCircle({
  uploadProgress,
  onCancel,
  location = "bottom_right",
}) {
  const [displayProgress, setDisplayProgress] = useState(0);
  const [isHovered, setIsHovered] = useState(false);
  const [isVisible, setIsVisible] = useState(true);
  const [showMalwareDetail, setShowMalwareDetail] = useState(false);
  const animationRef = useRef(null);

  // Smooth progress animation
  useEffect(() => {
    if (uploadProgress?.progress !== undefined) {
      const animate = () => {
        setDisplayProgress((prev) => {
          const target = uploadProgress.progress;
          const diff = target - prev;
          if (Math.abs(diff) < 0.5) return target;
          return prev + diff * 0.2;
        });
        animationRef.current = requestAnimationFrame(animate);
      };
      animationRef.current = requestAnimationFrame(animate);
      return () => {
        if (animationRef.current) {
          cancelAnimationFrame(animationRef.current);
        }
      };
    }
  }, [uploadProgress?.progress]);

  // Auto-dismiss after 5 seconds on completion
  useEffect(() => {
    if (uploadProgress?.status === "complete") {
      const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(onCancel, 300);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [uploadProgress?.status, onCancel]);

  // Auto-dismiss errors after 5 seconds
  useEffect(() => {
    if (uploadProgress?.status === "error") {
      const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(onCancel, 300);
      }, 5000);
      return () => clearTimeout(timer);
    }
  }, [uploadProgress?.status, onCancel]);

  // Auto-dismiss malware warning after 10 seconds
  useEffect(() => {
    if (uploadProgress?.status === "malware_detected") {
      setShowMalwareDetail(true);
      const timer = setTimeout(() => {
        setIsVisible(false);
        setTimeout(onCancel, 300);
      }, 10000);
      return () => clearTimeout(timer);
    }
  }, [uploadProgress?.status, onCancel]);

  const handleCancel = useCallback(
    (e) => {
      e.stopPropagation();
      setIsVisible(false);
      setTimeout(onCancel, 300);
    },
    [onCancel],
  );

  // Circle progress calculations
  const size = 56;
  const strokeWidth = 4;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset =
    circumference - (displayProgress / 100) * circumference;

  const getStatusColor = () => {
    switch (uploadProgress?.status) {
      case "uploading":
      case "processing":
        return "#3b82f6";
      case "scanning":
        return "#a855f7"; // purple for scanning
      case "complete":
        return "#22c55e";
      case "error":
        return "#ef4444";
      case "malware_detected":
        return "#ef4444";
      default:
        return "#3b82f6";
    }
  };

  const isUploading =
    uploadProgress?.status === "uploading" ||
    uploadProgress?.status === "processing";
  const isScanning = uploadProgress?.status === "scanning";
  const isComplete = uploadProgress?.status === "complete";
  const isError = uploadProgress?.status === "error";
  const isMalware = uploadProgress?.status === "malware_detected";

  const getAnimationClasses = () => {
    const isLeft = location.includes("left");
    if (isVisible) return "opacity-100 translate-x-0";
    return isLeft ? "opacity-0 -translate-x-4" : "opacity-0 translate-x-4";
  };

  // If malware was detected, show the detailed warning card instead of the circle
  if (isMalware && showMalwareDetail) {
    const isLeft = location.includes("left");
    return (
      <div
        className={`
          w-80 transition-all duration-300 ease-out
          ${isVisible ? "opacity-100 translate-x-0" : isLeft ? "opacity-0 -translate-x-4" : "opacity-0 translate-x-4"}
        `}
      >
        <MalwareWarningAlert
          threat={uploadProgress?.threat}
          fileName={uploadProgress?.fileName}
          onClose={() => {
            setIsVisible(false);
            setTimeout(onCancel, 300);
          }}
        />
      </div>
    );
  }

  return (
    <div
      className={`relative transition-all duration-300 ease-out ${getAnimationClasses()}`}
    >
      <style jsx>{`
        @keyframes bounce-subtle {
          0%,
          100% {
            transform: translateY(0);
          }
          50% {
            transform: translateY(-10px);
          }
        }
        @keyframes pulse-scan {
          0%, 100% { opacity: 1; }
          50% { opacity: 0.4; }
        }
        .animate-bounce-subtle {
          animation: bounce-subtle 2s ease-in-out infinite;
        }
        .animate-pulse-scan {
          animation: pulse-scan 1.2s ease-in-out infinite;
        }
      `}</style>
      <div
        className={`relative cursor-pointer group ${isUploading ? "animate-bounce-subtle" : ""}`}
        onMouseEnter={() => setIsHovered(true)}
        onMouseLeave={() => setIsHovered(false)}
        onClick={isUploading ? handleCancel : undefined}
        title={
          isUploading
            ? "Click to cancel upload"
            : isScanning
            ? "Security scan in progress..."
            : isMalware
            ? "Threat detected â€” click for details"
            : uploadProgress?.fileName
        }
      >
        <div className={`w-20 h-20 rounded-full shadow-lg border flex items-center justify-center
          ${isMalware
            ? "bg-red-950 border-red-500/60"
            : isScanning
            ? "bg-purple-950 border-purple-500/50"
            : "bg-white dark:bg-gray-800 border-gray-200 dark:border-gray-700"
          }
        `}>
          <svg
            width={size}
            height={size}
            className="absolute transform -rotate-90"
          >
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke="currentColor"
              strokeWidth={strokeWidth}
              className="text-gray-200 dark:text-gray-700"
            />
            <circle
              cx={size / 2}
              cy={size / 2}
              r={radius}
              fill="none"
              stroke={getStatusColor()}
              strokeWidth={strokeWidth}
              strokeDasharray={circumference}
              strokeDashoffset={isScanning ? 0 : strokeDashoffset}
              strokeLinecap="round"
              className="transition-all duration-150 ease-out"
            />
          </svg>

          <div className="absolute inset-0 flex items-center justify-center">
            {isComplete ? (
              <ShieldCheck size={22} className="text-green-500" />
            ) : isMalware ? (
              <ShieldAlert size={22} className="text-red-400" />
            ) : isError ? (
              <AlertCircle size={20} className="text-red-500" />
            ) : isScanning ? (
              <ScanSearch size={20} className="text-purple-400 animate-pulse-scan" />
            ) : isHovered ? (
              <div className="w-8 h-8 bg-gray-100 dark:bg-gray-700 rounded-full flex items-center justify-center transition-all duration-200">
                <X size={16} className="text-gray-600 dark:text-gray-300" />
              </div>
            ) : (
              <span className="text-xs font-semibold text-gray-700 dark:text-gray-200">
                {Math.round(displayProgress)}%
              </span>
            )}
          </div>
        </div>

        {/* Smart tooltip: show below for top positions, above for bottom positions */}
        {(() => {
          const isTop = location.includes("top");
          const isLeft = location.includes("left");
          const tooltipPosition = isTop
            ? "top-full mt-2" // below the circle when at top of screen
            : "bottom-full mb-2"; // above the circle when at bottom of screen
          const caretPosition = isTop
            ? `-top-1 ${isLeft ? "left-4" : "right-4"}` // caret on top of tooltip
            : `-bottom-1 ${isLeft ? "left-4" : "right-4"}`; // caret on bottom of tooltip
          const tooltipAlign = isLeft ? "left-0" : "right-0";

          return (
            <div
              className={`absolute ${tooltipPosition} ${tooltipAlign} transition-all duration-200 ${
                isHovered
                  ? "opacity-100 translate-y-0"
                  : isTop
                    ? "opacity-0 -translate-y-1 pointer-events-none"
                    : "opacity-0 translate-y-1 pointer-events-none"
              }`}
            >
              <div className={`text-white text-xs px-3 py-2 rounded-lg shadow-lg max-w-[280px] wrap-break-word
                ${isMalware ? "bg-red-900" : isScanning ? "bg-purple-900" : "bg-gray-900 dark:bg-gray-700"}
              `}>
                <p className="truncate font-medium overflow-hidden text-ellipsis whitespace-nowrap">
                  {uploadProgress?.fileName}
                </p>
                <p className="text-gray-400 text-[10px] mt-0.5">
                  {isComplete
                    ? "âœ… Clean â€” upload complete"
                    : isMalware
                    ? "âš ï¸ Threat detected â€” file blocked"
                    : isScanning
                    ? "ðŸ” Scanning for threats..."
                    : isError
                    ? uploadProgress?.message || "Upload failed"
                    : "Uploading..."}
                </p>
              </div>
              <div
                className={`absolute ${caretPosition} w-2 h-2 transform rotate-45
                  ${isMalware ? "bg-red-900" : isScanning ? "bg-purple-900" : "bg-gray-900 dark:bg-gray-700"}
                `}
              />
            </div>
          );
        })()}
      </div>
    </div>
  );
}

export default function UploadProgressIndicator() {
  const dispatch = useAppDispatch();
  const uploads = useAppSelector((state) => state.uploadProgress.uploads);
  const user = useAppSelector((state) => state.auth.user);

  const uploaderLocation = user?.uploader_location || "bottom_right";

  const handleCancel = useCallback(
    (id) => {
      const controller = getUploadController(id);
      controller?.abort(); // âœ… abort here
      dispatch(cancelUpload({ id }));
    },
    [dispatch],
  );

  const handleClear = useCallback(
    (id) => {
      dispatch(cancelUpload({ id }));
    },
    [dispatch],
  );

  if (!uploads || uploads.length === 0) return null;

  const getPositionStyles = () => {
    switch (uploaderLocation) {
      case "top_left":
        return "top-4 left-4";
      case "bottom_left":
        return "bottom-4 left-4";
      case "top_right":
        return "top-4 right-4";
      case "bottom_right":
      default:
        // Sit above the chatbot toggle button (chatbot is at bottom-6 + h-16 = 88px from bottom)
        // bottom-24 = 96px gives an 8px gap above the chatbot button
        return "bottom-24 right-6";
    }
  };

  const positionClass = getPositionStyles();
  // Stack inward from the edge: bottom placements grow up, top placements grow down
  const stackDirection = uploaderLocation.includes("top")
    ? "flex-col"
    : "flex-col-reverse";

  return (
    <div className={`fixed ${positionClass} flex ${stackDirection} gap-3 z-50`}>
      {uploads.map((upload) => (
        <UploadProgressCircle
          key={upload.id}
          uploadProgress={upload}
          location={uploaderLocation}
          onCancel={
            upload.status === "complete" ||
            upload.status === "error" ||
            upload.status === "malware_detected"
              ? () => handleClear(upload.id)
              : () => handleCancel(upload.id)
          }
        />
      ))}
    </div>
  );
}
