"use client";

import React, { useState, useEffect, useCallback } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";

export default function UnlimitedSpceDialog({ isOpen, onClose }) {
  return (
    <Dialog
      open={isOpen}
      onOpenChange={onClose}
      onClick={(e) => e.stopPropagation()}
      onPointerDown={(e) => e.stopPropagation()}
    >
      <DialogContent className="sm:max-w-md bg-card border-none">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            Enjoy free unlimited space
          </DialogTitle>
        </DialogHeader>
        <p className="text-center mt-4">Currently, Senin Box Supports Unlimited Space. Enjoy the free Unlimited Space.</p>
      </DialogContent>
    </Dialog>
  );
}
