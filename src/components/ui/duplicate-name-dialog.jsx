import React, { useState, useEffect } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { AlertCircle } from "lucide-react";

export default function DuplicateNameDialog({
  isOpen,
  onClose,
  onConfirm,
  currentName,
}) {
  const getFileParts = (name) => {
    if (!name) return { base: "", ext: "" };
    const lastDotIndex = name.lastIndexOf(".");
    if (lastDotIndex === -1 || lastDotIndex === 0)
      return { base: name, ext: "" };
    return {
      base: name.substring(0, lastDotIndex),
      ext: name.substring(lastDotIndex),
    };
  };

  const { base: initialBase, ext } = getFileParts(currentName);
  const [baseName, setBaseName] = useState(initialBase);

  useEffect(() => {
    if (isOpen) {
      const { base } = getFileParts(currentName);
      setBaseName(base);
    }
  }, [isOpen, currentName]);

  const handleSubmit = (e) => {
    e.preventDefault();
    if (baseName?.trim()) {
      onConfirm(baseName.trim() + ext);
    }
  };

  const currentFullName = baseName.trim() + ext;

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <AlertCircle className="text-amber-500" size={20} />
            File Already Exists
          </DialogTitle>
        </DialogHeader>
        <form onSubmit={handleSubmit} className="space-y-4 py-4">
          <p className="text-sm text-muted-foreground">
            A file with the name <strong>"{currentName}"</strong> already exists
            in this folder. Please enter a different name to continue the
            upload.
          </p>
          <div className="space-y-2">
            <label htmlFor="baseName" className="text-sm font-medium">
              New Filename
            </label>
            <div className="flex items-center gap-1">
              <Input
                id="baseName"
                value={baseName}
                onChange={(e) => setBaseName(e.target.value)}
                placeholder="Enter new filename"
                autoFocus
                className="flex-1"
              />
              {ext && (
                <span className="text-sm font-medium text-muted-foreground bg-secondary px-3 py-2 rounded-md border border-input">
                  {ext}
                </span>
              )}
            </div>
          </div>
          <DialogFooter className="flex justify-end gap-2">
            <Button
              type="button"
              variant="ghost"
              onClick={onClose}
              className="cursor-pointer"
            >
              Cancel Upload
            </Button>
            <Button
              type="submit"
              disabled={!baseName?.trim() || currentFullName === currentName}
              className="bg-primary hover:bg-primary/90 text-white cursor-pointer"
            >
              Rename and Upload
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  );
}
