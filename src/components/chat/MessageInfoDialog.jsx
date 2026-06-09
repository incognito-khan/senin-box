import React from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { ScrollArea } from "@/components/ui/scroll-area";
import ContaboImage from "./ContaboImage";
import { CheckCheck } from "lucide-react";

export default function MessageInfoDialog({ open, onOpenChange, message }) {
  if (!message) return null;

  const readBy = message.read_by || [];

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-[425px]">
        <DialogHeader>
          <DialogTitle>Message Info</DialogTitle>
        </DialogHeader>

        <div className="mt-4">
          <div className="bg-secondary/20 p-3 rounded-lg mb-4 text-sm text-foreground/80 break-words">
            {message.content || (
              <span className="italic text-muted-foreground">
                [{message.message_type} message]
              </span>
            )}
          </div>

          <h4 className="text-sm font-medium mb-3 flex items-center gap-2">
            <CheckCheck className="w-4 h-4 text-blue-400" />
            Read by ({readBy.length})
          </h4>

          <ScrollArea className="h-[300px] pr-4">
            {readBy.length === 0 ? (
              <p className="text-sm text-muted-foreground text-center py-4">
                No one has read this message yet.
              </p>
            ) : (
              <div className="space-y-4">
                {readBy.map((reader) => (
                  <div key={reader.id} className="flex items-center gap-3">
                    <div className="w-8 h-8 rounded-full bg-button/20 flex items-center justify-center text-button text-xs font-medium overflow-hidden">
                      {/* Ideally we would have profile pic here from backend, but minimal serializer might not have it unless we update. 
                           The current serializer returns id, full_name, read_at. 
                           Let's assume just initials/placeholder for now to keep it simple or check if we can get avatar.
                       */}
                      {reader.full_name?.[0]?.toUpperCase() || "?"}
                    </div>
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium truncate">
                        {reader.full_name}
                      </p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(reader.read_at).toLocaleString()}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </ScrollArea>
        </div>
      </DialogContent>
    </Dialog>
  );
}
