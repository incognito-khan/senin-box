"use client";

import React, { useState, useEffect } from "react";
import { PricingSection } from "@/components/pricing/PricingSection";
import { useSearchParams } from "next/navigation";

export default function DashboardPricingPage() {
  const searchParams = useSearchParams();
  const source = searchParams.get("q");
  const type = searchParams.get("type");
  const [setupReq, setSetupReq] = useState(false);
  const [accountType, setAccountType] = useState("");

  useEffect(() => {
    if (source === "setup") {
      setSetupReq(true);
      setAccountType(type);
    }
  }, [source, type]);
  return (
    <div className="flex flex-col min-h-screen">
      <div className="flex-1 relative">
        {/* <p className="flex items-center gap-2 absolute top-50 left-0 z-999">
          <span>
            <ArrowLeft />
          </span>
          Back
        </p> */}
        <PricingSection
          title={
            <span>
              Upgrade Your <span className="text-teal-600">Storage</span>
            </span>
          }
          subtitle="Choose the best plan that fits your storage needs. Upgrade anytime to get more space for your files."
          showBackBtn={false}
          setupReq={setupReq}
          accountType={accountType}
          // showBackground={false}
        />
      </div>
    </div>
  );
}
