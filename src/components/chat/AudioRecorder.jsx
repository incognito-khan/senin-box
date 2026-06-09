"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import { Mic, Square, Send, X, Play, Pause, Trash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Waveform from "./Waveform";

/**
 * AudioRecorder component handles recording voice notes.
 */
export default function AudioRecorder({ onSend, onCancel, autoStart = false }) {
  const [isRecording, setIsRecording] = useState(false);
  const [recordingTime, setRecordingTime] = useState(0);
  const [audioBlob, setAudioBlob] = useState(null);
  const [audioUrl, setAudioUrl] = useState(null);
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);

  const mediaRecorderRef = useRef(null);
  const chunksRef = useRef([]);
  const timerRef = useRef(null);
  const audioRef = useRef(null);
  const isStartingRef = useRef(false);
  const progressRef = useRef(null);

  useEffect(() => {
    if (autoStart && !isStartingRef.current && !isRecording) {
      startRecording();
    }
  }, [autoStart]); // Removed isRecording to prevent re-starting when recording stops

  // Function to format time as M:SS
  const formatTime = (seconds) => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const seekTo = (clientX) => {
    if (!progressRef.current || !audioRef.current) return;
    const rect = progressRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const seekTime =
      (x / rect.width) * (audioRef.current.duration || recordingTime);
    setCurrentTime(seekTime);
    if (!isDragging) {
      audioRef.current.currentTime = seekTime;
    }
  };

  const handleMouseDown = (e) => {
    setIsDragging(true);
    seekTo(e.clientX);
  };

  const handleMouseMove = useCallback(
    (e) => {
      if (isDragging) {
        seekTo(e.clientX);
      }
    },
    [isDragging, recordingTime, currentTime], // Added currentTime for correctness
  );

  const handleMouseUp = useCallback(() => {
    if (isDragging && audioRef.current) {
      audioRef.current.currentTime = currentTime;
      setIsDragging(false);
    }
  }, [isDragging, currentTime]);

  const handleTouchStart = (e) => {
    setIsDragging(true);
    seekTo(e.touches[0].clientX);
  };

  const handleTouchMove = (e) => {
    if (isDragging) {
      seekTo(e.touches[0].clientX);
    }
  };

  const handleTouchEnd = () => {
    if (isDragging && audioRef.current) {
      audioRef.current.currentTime = currentTime;
      setIsDragging(false);
    }
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener("mousemove", handleMouseMove);
      window.addEventListener("mouseup", handleMouseUp);
    } else {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    }
    return () => {
      window.removeEventListener("mousemove", handleMouseMove);
      window.removeEventListener("mouseup", handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  const startRecording = async () => {
    if (isStartingRef.current || isRecording) return;
    isStartingRef.current = true;

    // Clear any existing timer just in case
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      mediaRecorderRef.current = new MediaRecorder(stream);
      chunksRef.current = [];

      mediaRecorderRef.current.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunksRef.current.push(e.data);
        }
      };

      mediaRecorderRef.current.onstop = () => {
        const blob = new Blob(chunksRef.current, { type: "audio/webm" });
        const url = URL.createObjectURL(blob);
        setAudioBlob(blob);
        setAudioUrl(url);
      };

      mediaRecorderRef.current.start();
      setIsRecording(true);
      isStartingRef.current = false;

      // Start timer
      setRecordingTime(0);
      if (timerRef.current) clearInterval(timerRef.current);
      timerRef.current = setInterval(() => {
        setRecordingTime((prev) => prev + 1);
      }, 1000);
    } catch (err) {
      console.error("Failed to start recording:", err);
      isStartingRef.current = false;
      alert("Please allow microphone access to send voice notes.");
      onCancel(); // Close if we can't record
    }
  };

  const stopRecording = () => {
    if (mediaRecorderRef.current && isRecording) {
      mediaRecorderRef.current.stop();
      mediaRecorderRef.current.stream
        .getTracks()
        .forEach((track) => track.stop());
    }
    setIsRecording(false);
    if (timerRef.current) {
      clearInterval(timerRef.current);
      timerRef.current = null;
    }
  };

  const handleSend = () => {
    if (audioBlob) {
      onSend(audioBlob, recordingTime);
      resetRecorder();
    }
  };

  const resetRecorder = () => {
    setAudioBlob(null);
    if (audioUrl) URL.revokeObjectURL(audioUrl);
    setAudioUrl(null);
    setRecordingTime(0);
    setIsPlaying(false);
    setCurrentTime(0);
    if (timerRef.current) clearInterval(timerRef.current);
    timerRef.current = null;
    onCancel(); // Close the voice recorder UI and return to text input
  };

  const togglePlayback = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
    setIsPlaying(!isPlaying);
  };

  useEffect(() => {
    return () => {
      if (timerRef.current) clearInterval(timerRef.current);
      if (audioUrl) URL.revokeObjectURL(audioUrl);

      // Ensure recording is stopped and tracks are released on unmount
      if (
        mediaRecorderRef.current &&
        mediaRecorderRef.current.state === "recording"
      ) {
        mediaRecorderRef.current.stop();
        mediaRecorderRef.current.stream
          .getTracks()
          .forEach((track) => track.stop());
      }
    };
  }, [audioUrl]);

  const progress = (currentTime / (recordingTime || 1)) * 100;

  return (
    <div className="flex items-center gap-2 p-2 bg-secondary/30 rounded-full w-full max-w-md animate-in slide-in-from-bottom-2">
      {!audioBlob ? (
        <>
          <div className="flex-1 flex items-center px-4 gap-3">
            <div
              className={cn(
                "w-3 h-3 rounded-full bg-red-500",
                isRecording && "animate-pulse",
              )}
            />
            <span className="text-sm font-medium font-mono text-foreground">
              {formatTime(recordingTime)}
            </span>
            {isRecording && (
              <span className="text-xs text-muted-foreground animate-pulse">
                Recording...
              </span>
            )}
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={onCancel}
              className="rounded-full hover:bg-red-500/10 text-red-500"
            >
              <Trash className="w-5 h-5" />
            </Button>

            {!isRecording ? (
              <Button
                variant="default"
                size="icon"
                onClick={startRecording}
                className="rounded-full bg-button hover:bg-button/90 text-white"
              >
                <Mic className="w-5 h-5" />
              </Button>
            ) : (
              <Button
                variant="default"
                size="icon"
                onClick={stopRecording}
                className="rounded-full bg-red-500 hover:bg-red-600 text-white"
              >
                <Square className="w-4 h-4" />
              </Button>
            )}
          </div>
        </>
      ) : (
        <>
          <div className="flex-1 flex items-center px-4 gap-3">
            <Button
              variant="ghost"
              size="icon"
              onClick={togglePlayback}
              className="rounded-full h-8 w-8"
            >
              {isPlaying ? (
                <Pause className="w-4 h-4" />
              ) : (
                <Play className="w-4 h-4 fill-current" />
              )}
            </Button>
            <div
              ref={progressRef}
              onMouseDown={handleMouseDown}
              onTouchStart={handleTouchStart}
              onTouchMove={handleTouchMove}
              onTouchEnd={handleTouchEnd}
              className="flex-1 h-8 w-full relative cursor-pointer group/progress"
            >
              <Waveform
                audioUrl={audioUrl}
                currentTime={currentTime}
                duration={recordingTime || 1}
                barColor="rgba(0,0,0,0.2)"
                progressColor="var(--primary)"
                className="w-full h-full"
              />

              {/* Playhead Node */}
              <div
                className={cn(
                  "absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full bg-button shadow-md transition-transform duration-100",
                  isDragging
                    ? "scale-150"
                    : "scale-100 opacity-0 group-hover/progress:opacity-100",
                )}
                style={{ left: `calc(${progress}% - 6px)` }}
              />
            </div>
            <span className="text-xs font-medium font-mono">
              {formatTime(recordingTime)}
            </span>
            <audio
              ref={audioRef}
              src={audioUrl}
              onTimeUpdate={(e) => {
                if (!isDragging) {
                  setCurrentTime(e.target.currentTime);
                }
              }}
              onEnded={() => {
                setIsPlaying(false);
                setCurrentTime(0);
              }}
              className="hidden"
            />
          </div>

          <div className="flex items-center gap-1">
            <Button
              variant="ghost"
              size="icon"
              onClick={resetRecorder}
              className="rounded-full h-10 w-10 hover:bg-red-500/10 text-red-500"
            >
              <X className="w-5 h-5" />
            </Button>
            <Button
              variant="default"
              size="icon"
              onClick={handleSend}
              className="rounded-full bg-button hover:bg-button/90 text-white h-10 w-10"
            >
              <Send className="w-5 h-5" />
            </Button>
          </div>
        </>
      )}
    </div>
  );
}
