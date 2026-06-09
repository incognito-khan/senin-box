"use client";

import { useState } from "react";
import { Lock, Unlock, Eye, EyeOff, ShieldCheck } from "lucide-react";
import { lockItem, unlockItem, verifyLock } from "@/lib/lockService";
import { setItemPassword } from "@/lib/utils";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";

// ==========================================================
// SetLockModal - shown when user wants to LOCK a new item
// ==========================================================
export function SetLockModal({ isOpen, onClose, itemType, itemId, itemName, onSuccess }) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!password) {
      setError("Password is required");
      return;
    }
    if (password.length < 4) {
      setError("Password must be at least 4 characters");
      return;
    }
    if (password !== confirmPassword) {
      setError("Passwords do not match");
      return;
    }

    setLoading(true);
    try {
      await lockItem(itemType, itemId, password);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err?.error || err?.message || "Failed to lock item");
    } finally {
      setLoading(false);
      setPassword("");
      setConfirmPassword("");
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-card">
        <div className="lock-modal-header">
          <div className="lock-modal-icon lock">
            <Lock size={22} />
          </div>
          <div>
            <DialogTitle className="lock-modal-title">Lock Item</DialogTitle>
            <DialogDescription className="lock-modal-subtitle" title={itemName}>
              {itemName?.length > 30 ? itemName.slice(0, 30) + "…" : itemName}
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lock-modal-form">
          <p className="lock-modal-desc">
            This item will be password protected. Only users who know the password can access it.
          </p>

          <div className="lock-input-group">
            <label>Password</label>
            <div className="lock-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter a strong password"
                autoFocus
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="lock-eye-btn">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          <div className="lock-input-group">
            <label>Confirm Password</label>
            <div className="lock-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
              />
            </div>
          </div>

          {error && <p className="lock-error">{error}</p>}

          <div className="lock-modal-actions">
            <button type="button" className="lock-btn-cancel" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="lock-btn-primary" disabled={loading}>
              {loading ? (
                <span className="lock-spinner" />
              ) : (
                <>
                  <Lock size={15} />
                  Lock Item
                </>
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ==========================================================
// RemoveLockModal - shown when user wants to permanently UNLOCK
// ==========================================================
export function RemoveLockModal({ isOpen, onClose, itemType, itemId, itemName, onSuccess }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!password) {
      setError("Please enter the current lock password");
      return;
    }

    setLoading(true);
    try {
      await unlockItem(itemType, itemId, password);
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err?.message || "Incorrect password");
    } finally {
      setLoading(false);
      setPassword("");
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-card">
        <div className="lock-modal-header">
          <div className="lock-modal-icon unlock">
            <Unlock size={22} />
          </div>
          <div>
            <DialogTitle className="lock-modal-title">Remove Lock</DialogTitle>
            <DialogDescription className="lock-modal-subtitle" title={itemName}>
              {itemName?.length > 30 ? itemName.slice(0, 30) + "…" : itemName}
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lock-modal-form">
          <p className="lock-modal-desc">
            Enter the current lock password to permanently remove the lock from this item.
          </p>

          <div className="lock-input-group">
            <label>Current Password</label>
            <div className="lock-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter lock password"
                autoFocus
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="lock-eye-btn">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <p className="lock-error">{error}</p>}

          <div className="lock-modal-actions">
            <button type="button" className="lock-btn-cancel" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="lock-btn-danger" disabled={loading}>
              {loading ? <span className="lock-spinner" /> : (
                <>
                  <Unlock size={15} />
                  Remove Lock
                </>
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}

// ==========================================================
// AccessLockModal - shown when accessing a locked item
// ==========================================================
export function AccessLockModal({ isOpen, onClose, itemType, itemId, itemName, onSuccess }) {
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e) {
    e.preventDefault();
    setError("");

    if (!password) {
      setError("Please enter the password");
      return;
    }

    setLoading(true);
    try {
      // Actually verify with the backend
      await verifyLock(itemType, itemId, password);
      
      // If verification succeeds, store it in session cache
      setItemPassword(itemType, itemId, password);
      
      // Call success which usually triggers the preview/navigation
      onSuccess?.();
      onClose();
    } catch (err) {
      setError(err?.message || "Incorrect password. Please try again.");
    } finally {
      setLoading(false);
    }
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[400px] p-0 overflow-hidden border-0 shadow-2xl rounded-2xl bg-card">
        <div className="lock-modal-header">
          <div className="lock-modal-icon access">
            <ShieldCheck size={22} />
          </div>
          <div>
            <DialogTitle className="lock-modal-title">Password Protected</DialogTitle>
            <DialogDescription className="lock-modal-subtitle" title={itemName}>
              {itemName?.length > 30 ? itemName.slice(0, 30) + "…" : itemName}
            </DialogDescription>
          </div>
        </div>

        <form onSubmit={handleSubmit} className="lock-modal-form">
          <p className="lock-modal-desc">
            This item is password protected. Enter the password to gain access.
          </p>

          <div className="lock-input-group">
            <label>Password</label>
            <div className="lock-input-wrapper">
              <input
                type={showPassword ? "text" : "password"}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter item password"
                autoFocus
              />
              <button type="button" onClick={() => setShowPassword(!showPassword)} className="lock-eye-btn">
                {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
              </button>
            </div>
          </div>

          {error && <p className="lock-error">{error}</p>}

          <div className="lock-modal-actions">
            <button type="button" className="lock-btn-cancel" onClick={onClose} disabled={loading}>
              Cancel
            </button>
            <button type="submit" className="lock-btn-primary" disabled={loading}>
              {loading ? <span className="lock-spinner" /> : (
                <>
                  <ShieldCheck size={15} />
                  Unlock Access
                </>
              )}
            </button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
