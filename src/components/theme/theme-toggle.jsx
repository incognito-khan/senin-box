"use client";

import { useTheme } from "next-themes";
import { Sun, Moon } from "lucide-react";

export default function ThemeToggle() {
  const { theme, setTheme } = useTheme();

  return (
    <button
      onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
      className="p-2 rounded-full bg-secondary cursor-pointer transition-colors"
    >
      {theme === "dark" ? (
        <Sun size={18} className="transition-transform duration-300 scale-100" />
      ) : (
        <Moon size={18} className="transition-transform duration-300 scale-100" />
      )}
    </button>
  );
}
