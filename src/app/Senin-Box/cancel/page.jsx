"use client";

import React from "react";
import { XCircle, ArrowLeft, RefreshCcw } from "lucide-react";
import Link from "next/link";
import Image from "next/image";

export default function StripeCancelPage() {
  return (
    <div className="min-h-screen bg-background flex flex-col items-center justify-center p-6 text-center">
      <div className="max-w-md w-full bg-card rounded-3xl p-12 shadow-2xl border border-border">
        <div className="w-20 h-20 bg-red-500/20 rounded-full flex items-center justify-center mx-auto mb-8">
          <XCircle className="w-12 h-12 text-red-500" />
        </div>

        <h1 className="text-3xl font-bold mb-4">Payment Cancelled</h1>
        <p className="text-secondary-foreground mb-8 text-lg">
          Your payment was cancelled and your plan has not been changed. No
          charges were made.
        </p>

        <div className="space-y-4">
          <Link
            href="/Senin-Box"
            className="flex items-center justify-center gap-2 w-full py-4 bg-teal-600 text-white rounded-full font-semibold hover:bg-teal-700 transition-all duration-300"
          >
            <RefreshCcw className="w-5 h-5" />
            Try Again
          </Link>

          <Link
            href="/dashboard"
            className="flex items-center justify-center gap-2 w-full py-4 border-2 border-border rounded-full font-semibold hover:bg-secondary transition-all duration-300"
          >
            <ArrowLeft className="w-5 h-5" />
            Back to Dashboard
          </Link>
        </div>
      </div>

      <div className="mt-12 opacity-50 flex items-center gap-2">
        <Image src="/logo.png" alt="Senin Box" width={24} height={24} />
        <span className="font-bold">Senin Box</span>
      </div>
    </div>
  );
}
