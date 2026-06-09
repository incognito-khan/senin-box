import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "../ui/button";

export default function FolderNameDialog({
  isOpen,
  onClose,
  folderName = "", // initial value
  handleCreateFolder,
  isCreatingFolder,
  handleRename,
  isUpdate = false,
}) {
  const [localName, setLocalName] = useState(folderName);

  // Sync local name when dialog opens or initial folderName changes (like for rename)
  useEffect(() => {
    if (isOpen) {
      setLocalName(folderName || "");
    }
  }, [isOpen, folderName]);

  const handleSubmit = () => {
    if (!localName.trim()) return;
    if (isUpdate) {
      handleRename(localName.trim());
    } else {
      handleCreateFolder(localName.trim());
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>{!isUpdate ? "Create" : "Update"} Folder</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <label htmlFor="folder" className="w-full text-sm font-medium text-gray-700">
            Enter Folder Name
          </label>
          <input
            id="folder"
            type="text"
            value={localName}
            onChange={(e) => setLocalName(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && localName.trim()) {
                handleSubmit();
              }
            }}
            placeholder="Folder name"
            className="py-2.5 px-4 border border-gray-200 rounded-lg focus:ring-2 focus:ring-teal-500 focus:border-transparent outline-none transition-all"
            autoFocus
          />
        </div>
        <DialogFooter className="mt-4">
          <Button
            type="button"
            variant="ghost"
            onClick={onClose}
            className="hover:bg-gray-100"
          >
            Cancel
          </Button>
          <Button
            type="button"
            onClick={handleSubmit}
            disabled={isCreatingFolder || !localName.trim()}
            className="bg-teal-600 hover:bg-teal-700 text-white font-medium px-6"
          >
            {isCreatingFolder 
              ? (isUpdate ? "Updating..." : "Creating...") 
              : (isUpdate ? "Update" : "Create")}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
