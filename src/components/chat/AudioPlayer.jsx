"use client";

import { getSignedUrlBatched } from "@/lib/signedUrlBatcher";
import React, { useState, useRef, useEffect, useCallback } from "react";
import { Play, Pause, Clock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import Waveform from "./Waveform";

/**
 * AudioPlayer component for playing voice notes in chat bubbles.
 */
export default function AudioPlayer({
  src,
  duration,
  attachmentKey,
  isOwnMessage,
}) {
  const [isPlaying, setIsPlaying] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [isDragging, setIsDragging] = useState(false);
  const [audioUrl, setAudioUrl] = useState(null);
  const [loading, setLoading] = useState(true);

  const audioRef = useRef(null);
  const progressRef = useRef(null);

  useEffect(() => {
    let isMounted = true;
    const loadAudio = async () => {
      if (!src && !attachmentKey) return;

      try {
        let url = src;
        if (attachmentKey) {
          url = await getSignedUrlBatched(attachmentKey);
        } else if (src && src.includes("contabostorage.com")) {
          const urlParts = src.split("/seninbox/");
          if (urlParts.length > 1) {
            url = await getSignedUrlBatched(urlParts[1]);
          }
        }

        if (isMounted) {
          setAudioUrl(url);
          setLoading(false);
        }
      } catch (err) {
        console.error("Failed to load audio:", err);
        if (isMounted) setLoading(false);
      }
    };

    loadAudio();
    return () => {
      isMounted = false;
    };
  }, [src, attachmentKey]);

  const togglePlay = () => {
    if (!audioRef.current) return;
    if (isPlaying) {
      audioRef.current.pause();
    } else {
      audioRef.current.play();
    }
  };

  const handleTimeUpdate = () => {
    if (audioRef.current && !isDragging) {
      setCurrentTime(audioRef.current.currentTime);
    }
  };

  const handleLoadedMetadata = () => {
    // We already have duration from props, but we can verify here
  };

  const seekTo = (clientX) => {
    if (!progressRef.current || !audioRef.current) return;
    const rect = progressRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(clientX - rect.left, rect.width));
    const seekTime = (x / rect.width) * (audioRef.current.duration || duration);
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
    [isDragging, duration],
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

  const formatTime = (seconds) => {
    const s = Math.floor(seconds || 0);
    const mins = Math.floor(s / 60);
    const secs = s % 60;
    return `${mins}:${secs.toString().padStart(2, "0")}`;
  };

  const progress =
    (currentTime / (audioRef.current?.duration || duration || 1)) * 100;

  return (
    <div
      className={cn(
        "flex items-center gap-3 p-2 rounded-2xl min-w-[200px] max-w-[280px]",
        isOwnMessage ? "bg-button text-white" : "bg-secondary text-foreground",
      )}
    >
      <Button
        variant="ghost"
        size="icon"
        onClick={togglePlay}
        disabled={loading}
        className={cn(
          "rounded-full h-10 w-10 shrink-0",
          isOwnMessage
            ? "hover:bg-white/10 text-white"
            : "hover:bg-black/5 text-foreground",
        )}
      >
        {loading ? (
          <div className="w-4 h-4 border-2 border-current border-t-transparent rounded-full animate-spin" />
        ) : isPlaying ? (
          <Pause className="w-5 h-5 fill-current" />
        ) : (
          <Play className="w-5 h-5 fill-current ml-0.5" />
        )}
      </Button>

      <div className="flex-1 flex flex-col gap-1 pr-2">
        <div
          ref={progressRef}
          onMouseDown={handleMouseDown}
          onTouchStart={handleTouchStart}
          onTouchMove={handleTouchMove}
          onTouchEnd={handleTouchEnd}
          className="h-8 w-full flex items-center cursor-pointer relative group/progress"
        >
          <Waveform
            audioUrl={audioUrl}
            currentTime={currentTime}
            duration={audioRef.current?.duration || duration || 1}
            barColor={
              isOwnMessage ? "rgba(255,255,255,0.4)" : "rgba(0,0,0,0.2)"
            }
            progressColor={isOwnMessage ? "white" : "var(--primary)"}
            className="w-full h-full"
          />

          {/* Playhead Node */}
          <div
            className={cn(
              "absolute top-1/2 -translate-y-1/2 w-3 h-3 rounded-full shadow-md transition-transform duration-100",
              isOwnMessage ? "bg-white" : "bg-button",
              isDragging
                ? "scale-150"
                : "scale-100 opacity-0 group-hover/progress:opacity-100",
            )}
            style={{ left: `calc(${progress}% - 6px)` }}
          />
        </div>
        <div className="flex justify-between items-center text-[10px] font-medium opacity-80">
          <span>{formatTime(currentTime)}</span>
          <div className="flex items-center text-xs gap-1 opacity-70">
            <Clock className="w-3 h-3" />
            <span>{formatTime(duration)}</span>
          </div>
        </div>
      </div>

      {audioUrl && (
        <audio
          ref={audioRef}
          src={audioUrl}
          onTimeUpdate={handleTimeUpdate}
          onLoadedMetadata={handleLoadedMetadata}
          onPlay={() => setIsPlaying(true)}
          onPause={() => setIsPlaying(false)}
          onEnded={() => {
            setIsPlaying(false);
            setCurrentTime(0);
          }}
          className="hidden"
          muted={false}
          width="0"
          height="0"
        />
      )}
    </div>
  );
}

