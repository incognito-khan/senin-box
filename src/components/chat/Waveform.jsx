"use client";

import React, { useEffect, useRef, useState } from "react";
import { cn } from "@/lib/utils";

/**
 * Waveform component to visualize audio.
 * Renders a sequence of bars representing audio amplitude/frequency.
 */
export default function Waveform({
  audioUrl,
  currentTime = 0,
  duration = 1,
  className,
  barColor = "currentColor",
  progressColor,
  barWidth = 3,
  barGap = 2,
  barRadius = 2,
}) {
  const canvasRef = useRef(null);
  const [waveformBuffer, setWaveformBuffer] = useState([]);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (!audioUrl) return;

    let abortController = new AbortController();
    let audioCtx;

    const generateWaveform = async () => {
      try {
        const response = await fetch(audioUrl, {
          signal: abortController.signal,
          // Attempt to handle CORS if possible, though it depends on server
          mode: "cors",
        });

        if (!response.ok) throw new Error("Failed to fetch audio");

        const arrayBuffer = await response.arrayBuffer();

        // Handle context creation safely
        // Use OfflineAudioContext to avoid capturing the hardware output
        const CtxClass =
          window.OfflineAudioContext || window.webkitOfflineAudioContext;
        if (!CtxClass) throw new Error("Web Audio API not supported");

        // Create context with minimal options just for decoding
        audioCtx = new CtxClass(1, 1, 44100);

        // Decode can fail if format is not supported or corrupt
        const audioBuffer = await audioCtx.decodeAudioData(arrayBuffer);

        const rawData = audioBuffer.getChannelData(0);
        const samples = 50; // Number of bars to render
        const blockSize = Math.floor(rawData.length / samples);
        const filteredData = [];

        for (let i = 0; i < samples; i++) {
          let blockStart = blockSize * i;
          let sum = 0;
          for (let j = 0; j < blockSize; j++) {
            sum += Math.abs(rawData[blockStart + j]);
          }
          filteredData.push(sum / blockSize);
        }

        // Normalize data to 0-1 range
        const maxVal = Math.max(...filteredData);
        const multiplier = maxVal > 0 ? 1 / maxVal : 1;
        setWaveformBuffer(filteredData.map((n) => n * multiplier));
      } catch (err) {
        if (err.name !== "AbortError") {
          console.warn("Waveform generation failed, using fallback:", err);
          setError(true);
          // Generate a fake waveform as fallback so UI still looks okay
          setWaveformBuffer(
            Array.from({ length: 50 }, () => Math.random() * 0.5 + 0.2),
          );
        }
      } finally {
        audioCtx = null;
      }
    };

    generateWaveform();

    return () => {
      abortController.abort();
      // OfflineAudioContext doesn't need/have close() in the same way, but good to nullify
      audioCtx = null;
    };
  }, [audioUrl]);

  // Drawing Loop
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas || waveformBuffer.length === 0) return;

    const ctx = canvas.getContext("2d");
    const width = canvas.width;
    const height = canvas.height;

    // Clear canvas
    ctx.clearRect(0, 0, width, height);

    const bars = waveformBuffer;
    const totalBarWidth = barWidth + barGap;

    // Center the waveform
    const totalContentWidth = bars.length * totalBarWidth - barGap;
    const startX = Math.max(0, (width - totalContentWidth) / 2);

    bars.forEach((val, i) => {
      const barHeight = Math.max(val * height, 4); // Min height 4px
      const x = startX + i * totalBarWidth;
      const y = (height - barHeight) / 2;

      // Determine progress
      // We rely on the parent passing accurate currentTime/duration
      const currentProgress = duration > 0 ? currentTime / duration : 0;
      const barProgress = i / bars.length;

      const isPlayed = barProgress < currentProgress;

      ctx.fillStyle = isPlayed ? progressColor || barColor : barColor;
      ctx.globalAlpha = isPlayed ? 1 : 0.4;

      // Draw rounded bar
      ctx.beginPath();
      if (ctx.roundRect) {
        ctx.roundRect(x, y, barWidth, barHeight, barRadius);
      } else {
        ctx.rect(x, y, barWidth, barHeight);
      }
      ctx.fill();
    });
  }, [
    waveformBuffer,
    currentTime,
    duration,
    barColor,
    progressColor,
    barWidth,
    barGap,
    barRadius,
  ]);

  return (
    <canvas
      ref={canvasRef}
      width={300}
      height={40}
      className={cn("w-full h-full pointer-events-none", className)}
    />
  );
}
