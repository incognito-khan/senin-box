import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "../ui/button";

export default function FileNameDialog({
  isOpen,
  onClose,
  fileName,
  setFileName,
  handleRename,
}) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-[425px] z-9999"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle>Rename File</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <label htmlFor="file" className="w-full">
            Enter File Name
          </label>
          <input
            id="file"
            type="text"
            value={fileName}
            onChange={(e) => setFileName(e.target.value)}
            className="py-2 px-4 border border-gray-300 rounded-md"
          />
        </div>
        <DialogFooter>
          <Button type="button" onClick={() => handleRename()}>
            Rename
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
