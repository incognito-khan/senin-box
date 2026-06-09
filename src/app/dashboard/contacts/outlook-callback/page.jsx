"use client";

import React, { useEffect, useState, Suspense, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { contactService } from "@/lib/contactService";
import { ProtectedRoute } from "@/components/auth/ProtectedRoute";
import { RefreshCw, CheckCircle, AlertCircle } from "lucide-react";

function OutlookCallbackHandler() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const [status, setStatus] = useState("loading"); // "loading", "success", "error"
  const [errorMessage, setErrorMessage] = useState("");
  const calledRef = useRef(false);

  useEffect(() => {
    const code = searchParams.get("code");
    if (!code) {
      setStatus("error");
      setErrorMessage("No authorization code returned from Microsoft.");
      return;
    }

    if (calledRef.current) return;
    calledRef.current = true;

    const connectAccount = async () => {
      try {
        const data = await contactService.connectOutlook(code);
        setStatus("success");
        dispatch(
          showToast({
            message: data.message || "Successfully connected Outlook account!",
            type: "success",
          })
        );
        setTimeout(() => {
          router.push("/dashboard/contacts");
        }, 1500);
      } catch (error) {
        setStatus("error");
        const msg = error.message || "Failed to connect Outlook account.";
        setErrorMessage(msg);
        dispatch(
          showToast({
            message: msg,
            type: "error",
          })
        );
        setTimeout(() => {
          router.push("/dashboard/contacts");
        }, 3000);
      }
    };

    connectAccount();
  }, [searchParams, router, dispatch]);

  if (status === "loading") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
        <div className="relative">
          <div className="w-20 h-20 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
          <RefreshCw className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-8 h-8 text-blue-500 animate-pulse" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-foreground">
            Connecting Outlook Account...
          </h2>
          <p className="text-secondary-foreground/60 font-medium max-w-sm">
            Please wait while we secure authorization and sync your Outlook contacts.
          </p>
        </div>
      </div>
    );
  }

  if (status === "success") {
    return (
      <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center animate-in fade-in zoom-in-95 duration-500">
        <div className="w-20 h-20 rounded-[2rem] bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-center text-emerald-500 shadow-xl shadow-emerald-500/5">
          <CheckCircle className="w-10 h-10" />
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-black text-foreground">
            Account Linked!
          </h2>
          <p className="text-secondary-foreground/60 font-medium">
            Redirecting you back to your contacts page...
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center animate-in fade-in zoom-in-95 duration-500">
      <div className="w-20 h-20 rounded-[2rem] bg-red-500/10 border border-red-500/20 flex items-center justify-center text-red-500 shadow-xl shadow-red-500/5">
        <AlertCircle className="w-10 h-10" />
      </div>
      <div className="space-y-2">
        <h2 className="text-2xl font-black text-foreground">
          Connection Failed
        </h2>
        <p className="text-red-500 font-bold max-w-sm text-sm">
          {errorMessage}
        </p>
        <p className="text-secondary-foreground/60 font-medium text-xs mt-2">
          Redirecting back to dashboard...
        </p>
      </div>
    </div>
  );
}

export default function OutlookCallbackPage() {
  return (
    <ProtectedRoute>
      <div className="max-w-md mx-auto px-4 py-16">
        <Suspense
          fallback={
            <div className="flex flex-col items-center justify-center min-h-[60vh] gap-6 text-center">
              <div className="w-16 h-16 border-4 border-blue-500/20 border-t-blue-500 rounded-full animate-spin" />
            </div>
          }
        >
          <OutlookCallbackHandler />
        </Suspense>
      </div>
    </ProtectedRoute>
  );
}
