"use client";

import React, { useState } from "react";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { Button } from "@/components/ui/button";
import { Smile } from "lucide-react";
import { cn } from "@/lib/utils";

// Common emoji categories
const EMOJI_CATEGORIES = {
  recent: {
    name: "Recent",
    emojis: [],
  },
  smileys: {
    name: "Smileys",
    emojis: [
      "😀",
      "😃",
      "😄",
      "😁",
      "😆",
      "😅",
      "🤣",
      "😂",
      "🙂",
      "😊",
      "😇",
      "🥰",
      "😍",
      "🤩",
      "😘",
      "😗",
      "😚",
      "😙",
      "🥲",
      "😋",
      "😛",
      "😜",
      "🤪",
      "😝",
      "🤑",
      "🤗",
      "🤭",
      "🤫",
      "🤔",
      "🤐",
      "🤨",
      "😐",
      "😑",
      "😶",
      "😏",
      "😒",
      "🙄",
      "😬",
      "🤥",
      "😌",
      "😔",
      "😪",
      "🤤",
      "😴",
      "😷",
      "🤒",
      "🤕",
      "🤢",
      "🤮",
      "🤧",
      "🥵",
      "🥶",
      "🥴",
      "😵",
      "🤯",
      "🤠",
      "🥳",
      "🥸",
      "😎",
      "🤓",
      "🧐",
      "😕",
      "😟",
      "🙁",
      "☹️",
      "😮",
      "😯",
      "😲",
      "😳",
      "🥺",
      "😦",
      "😧",
      "😨",
      "😰",
      "😥",
      "😢",
      "😭",
      "😱",
      "😖",
      "😣",
      "😞",
      "😓",
      "😩",
      "😫",
      "🥱",
      "😤",
      "😡",
      "😠",
    ],
  },
  gestures: {
    name: "Gestures",
    emojis: [
      "👍",
      "👎",
      "👌",
      "🤌",
      "🤏",
      "✌️",
      "🤞",
      "🤟",
      "🤘",
      "🤙",
      "👈",
      "👉",
      "👆",
      "🖕",
      "👇",
      "☝️",
      "👋",
      "🤚",
      "🖐️",
      "✋",
      "🖖",
      "👏",
      "🙌",
      "👐",
      "🤲",
      "🤝",
      "🙏",
      "✍️",
      "💪",
      "🦾",
      "🦿",
      "🦵",
      "🦶",
      "👂",
      "🦻",
      "👃",
      "🧠",
      "🫀",
      "🫁",
      "🦷",
      "🦴",
      "👀",
      "👁️",
      "👅",
      "👄",
      "💋",
      "🩸",
    ],
  },
  hearts: {
    name: "Hearts",
    emojis: [
      "❤️",
      "🧡",
      "💛",
      "💚",
      "💙",
      "💜",
      "🖤",
      "🤍",
      "🤎",
      "💔",
      "❣️",
      "💕",
      "💞",
      "💓",
      "💗",
      "💖",
      "💘",
      "💝",
      "💟",
      "♥️",
      "🩷",
      "🩵",
      "🩶",
    ],
  },
  objects: {
    name: "Objects",
    emojis: [
      "💼",
      "📁",
      "📂",
      "📝",
      "✏️",
      "📌",
      "📎",
      "🔗",
      "📚",
      "📖",
      "🔖",
      "🏷️",
      "💰",
      "💵",
      "💴",
      "💶",
      "💷",
      "💳",
      "🧾",
      "💎",
      "⚖️",
      "🔧",
      "🔨",
      "⚒️",
      "🛠️",
      "⛏️",
      "🔩",
      "⚙️",
      "🧱",
      "⛓️",
      "🧲",
      "🔫",
      "💣",
      "🧨",
      "🪓",
      "🔪",
      "🗡️",
      "⚔️",
      "🛡️",
      "🚬",
      "⚰️",
      "🪦",
      "⚱️",
      "🏺",
      "🔮",
      "📿",
      "🧿",
      "💈",
    ],
  },
  symbols: {
    name: "Symbols",
    emojis: [
      "✅",
      "❌",
      "❓",
      "❗",
      "💯",
      "🔥",
      "✨",
      "⭐",
      "🌟",
      "💫",
      "💥",
      "💢",
      "💦",
      "💨",
      "🕳️",
      "💬",
      "👁️‍🗨️",
      "🗨️",
      "🗯️",
      "💭",
      "💤",
      "🔔",
      "🔕",
      "🎵",
      "🎶",
      "🏧",
      "🚮",
      "🚰",
      "♿",
      "🚹",
      "🚺",
      "🚻",
      "🚼",
      "🚾",
      "⚠️",
      "🚸",
      "⛔",
      "🚫",
      "🚳",
      "🚭",
      "🚯",
      "🚱",
      "🚷",
      "📵",
      "🔞",
      "☢️",
      "☣️",
    ],
  },
};

