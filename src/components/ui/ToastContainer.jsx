"use client";

import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { removeToast } from "@/store/slices/toastSlice";
import Toast from "@/components/ui/toast";

export default function ToastContainer() {
  const toasts = useAppSelector((state) => state.toast.toasts);
  const { user } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();

  const toastLocation = user?.toast_location || "top_right";

  return (
    <>
      {toasts.map((toast) => (
        <Toast
          key={toast.id}
          message={toast.message}
          duration={toast.duration}
          type={toast.type}
          location={toastLocation}
          onClose={() => dispatch(removeToast(toast.id))}
        />
      ))}
    </>
  );
}
