"use client";

import React, { useState, useEffect, useRef } from "react";
import { Search, X, Loader2, Gift } from "lucide-react";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";

const GIPHY_API_KEY = process.env.NEXT_PUBLIC_GIPHY_KEY;

export default function GiphyPicker({ onSelect, className }) {
  const [isOpen, setIsOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const [gifs, setGifs] = useState([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState(null);
  const searchTimeoutRef = useRef(null);

  const fetchGifs = async (query = "") => {
    setIsLoading(true);
    setError(null);
    try {
      const endpoint = query
        ? `https://api.giphy.com/v1/gifs/search?api_key=${GIPHY_API_KEY}&q=${encodeURIComponent(
            query,
          )}&limit=20&rating=g`
        : `https://api.giphy.com/v1/gifs/trending?api_key=${GIPHY_API_KEY}&limit=20&rating=g`;

      const response = await fetch(endpoint);
      const data = await response.json();

      if (data.meta.status !== 200) {
        throw new Error(data.meta.msg || "Failed to fetch GIFs");
      }

      setGifs(data.data);
    } catch (err) {
      console.error("Giphy API error:", err);
      setError("Failed to load GIFs. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (isOpen) {
      fetchGifs(searchQuery);
    }
  }, [isOpen]);

  const handleSearchChange = (e) => {
    const query = e.target.value;
    setSearchQuery(query);

    if (searchTimeoutRef.current) {
      clearTimeout(searchTimeoutRef.current);
    }

    searchTimeoutRef.current = setTimeout(() => {
      fetchGifs(query);
    }, 500);
  };

  const handleSelect = (gif) => {
    const gifData = {
      id: gif.id,
      url: gif.images.fixed_height.url,
      preview: gif.images.fixed_height_small.url,
      title: gif.title,
    };
    onSelect(gifData);
    setIsOpen(false);
    setSearchQuery("");
  };

  return (
    <Popover open={isOpen} onOpenChange={setIsOpen}>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="icon"
          className={cn("text-muted-foreground hover:text-button", className)}
          title="Send a GIF"
        >
          <Gift className="w-5 h-5" />
        </Button>
      </PopoverTrigger>
      <PopoverContent
        side="top"
        align="start"
        className="w-80 p-0 border border-border bg-card shadow-xl overflow-hidden"
      >
        <div className="flex flex-col h-96">
          {/* Header/Search */}
          <div className="p-3 border-b border-border space-y-2 bg-secondary/30">
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold">Search GIPHY</span>
              <Button
                variant="ghost"
                size="icon"
                className="h-6 w-6"
                onClick={() => setIsOpen(false)}
              >
                <X className="w-4 h-4" />
              </Button>
            </div>
            <div className="relative">
              <Search className="absolute left-2.5 top-2.5 h-4 w-4 text-muted-foreground" />
              <Input
                placeholder="Search GIFs..."
                className="pl-9 h-9 bg-background"
                value={searchQuery}
                onChange={handleSearchChange}
                autoFocus
              />
            </div>
          </div>

          {/* GIF Grid */}
          <div className="flex-1 overflow-y-auto p-2">
            {isLoading && (
              <div className="flex items-center justify-center h-full">
                <Loader2 className="w-6 h-6 animate-spin text-button" />
              </div>
            )}

            {error && (
              <div className="flex items-center justify-center h-full text-center p-4">
                <p className="text-sm text-destructive">{error}</p>
              </div>
            )}

            {!isLoading && !error && gifs.length === 0 && (
              <div className="flex items-center justify-center h-full text-center p-4">
                <p className="text-sm text-muted-foreground">No GIFs found</p>
              </div>
            )}

            {!isLoading && !error && (
              <div className="grid grid-cols-2 gap-2">
                {gifs.map((gif) => (
                  <button
                    key={gif.id}
                    onClick={() => handleSelect(gif)}
                    className="relative aspect-video overflow-hidden rounded-md bg-secondary hover:ring-2 hover:ring-button transition-all group"
                  >
                    <img
                      src={gif.images.fixed_height_small.url}
                      alt={gif.title}
                      className="w-full h-full object-cover"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-black/20 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>
                ))}
              </div>
            )}
          </div>

          {/* Footer */}
          <div className="p-2 border-t border-border bg-secondary/10 flex justify-center">
            <img
              src="https://raw.githubusercontent.com/Giphy/giphy-js/master/packages/components/static/PoweredByGiphy_HorizontalLight.png"
              alt="Powered by GIPHY"
              className="h-4 opacity-50"
            />
          </div>
        </div>
      </PopoverContent>
    </Popover>
  );
}
