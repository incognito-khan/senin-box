"use client";

import React from "react";
import { useView } from "@/context/ViewContext";
import { LayoutGrid, List } from "lucide-react";
import { Button } from "@/components/ui/button";

export function ViewToggle() {
  const { viewMode, setView } = useView();

  return (
    <div className="flex items-center bg-secondary rounded-lg p-1 border border-border">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setView("grid")}
        className={`h-8 w-8 p-0 rounded-md ${
          viewMode === "grid"
            ? "bg-background shadow-sm text-foreground"
            : "text-muted-foreground hover:bg-transparent hover:text-foreground"
        }`}
        title="Grid View"
      >
        <LayoutGrid size={18} />
      </Button>
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setView("list")}
        className={`h-8 w-8 p-0 rounded-md ${
          viewMode === "list"
            ? "bg-background shadow-sm text-foreground"
            : "text-muted-foreground hover:bg-transparent hover:text-foreground"
        }`}
        title="List View"
      >
        <List size={18} />
      </Button>
    </div>
  );
}
