import React, { useState, useEffect, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "./button";
import { Input } from "./input";
import { ScrollArea } from "./scroll-area";
import { api } from "@/lib/authService";
import { Trash2, MessageSquare } from "lucide-react";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";

export default function RemarksDialog({
  isOpen,
  onClose,
  itemType,
  itemId,
  itemName,
}) {
  const [remarks, setRemarks] = useState([]);
  const [newRemark, setNewRemark] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const scrollRef = useRef(null);
  const user = useAppSelector((state) => state.auth.user);
  const dispatch = useAppDispatch();

  useEffect(() => {
    if (isOpen && itemType && itemId) {
      fetchRemarks();
    }
  }, [isOpen, itemType, itemId]);

  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollTop = scrollRef.current.scrollHeight;
    }
  }, [remarks]);

  const fetchRemarks = async () => {
    setLoading(true);
    try {
      const response = await api.get(`/remarks/`, {
        params: { item_type: itemType, item_id: itemId },
      });
      if (response.data.success) {
        // reverse to show newest at bottom if they are ordered by -created_at
        setRemarks([...response.data.remarks].reverse());
      }
    } catch (error) {
      console.error("Failed to fetch remarks", error);
      dispatch(
        showToast({
          message: "Failed to load remarks.",
          type: "error",
        })
      );
    } finally {
      setLoading(false);
    }
  };

  const handleAddRemark = async (e) => {
    e.preventDefault();
    if (!newRemark.trim()) return;

    setSubmitting(true);
    try {
      const response = await api.post(`/remarks/`, {
        item_type: itemType,
        item_id: itemId,
        comment: newRemark,
      });

      if (response.data.success) {
        setRemarks((prev) => [...prev, response.data.remark]);
        setNewRemark("");
      }
    } catch (error) {
      console.error("Failed to add remark", error);
      dispatch(
        showToast({
          message: "Failed to add remark.",
          type: "error",
        })
      );
    } finally {
      setSubmitting(false);
    }
  };

  const handleDeleteRemark = async (remarkId) => {
    try {
      const response = await api.delete(`/remarks/${remarkId}/`);
      if (response.data.success) {
        setRemarks((prev) => prev.filter((r) => r.id !== remarkId));
        dispatch(
          showToast({
            message: "Remark deleted successfully.",
            type: "success",
          })
        );
      }
    } catch (error) {
      console.error("Failed to delete remark", error);
      dispatch(
        showToast({
          message: "Failed to delete remark.",
          type: "error",
        })
      );
    }
  };

  const formatDate = (dateString) => {
    const date = new Date(dateString);
    return date.toLocaleString([], {
      month: "short",
      day: "numeric",
      hour: "2-digit",
      minute: "2-digit",
    });
  };

  return (
    <Dialog open={isOpen} onOpenChange={onClose}>
      <DialogContent
        className="sm:max-w-[500px] z-[9999] bg-card border-none flex flex-col h-[80vh] sm:h-[600px] p-0 overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <DialogHeader className="p-6 pb-4 border-b">
          <DialogTitle className="flex items-center gap-2">
            <MessageSquare size={20} />
            Remarks for "{itemName}"
          </DialogTitle>
        </DialogHeader>

        <div
          ref={scrollRef}
          className="flex-1 overflow-y-auto p-6 flex flex-col gap-4 bg-muted/30"
        >
          {loading ? (
            <div className="flex justify-center py-8">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-teal-500"></div>
            </div>
          ) : remarks.length === 0 ? (
            <div className="text-center text-muted-foreground py-8">
              No remarks yet. Be the first to add one!
            </div>
          ) : (
            remarks.map((remark) => {
              const isMe = user?.email === remark.user_email;
              return (
                <div
                  key={remark.id}
                  className={`flex flex-col max-w-[85%] ${
                    isMe ? "self-end" : "self-start"
                  }`}
                >
                  <div className="flex items-center gap-2 mb-1">
                    {!isMe && remark.user_profile_picture && (
                      <img
                        src={remark.user_profile_picture}
                        alt="Profile"
                        className="w-6 h-6 rounded-full object-cover"
                      />
                    )}
                    <span className="text-xs text-muted-foreground font-medium">
                      {isMe ? "You" : remark.user_name}
                    </span>
                    <span className="text-xs text-muted-foreground/60">
                      {formatDate(remark.created_at)}
                    </span>
                  </div>

                  <div className="flex group items-start gap-2">
                    <div
                      className={`px-4 py-2 rounded-2xl text-sm ${
                        isMe
                          ? "bg-teal-500 text-white rounded-tr-none"
                          : "bg-muted text-foreground rounded-tl-none border shadow-sm"
                      }`}
                    >
                      {remark.comment}
                    </div>

                    {isMe && (
                      <button
                        onClick={() => handleDeleteRemark(remark.id)}
                        className="opacity-0 group-hover:opacity-100 transition-opacity p-1 text-red-500 hover:bg-red-50 dark:hover:bg-red-900/20 rounded mt-1"
                        title="Delete remark"
                      >
                        <Trash2 size={14} />
                      </button>
                    )}
                  </div>
                </div>
              );
            })
          )}
        </div>

        <form
          onSubmit={handleAddRemark}
          className="p-4 border-t bg-background flex items-center gap-3"
        >
          <Input
            value={newRemark}
            onChange={(e) => setNewRemark(e.target.value)}
            placeholder="Type a remark..."
            className="flex-1 focus-visible:ring-teal-500"
            disabled={submitting}
          />
          <Button
            type="submit"
            disabled={!newRemark.trim() || submitting}
            className="bg-teal-500 hover:bg-teal-600 text-white shadow-md hover:shadow-lg transition-all"
          >
            {submitting ? "Posting..." : "Post"}
          </Button>
        </form>
      </DialogContent>
    </Dialog>
  );
}
