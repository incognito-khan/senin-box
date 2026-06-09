"use client";

import React, { useState, useEffect } from "react";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { FileText, Folder, Search, ChevronRight, Check } from "lucide-react";
import { fileService } from "@/lib/fileService";
import { cn } from "@/lib/utils";

function ShareFromSeninBoxDialog({
  open,
  onOpenChange,
  onShare,
  type = "file",
}) {
  const [items, setItems] = useState([]);
  const [folders, setFolders] = useState([]);
  const [currentFolder, setCurrentFolder] = useState(null);
  const [breadcrumb, setBreadcrumb] = useState([{ id: null, name: "My Box" }]);
  const [selectedItem, setSelectedItem] = useState(null);
  const [searchQuery, setSearchQuery] = useState("");
  const [isLoading, setIsLoading] = useState(false);

  useEffect(() => {
    if (open) {
      loadItems(null);
    }
  }, [open]);

  const loadItems = async (folderId) => {
    setIsLoading(true);
    try {
      if (type === "file") {
        const [filesResult, foldersResult] = await Promise.all([
          fileService.getFiles(folderId),
          fileService.getFolders(false, folderId),
        ]);
        setItems(filesResult.files || []);
        setFolders(foldersResult.folders || []);
      } else {
        const foldersResult = await fileService.getFolders(false, folderId);
        setFolders(foldersResult.folders || []);
        setItems([]);
      }
    } catch (error) {
      console.error("Failed to load items:", error);
    } finally {
      setIsLoading(false);
    }
  };

  const handleFolderClick = (folder) => {
    setCurrentFolder(folder.id);
    setBreadcrumb([...breadcrumb, { id: folder.id, name: folder.name }]);
    loadItems(folder.id);
    setSelectedItem(null);
  };

  const handleBreadcrumbClick = (index) => {
    const newBreadcrumb = breadcrumb.slice(0, index + 1);
    setBreadcrumb(newBreadcrumb);
    const folderId = newBreadcrumb[newBreadcrumb.length - 1].id;
    setCurrentFolder(folderId);
    loadItems(folderId);
    setSelectedItem(null);
  };

  const handleSelect = (item, itemType) => {
    setSelectedItem({ ...item, itemType });
  };

  const handleShare = () => {
    if (selectedItem) {
      onShare(selectedItem);
      onOpenChange(false);
      setSelectedItem(null);
    }
  };

  const filteredItems = searchQuery
    ? items.filter((item) =>
        item.name.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : items;

  const filteredFolders = searchQuery
    ? folders.filter((folder) =>
        folder.name.toLowerCase().includes(searchQuery.toLowerCase()),
      )
    : folders;

  const formatFileSize = (bytes) => {
    if (!bytes) return "";
    const sizes = ["B", "KB", "MB", "GB"];
    const i = Math.floor(Math.log(bytes) / Math.log(1024));
    return `${(bytes / Math.pow(1024, i)).toFixed(1)} ${sizes[i]}`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg w-[95vw] sm:w-full max-h-[90vh] md:max-h-[80vh] flex flex-col p-4 md:p-6">
        <DialogHeader>
          <DialogTitle className="text-base md:text-lg">
            Share {type === "file" ? "File" : "Folder"} from Senin Box
          </DialogTitle>
        </DialogHeader>

        {/* Search */}
        <div className="relative mt-2">
          <Search className="absolute left-3 top-1/2 transform -translate-y-1/2 w-4 h-4 text-muted-foreground" />
          <Input
            placeholder="Search..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9 h-9 md:h-10 text-sm"
          />
        </div>

        {/* Breadcrumb */}
        <div className="flex items-center gap-1 text-xs overflow-x-auto py-2 scrollbar-hide">
          {breadcrumb.map((item, index) => (
            <React.Fragment key={index}>
              {index > 0 && (
                <ChevronRight className="w-4 h-4 text-muted-foreground shrink-0" />
              )}
              <button
                onClick={() => handleBreadcrumbClick(index)}
                className={cn(
                  "hover:text-button whitespace-nowrap",
                  index === breadcrumb.length - 1
                    ? "text-foreground font-medium"
                    : "text-muted-foreground",
                )}
              >
                {item.name}
              </button>
            </React.Fragment>
          ))}
        </div>

        {/* Items List */}
        <div className="flex-1 overflow-y-auto border rounded-lg">
          {isLoading ? (
            <div className="flex items-center justify-center h-32">
              <div className="animate-spin rounded-full h-6 w-6 border-b-2 border-button"></div>
            </div>
          ) : filteredFolders.length === 0 && filteredItems.length === 0 ? (
            <div className="flex items-center justify-center h-32 text-muted-foreground">
              No items found
            </div>
          ) : (
            <div className="divide-y">
              {/* Folders */}
              {filteredFolders.map((folder) => (
                <div
                  key={folder.id}
                  onClick={() =>
                    type === "folder"
                      ? handleSelect(folder, "folder")
                      : handleFolderClick(folder)
                  }
                  onDoubleClick={() =>
                    type === "folder" && handleFolderClick(folder)
                  }
                  className={cn(
                    "flex items-center gap-3 p-3 cursor-pointer hover:bg-secondary/50",
                    selectedItem?.id === folder.id &&
                      selectedItem?.itemType === "folder" &&
                      "bg-button/10",
                  )}
                >
                  <Folder className="w-5 h-5 text-yellow-500" />
                  <span className="flex-1 truncate">{folder.name}</span>
                  {type !== "folder" && (
                    <ChevronRight className="w-4 h-4 text-muted-foreground" />
                  )}
                  {selectedItem?.id === folder.id &&
                    selectedItem?.itemType === "folder" && (
                      <Check className="w-4 h-4 text-button" />
                    )}
                </div>
              ))}

              {/* Files */}
              {type === "file" &&
                filteredItems.map((file) => (
                  <div
                    key={file.id}
                    onClick={() => handleSelect(file, "file")}
                    className={cn(
                      "flex items-center gap-3 p-3 cursor-pointer hover:bg-secondary/50",
                      selectedItem?.id === file.id &&
                        selectedItem?.itemType === "file" &&
                        "bg-button/10",
                    )}
                  >
                    <FileText className="w-5 h-5 text-blue-500" />
                    <div className="flex-1 min-w-0">
                      <p className="truncate">{file.name}</p>
                      <p className="text-xs text-muted-foreground">
                        {formatFileSize(file.file_size)}
                      </p>
                    </div>
                    {selectedItem?.id === file.id &&
                      selectedItem?.itemType === "file" && (
                        <Check className="w-4 h-4 text-button" />
                      )}
                  </div>
                ))}
            </div>
          )}
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button
            onClick={handleShare}
            disabled={!selectedItem}
            className="bg-button hover:bg-button/90 text-white"
          >
            Share
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default ShareFromSeninBoxDialog;