function EmojiPicker({ onSelect, className, isEmbedded = false }) {
  const [activeCategory, setActiveCategory] = useState("smileys");
  const [recentEmojis, setRecentEmojis] = useState(() => {
    if (typeof window !== "undefined") {
      const stored = localStorage.getItem("recentEmojis");
      return stored ? JSON.parse(stored) : [];
    }
    return [];
  });

  const handleSelect = (emoji) => {
    onSelect(emoji);

    // Update recent emojis
    const updated = [emoji, ...recentEmojis.filter((e) => e !== emoji)].slice(
      0,
      24,
    );
    setRecentEmojis(updated);
    if (typeof window !== "undefined") {
      localStorage.setItem("recentEmojis", JSON.stringify(updated));
    }
  };

  const categories = {
    ...EMOJI_CATEGORIES,
    recent: { ...EMOJI_CATEGORIES.recent, emojis: recentEmojis },
  };

  const pickerContent = (
    <div
      className={cn(
        "bg-card",
        isEmbedded
          ? ""
          : "w-80 border border-border rounded-xl shadow-xl overflow-hidden",
      )}
    >
      {/* Category Tabs */}
      <div
        className="flex border-b border-border overflow-x-auto scrollbar-hide bg-muted/30"
        onWheel={(e) => {
          e.currentTarget.scrollLeft += e.deltaY;
        }}
      >
        {Object.entries(categories).map(([key, category]) => (
          <button
            key={key}
            onClick={() => setActiveCategory(key)}
            className={cn(
              "flex-1 min-w-fit px-3 py-2 text-[10px] uppercase font-bold tracking-wider whitespace-nowrap transition-colors",
              activeCategory === key
                ? "text-button border-b-2 border-button bg-button/5"
                : "text-muted-foreground hover:text-foreground hover:bg-muted/50",
            )}
          >
            {category.name}
          </button>
        ))}
      </div>

      {/* Emoji Grid */}
      <div className="p-2 h-48 overflow-y-auto custom-scrollbar">
        {categories[activeCategory].emojis.length === 0 ? (
          <div className="flex items-center justify-center h-full text-muted-foreground text-xs italic">
            {activeCategory === "recent"
              ? "No recent emojis"
              : "No emojis found"}
          </div>
        ) : (
          <div className="grid grid-cols-8 gap-1">
            {categories[activeCategory].emojis.map((emoji, index) => (
              <button
                key={`${emoji}-${index}`}
                onClick={() => handleSelect(emoji)}
                className="p-1.5 hover:bg-button/10 hover:scale-120 rounded-md text-xl transition-all duration-200"
              >
                {emoji}
              </button>
            ))}
          </div>
        )}
      </div>
    </div>
  );

  if (isEmbedded) {
    return pickerContent;
  }

  return (
    <DropdownMenu>
      <DropdownMenuTrigger asChild>
        <Button variant="ghost" size="icon" type="button" className={className}>
          <Smile className="w-5 h-5" />
        </Button>
      </DropdownMenuTrigger>
      <DropdownMenuContent
        className="p-0 border-none bg-transparent shadow-none"
        align="start"
        side="top"
      >
        {pickerContent}
      </DropdownMenuContent>
    </DropdownMenu>
  );
}

export default EmojiPicker;
