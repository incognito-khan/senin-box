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

export default function FileCommentCard({
  isOpen,
  onClose,
  comment,
  setComment,
  handleAddComment,
}) {
  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-[425px] z-9999"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader>
          <DialogTitle>Add Comment</DialogTitle>
        </DialogHeader>
        <div className="flex flex-col gap-2">
          <label htmlFor="file" className="w-full">
            Enter File Comment
          </label>
          <textarea
            id="file"
            value={comment}
            onChange={(e) => setComment(e.target.value)}
            className="py-2 px-4 border border-gray-300 rounded-md"
          />
        </div>
        <DialogFooter>
          <Button
            type="button"
            className="bg-teal-600 text-white hover:bg-teal-500 cursor-pointer"
            onClick={handleAddComment}
          >
            Add Comment
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
