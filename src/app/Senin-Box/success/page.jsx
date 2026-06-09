"use client";

import React, { useEffect, useState, useRef } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { CheckCircle, ArrowRight, Loader2, XCircle } from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { paymentService } from "@/lib/paymentService";
import { useAppDispatch } from "@/store/hooks";
import { fetchUserProfile } from "@/store/slices/authSlice";
import { showToast } from "@/store/slices/toastSlice";

export default function StripeSuccessPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const sessionId = searchParams.get("session_id");
  const [status, setStatus] = useState("verifying"); // verifying, success, error
  const [errorMessage, setErrorMessage] = useState("");
  const verificationStarted = useRef(false);

  useEffect(() => {
    if (sessionId && !verificationStarted.current) {
      verificationStarted.current = true;
      verifyPayment();
    } else if (!sessionId) {
      setStatus("error");
      setErrorMessage("No session ID found.");
    }

    async function verifyPayment() {
      try {
        const result = await paymentService.confirmPayment(sessionId);
        if (result.success) {
          setStatus("success");
          dispatch(
            showToast({
              message: "Plan upgraded successfully!",
              type: "success",
            }),
          );
          // Refresh profile to get updated storage limits and plan
          dispatch(fetchUserProfile());

          // Redirect to dashboard after 5 seconds
          setTimeout(() => {
            router.push("/dashboard");
          }, 5000);
        } else {
          throw new Error(result.error || "Verification failed");
        }
      } catch (error) {
        console.error("Payment verification error:", error);
        setStatus("error");
        setErrorMessage(
          error.message || "Failed to verify payment. Please contact support.",
        );
        dispatch(
          showToast({
            message: error.message || "Payment verification failed",
            type: "error",
          }),
        );
      }
    }
  }, [sessionId, router, dispatch]);

  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-card rounded-3xl p-12 shadow-2xl border border-border">
        {status === "verifying" && (
          <>
            <div className="w-20 h-20 bg-teal-500/10 rounded-full flex items-center justify-center mx-auto mb-8">
              <Loader2 className="w-12 h-12 text-teal-600 animate-spin" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Verifying Payment...</h1>
            <p className="text-secondary-foreground mb-8 text-lg">
              Please wait while we verify your transaction with Stripe.
            </p>
          </>
        )}

        {status === "success" && (
          <>
            <div className="w-20 h-20 bg-green-500/20 rounded-full flex items-center justify-center mx-auto mb-8">
              <CheckCircle className="w-12 h-12 text-green-500" />
            </div>
            <h1 className="text-3xl font-bold mb-4">Payment Successful!</h1>
            <p className="text-secondary-foreground mb-8 text-lg">
              Thank you for upgrading your plan. Your account features and
              storage limits have been updated.
            </p>
          </>
        )}

        {status === "error" && (
          <>
            <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-8">
              <XCircle className="w-12 h-12 text-red-500" />
            </div>
            <h1 className="text-3xl font-bold mb-4 text-red-500">
              Verification Failed
            </h1>
            <p className="text-secondary-foreground mb-8 text-lg">
              {errorMessage ||
                "Something went wrong while verifying your payment."}
            </p>
          </>
        )}

        <div className="space-y-4">
          <Link
            href="/dashboard"
            className="flex items-center justify-center gap-2 w-full py-4 bg-teal-600 text-white rounded-full font-semibold hover:bg-teal-700 transition-all duration-300"
          >
            Go to Dashboard
            <ArrowRight className="w-5 h-5" />
          </Link>

          {status === "success" && (
            <p className="text-sm text-secondary-foreground">
              You will be redirected automatically in a few seconds...
            </p>
          )}

          {status === "error" && (
            <p className="text-sm text-secondary-foreground">
              If your payment was successful but you don't see your new limit,
              please contact support.
            </p>
          )}
        </div>
      </div>

      <div className="mt-12 opacity-50 flex items-center gap-2">
        <Image src="/logo.png" alt="Senin Box" width={24} height={24} />
        <span className="font-bold">Senin Box</span>
      </div>
    </div>
  );
}
