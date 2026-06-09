"use client";

import React, { useState, useRef, useEffect } from "react";
import {
  Play,
  Pause,
  RotateCcw,
  Volume2,
  VolumeX,
  Maximize,
  Minimize,
  Settings,
  X,
  FastForward,
  Rewind,
  Loader2,
} from "lucide-react";

const VideoPlayer = ({ src, title, onClose }) => {
  const [isPlaying, setIsPlaying] = useState(false);
  const [progress, setProgress] = useState(0);
  const [duration, setDuration] = useState(0);
  const [volume, setVolume] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [showControls, setShowControls] = useState(true);
  const [playbackSpeed, setPlaybackSpeed] = useState(1);
  const [isLoading, setIsLoading] = useState(true);
  const [isHoveringControls, setIsHoveringControls] = useState(false);

  const videoRef = useRef(null);
  const playerRef = useRef(null);
  const controlsTimeoutRef = useRef(null);

  useEffect(() => {
    const video = videoRef.current;
    if (!video) return;

    const handleTimeUpdate = () => {
      setProgress((video.currentTime / video.duration) * 100);
    };

    const handleLoadedMetadata = () => {
      setDuration(video.duration);
      setIsLoading(false);
    };

    const handleWaiting = () => setIsLoading(true);
    const handlePlaying = () => setIsLoading(false);

    video.addEventListener("timeupdate", handleTimeUpdate);
    video.addEventListener("loadedmetadata", handleLoadedMetadata);
    video.addEventListener("waiting", handleWaiting);
    video.addEventListener("playing", handlePlaying);

    return () => {
      video.removeEventListener("timeupdate", handleTimeUpdate);
      video.removeEventListener("loadedmetadata", handleLoadedMetadata);
      video.removeEventListener("waiting", handleWaiting);
      video.removeEventListener("playing", handlePlaying);
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e) => {
      if (e.key === " ") {
        e.preventDefault();
        togglePlay();
      } else if (e.key === "ArrowRight") {
        videoRef.current.currentTime += 5;
      } else if (e.key === "ArrowLeft") {
        videoRef.current.currentTime -= 5;
      } else if (e.key === "f") {
        toggleFullscreen();
      } else if (e.key === "m") {
        toggleMute();
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isPlaying, isFullscreen, isMuted]);

  const togglePlay = () => {
    if (videoRef.current.paused) {
      videoRef.current.play();
      setIsPlaying(true);
    } else {
      videoRef.current.pause();
      setIsPlaying(false);
    }
  };

  const handleProgressChange = (e) => {
    const newProgress = parseFloat(e.target.value);
    const newTime = (newProgress / 100) * videoRef.current.duration;
    videoRef.current.currentTime = newTime;
    setProgress(newProgress);
  };

  const handleVolumeChange = (e) => {
    const newVolume = parseFloat(e.target.value);
    videoRef.current.volume = newVolume;
    setVolume(newVolume);
    setIsMuted(newVolume === 0);
  };

  const toggleMute = () => {
    videoRef.current.muted = !isMuted;
    setIsMuted(!isMuted);
  };

  const toggleFullscreen = () => {
    if (!document.fullscreenElement) {
      playerRef.current.requestFullscreen();
      setIsFullscreen(true);
    } else {
      document.exitFullscreen();
      setIsFullscreen(false);
    }
  };

  const formatTime = (timeInSeconds) => {
    const minutes = Math.floor(timeInSeconds / 60);
    const seconds = Math.floor(timeInSeconds % 60);
    return `${minutes}:${seconds < 10 ? "0" : ""}${seconds}`;
  };

  const handleMouseMove = () => {
    setShowControls(true);
    if (controlsTimeoutRef.current) clearTimeout(controlsTimeoutRef.current);
    
    if (!isHoveringControls) {
      controlsTimeoutRef.current = setTimeout(() => {
        if (isPlaying) setShowControls(false);
      }, 3000);
    }
  };

  return (
    <div
      ref={playerRef}
      className={`relative w-full h-full bg-black flex items-center justify-center overflow-hidden group/player ${
        isFullscreen ? "fixed inset-0 z-50" : "rounded-xl shadow-2xl"
      }`}
      onMouseMove={handleMouseMove}
      onMouseLeave={() => isPlaying && setShowControls(false)}
    >
      <video
        ref={videoRef}
        src={src}
        className="max-w-full max-h-full cursor-pointer"
        onClick={togglePlay}
        playsInline
        crossOrigin="anonymous"
      />

      {isLoading && (
        <div className="absolute inset-0 flex items-center justify-center bg-black/20 backdrop-blur-sm z-30">
          <Loader2 className="w-12 h-12 text-blue-500 animate-spin" />
        </div>
      )}

      {/* Overlay controls - top */}
      <div
        className={`absolute top-0 left-0 right-0 p-4 bg-linear-to-b from-black/80 to-transparent transition-opacity duration-300 z-40 flex items-center justify-between ${
          showControls || !isPlaying ? "opacity-100" : "opacity-0 pointer-events-none"
        }`}
      >
        <div className="flex items-center gap-3">
          <h3 className="text-white font-medium text-lg drop-shadow-md truncate max-w-md">
            {title}
          </h3>
        </div>
        <button
          onClick={onClose}
          className="p-2 text-white/80 hover:text-white bg-white/10 hover:bg-white/20 rounded-full backdrop-blur-md transition-all"
        >
          <X size={20} />
        </button>
      </div>

      {/* Play/Pause Large Center Button */}
      <div
        className={`absolute inset-0 flex items-center justify-center pointer-events-none transition-all duration-300 ${
          showControls || !isPlaying ? "opacity-100" : "opacity-0"
        }`}
      >
        <button
          onClick={togglePlay}
          className="p-8 bg-blue-600/30 backdrop-blur-xl rounded-full border border-white/20 text-white transform transition-transform group-hover/player:scale-110 pointer-events-auto hover:bg-blue-600/50"
        >
          {isPlaying ? <Pause size={48} fill="currentColor" /> : <Play size={48} fill="currentColor" />}
        </button>
      </div>

      {/* Bottom Controls */}
      <div
        onMouseEnter={() => setIsHoveringControls(true)}
        onMouseLeave={() => setIsHoveringControls(false)}
        className={`absolute bottom-0 left-0 right-0 p-6 bg-linear-to-t from-black/90 via-black/40 to-transparent transition-all duration-300 z-40 ${
          showControls || !isPlaying ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0 pointer-events-none"
        }`}
      >
        {/* Progress Bar */}
        <div className="relative group/progress mb-6 flex items-center gap-4">
          <span className="text-white text-xs font-mono min-w-[45px]">
            {formatTime(videoRef.current?.currentTime || 0)}
          </span>
          <div className="relative flex-1 h-3 flex items-center">
            <input
              type="range"
              min="0"
              max="100"
              step="0.1"
              value={progress}
              onChange={handleProgressChange}
              className="absolute w-full h-1 bg-white/20 rounded-full appearance-none cursor-pointer outline-none overflow-hidden z-20 group-hover/progress:h-2 transition-all [&::-webkit-slider-thumb]:appearance-none [&::-webkit-slider-thumb]:w-0 [&::-webkit-slider-thumb]:h-0"
              style={{
                background: `linear-gradient(to right, #3b82f6 ${progress}%, rgba(255,255,255,0.2) ${progress}%)`,
              }}
            />
          </div>
          <span className="text-white text-xs font-mono min-w-[45px]">
            {formatTime(duration)}
          </span>
        </div>

        <div className="flex items-center justify-between">
          <div className="flex items-center gap-6">
            <button
              onClick={togglePlay}
              className="text-white transform transition-transform hover:scale-110 hover:text-blue-400"
            >
              {isPlaying ? <Pause size={28} fill="currentColor" /> : <Play size={28} fill="currentColor" />}
            </button>

            <button
              onClick={() => {
                videoRef.current.currentTime -= 10;
              }}
              className="text-white transform transition-transform hover:scale-110 hover:text-blue-400"
              title="Seek backward 10s"
            >
              <Rewind size={24} fill="currentColor" />
            </button>

            <button
              onClick={() => {
                videoRef.current.currentTime += 10;
              }}
              className="text-white transform transition-transform hover:scale-110 hover:text-blue-400"
              title="Seek forward 10s"
            >
              <FastForward size={24} fill="currentColor" />
            </button>

            <div className="flex items-center gap-3 group/volume">
              <button
                onClick={toggleMute}
                className="text-white transform transition-transform hover:scale-110 hover:text-blue-400"
              >
                {isMuted || volume === 0 ? <VolumeX size={24} /> : <Volume2 size={24} />}
              </button>
              <div className="w-0 group-hover/volume:w-24 overflow-hidden transition-all duration-300 h-1 bg-white/20 rounded-full relative">
                 <input
                  type="range"
                  min="0"
                  max="1"
                  step="0.01"
                  value={isMuted ? 0 : volume}
                  onChange={handleVolumeChange}
                  className="absolute w-full h-full appearance-none cursor-pointer outline-none bg-transparent"
                  style={{
                    background: `linear-gradient(to right, #ffffff ${(isMuted ? 0 : volume) * 100}%, rgba(255,255,255,0.2) ${(isMuted ? 0 : volume) * 100}%)`,
                  }}
                />
              </div>
            </div>
          </div>

          <div className="flex items-center gap-6">
            <div className="relative group/speed">
              <button
                className="text-white text-sm font-bold bg-white/10 px-3 py-1 rounded-full backdrop-blur-md hover:bg-white/20 transition-all"
              >
                {playbackSpeed}x
              </button>
              <div className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 p-2 bg-black/80 backdrop-blur-xl border border-white/10 rounded-xl opacity-0 invisible group-hover/speed:opacity-100 group-hover/speed:visible transition-all flex flex-col gap-1 min-w-[80px]">
                {[0.5, 0.75, 1, 1.25, 1.5, 2].map((speed) => (
                  <button
                    key={speed}
                    onClick={() => {
                      videoRef.current.playbackRate = speed;
                      setPlaybackSpeed(speed);
                    }}
                    className={`text-xs p-2 rounded-md transition-colors ${
                      playbackSpeed === speed ? "bg-blue-600 text-white" : "text-white/60 hover:bg-white/10 hover:text-white"
                    }`}
                  >
                    {speed}x
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={toggleFullscreen}
              className="text-white transform transition-transform hover:scale-110 hover:text-blue-400"
            >
              {isFullscreen ? <Minimize size={24} /> : <Maximize size={24} />}
            </button>
          </div>
        </div>
      </div>

      <style jsx>{`
        input[type="range"]::-webkit-slider-thumb {
          -webkit-appearance: none;
          height: 12px;
          width: 12px;
          border-radius: 50%;
          background: #ffffff;
          box-shadow: 0 0 10px rgba(0, 0, 0, 0.5);
          cursor: pointer;
        }
        
        .group/progress:hover input[type="range"]::-webkit-slider-thumb {
          height: 16px;
          width: 16px;
        }
      `}</style>
    </div>
  );
};

export default VideoPlayer;
