"use client";

import React, { useState, useEffect } from "react";
import { ChevronDown, ChevronRight, Eye } from "lucide-react";
import FolderCard from "./folder-card";
import FileCard from "./file-card";
import { Button } from "./button";
import { useRouter } from "next/navigation";

const FileSection = ({
  title,
  items,
  type = "file",
  viewMode,
  allFiles,
  hasMoreServer,
  viewAllPath,
  ...extraProps
}) => {
  const router = useRouter();
  const [columns, setColumns] = useState(2);
  const [isOpen, setIsOpen] = useState(true);

  useEffect(() => {
    const updateColumns = () => {
      if (window.innerWidth >= 1280)
        setColumns(6); // xl
      else if (window.innerWidth >= 1024)
        setColumns(5); // lg
      else if (window.innerWidth >= 768)
        setColumns(4); // md
      else if (window.innerWidth >= 640)
        setColumns(3); // sm
      else setColumns(2);
    };

    updateColumns();
    window.addEventListener("resize", updateColumns);
    return () => window.removeEventListener("resize", updateColumns);
  }, []);

  // Limit items to 2 rows based on current column count
  // In list view, we'll just show 10 items as a default "2 rows" equivalent
  const rowLimit = viewMode === "list" ? 10 : columns * 2;
  const hasMore = hasMoreServer || items.length > rowLimit;
  const displayItems = items.slice(0, rowLimit);

  if (!items || items.length === 0) return null;

  return (
    <section className="mt-6 sm:mt-8 space-y-3 w-full animate-in fade-in duration-500">
      <div className="flex items-center justify-between group">
        <div
          className="flex items-center gap-2 cursor-pointer select-none"
          onClick={() => setIsOpen(!isOpen)}
        >
          <div className="p-1 hover:bg-secondary rounded-md transition-colors">
            <ChevronDown
              size={18}
              className={`text-gray-500 transition-transform duration-300 ${
                isOpen ? "rotate-0" : "-rotate-90"
              }`}
            />
          </div>
          <h4 className="font-semibold text-sm sm:text-base text-foreground tracking-tight">
            {title}
            <span className="ml-2 text-xs font-normal text-gray-400">
              ({items.length}{" "}
              {items.length === 1
                ? type === "folder"
                  ? "folder"
                  : "file"
                : type === "folder"
                  ? "folders"
                  : "files"}
              )
            </span>
          </h4>
        </div>

        {hasMore && isOpen && (
          <Button
            variant="ghost"
            size="sm"
            onClick={() =>
              router.push(
                viewAllPath ||
                  `/dashboard/category/${title.toLowerCase().replace(/\s+/g, "-")}`,
              )
            }
            className="text-xs font-medium text-blue-600 hover:text-blue-700 hover:bg-blue-50/50 rounded-full px-4 h-8 flex items-center gap-1.5 transition-all active:scale-95 cursor-pointer"
          >
            <Eye size={14} className="animate-pulse" />
            View All
          </Button>
        )}
      </div>

      <div
        className={`transition-all duration-500 ease-in-out ${
          isOpen
            ? "opacity-100 translate-y-0"
            : "opacity-0 -translate-y-2 pointer-events-none max-h-0 overflow-hidden"
        }`}
      >
        {viewMode === "list" && isOpen && (
          <div className="flex items-center justify-between p-3 border-b border-border text-[10px] sm:text-xs font-semibold text-gray-500 uppercase tracking-wider">
            <div className="flex items-center gap-4 flex-1 min-w-0">
              <div className="w-8 shrink-0"></div> {/* Icon spacer */}
              <div className="flex-1 min-w-0">Name</div>
              {type === "folder" ? (
                <>
                  <div className="w-20 sm:w-24 hidden sm:block">Size</div>
                  <div className="w-20 sm:w-24 hidden md:block">Type</div>
                  <div className="w-40 hidden lg:block">Info</div>
                  <div className="w-24 sm:w-32 hidden sm:block">Modified</div>
                </>
              ) : (
                <>
                  <div className="w-20 sm:w-24 hidden sm:block">Size</div>
                  <div className="w-20 sm:w-24 hidden md:block">Type</div>
                  <div className="w-24 sm:w-32 hidden sm:block">Modified</div>
                </>
              )}
            </div>
            <div className="w-28 sm:w-36 ml-4"></div> {/* Actions spacer */}
          </div>
        )}
        <div
          className={`${
            viewMode === "list"
              ? "flex flex-col space-y-2"
              : "grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6 gap-3 sm:gap-4 lg:gap-5"
          } pt-1`}
        >
          {displayItems.map((item) =>
            type === "folder" ? (
              <FolderCard
                key={item.id}
                folder={item}
                viewMode={viewMode}
                {...extraProps}
              />
            ) : (
              <FileCard
                key={item.id}
                file={item}
                allFiles={allFiles || items}
                viewMode={viewMode}
                {...extraProps}
              />
            ),
          )}
        </div>

        {/* Subtle indicator if more items are hidden below */}
        {hasMore && isOpen && (
          <div className="w-full h-8 bg-linear-to-t from-background/80 to-transparent -mt-8 pointer-events-none rounded-b-xl relative z-10" />
        )}
      </div>
    </section>
  );
};

export default FileSection;
