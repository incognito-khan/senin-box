"use client";

import React, { useState } from "react";
import { useRouter } from "next/navigation";
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { paymentService } from "@/lib/paymentService";
import { showToast } from "@/store/slices/toastSlice";
import { Loader2, CheckCircle, ArrowRight, ArrowLeft } from "lucide-react";

const plans = [
  {
    name: "free",
    title: "Free",
    price: "$0",
    storage: "25 GB",
    description: "Forever free",
    monthly: "$0",
    sixMonths: "$0",
    yearly: "$0",
    buttonText: "Get Started",
    featured: false,
  },
  {
    name: "starter",
    title: "Starter",
    price: "$1.49",
    storage: "50 GB",
    description: "Per month",
    monthly: "$1.49",
    sixMonths: "$8.94",
    yearly: "$17.88",
    buttonText: "Choose Plan",
    featured: false,
  },
  {
    name: "plus",
    title: "Plus",
    price: "$3.99",
    storage: "200 GB",
    description: "Per month",
    monthly: "$3.99",
    sixMonths: "$23.94",
    yearly: "$47.88",
    buttonText: "Choose Plan",
    featured: true,
  },
  {
    name: "pro",
    title: "Pro",
    price: "$7.99",
    storage: "1 TB",
    description: "Per month",
    monthly: "$7.99",
    sixMonths: "$47.94",
    yearly: "$95.88",
    buttonText: "Choose Plan",
    featured: false,
  },
  {
    name: "ultra",
    title: "Ultra",
    price: "$12.99",
    storage: "2 TB",
    description: "Per month",
    monthly: "$12.99",
    sixMonths: "$77.94",
    yearly: "$155.88",
    buttonText: "Choose Plan",
    featured: false,
  },
  {
    name: "self-hosted",
    title: "Self-Hosted",
    price: "Custom",
    storage: "Unlimited",
    description: "Contact for pricing",
    monthly: "Custom",
    sixMonths: "Custom",
    yearly: "Custom",
    buttonText: "Contact Us",
    featured: false,
    enterprise: true,
  },
];

export function PricingSection({
  title,
  subtitle,
  showBackground = true,
  showBackBtn = false,
  setupReq = false,
  accountType = "",
}) {
  const isAuthenticated = useAppSelector((state) => state.auth.isAuthenticated);
  const currentPlan = useAppSelector(
    (state) => state.auth.user?.subscription_plan,
  );
  const [isRedirecting, setIsRedirecting] = useState(false);
  const [selectedPlan, setSelectedPlan] = useState(null);
  const [billingCycle, setBillingCycle] = useState("monthly"); // monthly, sixMonths, yearly
  const router = useRouter();
  const dispatch = useAppDispatch();

  const handlePlanSelect = async (planName) => {
    if (!isAuthenticated) {
      dispatch(
        showToast({
          message: "Please sign up to choose a plan",
          type: "info",
        }),
      );
      router.push("/auth/sign-up");
      return;
    }

    // if (planName === 'self-hosted') {
    //   window.open("mailto:contact@seninbox.com", "_blank")
    // }

    if (planName === 'self-hosted') {
      window.open("https://mail.google.com/mail/?view=cm&to=contact@seninbox.com&su=Self-Hosted Plan Inquiry", "_blank")
    }

    if (planName === "free") {
      if (setupReq) {
        // During signup setup flow, free plan continues to account type setup
        if (accountType === "org") {
          router.push("/dashboard");
        } else {
          router.push("/auth/setup/personal");
        }
        return;
      }
      if (planName === currentPlan || (planName === "free" && !currentPlan)) {
        dispatch(
          showToast({
            message: "You are already on this plan",
            type: "info",
          }),
        );
        return;
      }
      router.push("/dashboard");
      return;
    }

    try {
      setIsRedirecting(true);
      setSelectedPlan(planName);

      const session = await paymentService.createCheckoutSession(
        planName,
        billingCycle,
      );

      if (session.url) {
        window.location.href = session.url;
      } else {
        throw new Error("Stripe session URL not found");
      }
    } catch (error) {
      console.error("Stripe redirect error:", error);
      dispatch(
        showToast({
          message:
            error.message || "Failed to initiate payment. Please try again.",
          type: "error",
        }),
      );
    } finally {
      setIsRedirecting(false);
      setSelectedPlan(null);
    }
  };

  const cycleOptions = [
    { id: "monthly", label: "Monthly" },
    { id: "sixMonths", label: "6 Months" },
    { id: "yearly", label: "Yearly" },
  ];

  const getPriceDisplay = (plan) => {
    switch (billingCycle) {
      case "sixMonths":
        return plan.sixMonths;
      case "yearly":
        return plan.yearly;
      default:
        return plan.monthly;
    }
  };

  const getDurationLabel = () => {
    switch (billingCycle) {
      case "sixMonths":
        return "/ 6 Months";
      case "yearly":
        return "/ Year";
      default:
        return "/ Month";
    }
  };

  return (
    <section
      className={`py-24 px-6 relative overflow-hidden ${showBackground ? "bg-background" : ""}`}
    >
      {/* Decorative background elements */}
      {showBackground && (
        <>
          <div
            className="absolute top-0 left-0 w-full h-1 bg-linear-to-r from-transparent to-transparent opacity-50"
            style={{
              background: `linear-gradient(to right, transparent, var(--primary-accent, #0d9488), transparent)`,
            }}
          ></div>
          <div
            className="absolute -top-24 -left-24 w-96 h-96 rounded-full blur-3xl opacity-10"
            style={{ background: "var(--primary-accent, #0d9488)" }}
          ></div>
          <div
            className="absolute -bottom-24 -right-24 w-96 h-96 rounded-full blur-3xl opacity-10"
            style={{ background: "var(--primary-accent, #0d9488)" }}
          ></div>
        </>
      )}

      {showBackBtn && (
        <p
          className="flex items-center gap-2 max-w-7xl mx-auto text-sm font-medium cursor-pointer"
          onClick={() => router.back()}
        >
          <span>
            <ArrowLeft size={16} />
          </span>
          Back
        </p>
      )}

      <div className="max-w-7xl mx-auto relative z-10">
        {(title || subtitle) && (
          <div className="text-center mb-12">
            {title && (
              <h2 className="text-4xl sm:text-6xl font-extrabold mb-6 tracking-tight">
                {title}
              </h2>
            )}
            {subtitle && (
              <p className="text-xl text-secondary-foreground max-w-2xl mx-auto opacity-80">
                {subtitle}
              </p>
            )}
          </div>
        )}

        {/* Billing Cycle Toggle */}
        <div className="flex flex-col items-center mb-16">
          <div className="inline-flex p-1.5 bg-secondary/50 backdrop-blur-md rounded-2xl border border-border/50 shadow-inner">
            {cycleOptions.map((option) => (
              <button
                key={option.id}
                onClick={() => setBillingCycle(option.id)}
                className={`px-6 py-2.5 rounded-xl text-sm font-bold transition-all duration-300 cursor-pointer ${billingCycle === option.id
                  ? "text-white shadow-lg"
                  : "text-secondary-foreground hover:bg-secondary/80 hover:text-foreground"
                  }`}
                style={{
                  background:
                    billingCycle === option.id
                      ? "var(--primary-gradient, #0d9488)"
                      : undefined,
                  boxShadow:
                    billingCycle === option.id
                      ? `0 10px 15px var(--primary-glow, rgba(13, 148, 136, 0.3))`
                      : undefined,
                }}
              >
                {option.label}
              </button>
            ))}
          </div>
          {/* {billingCycle !== "monthly" && (
            <span
              className="mt-3 text-sm font-bold animate-pulse"
              style={{ color: "var(--primary-accent, #0d9488)" }}
            >
              Save up to 20% with longer plans! ✨
            </span>
          )} */}
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 xl:grid-cols-3 gap-8">
          {plans.map((plan) => (
            <div
              key={plan.name}
              className={`group flex flex-col justify-between rounded-3xl p-8 transition-all duration-500 hover:-translate-y-2 relative border-2 ${plan.featured
                ? "text-white shadow-2xl"
                : "bg-card border-border hover:shadow-2xl"
                }`}
              style={{
                background: plan.featured
                  ? "var(--primary-gradient, #0d9488)"
                  : undefined,
                borderColor: plan.featured
                  ? "transparent"
                  : "var(--primary-glow, rgba(13, 148, 136, 0.3))",
                boxShadow: plan.featured
                  ? `0 20px 40px var(--primary-glow, rgba(13, 148, 136, 0.3))`
                  : `0 0 20px var(--primary-glow, rgba(13, 148, 136, 0.3))`,
              }}
            >
              {plan.featured && (
                <div className="absolute -top-5 left-1/2 transform -translate-x-1/2 bg-yellow-400 text-black text-[10px] font-black tracking-widest py-1.5 px-6 rounded-full shadow-lg">
                  MOST POPULAR
                </div>
              )}

              <div>
                <div className="mb-8">
                  <h3
                    className={`text-xl font-bold mb-4 ${plan.featured ? "text-white" : "text-foreground"}`}
                  >
                    {plan.title}
                  </h3>
                  <div className="flex items-baseline gap-1">
                    <span
                      className={`text-4xl font-black ${plan.featured ? "text-white" : ""}`}
                      style={{
                        color: !plan.featured
                          ? "var(--primary-accent, #0d9488)"
                          : undefined,
                      }}
                    >
                      {getPriceDisplay(plan)}
                    </span>
                    <span
                      className={`text-sm font-medium ${plan.featured ? "text-white/70" : "text-secondary-foreground"}`}
                    >
                      {getDurationLabel()}
                    </span>
                  </div>
                  {/* <p
                  className={`mt-2 text-sm italic ${plan.featured ? "text-white/60" : "text-secondary-foreground/60"}`}
                >
                  {plan.description}
                </p> */}
                </div>

                <div className="mb-8">
                  <div
                    className={`flex items-center justify-center gap-3 p-4 rounded-2xl transform transition-transform group-hover:scale-105 ${plan.featured
                      ? "bg-white/10 backdrop-blur-md border border-white/20"
                      : "border"
                      }`}
                    style={{
                      background: !plan.featured
                        ? "var(--primary-light, rgba(13, 148, 136, 0.1))"
                        : undefined,
                      borderColor: !plan.featured
                        ? "var(--primary-glow, rgba(13, 148, 136, 0.3))"
                        : undefined,
                    }}
                  >
                    <span
                      className={`text-3xl font-black text-center ${plan.featured ? "text-white" : ""}`}
                      style={{
                        color: !plan.featured
                          ? "var(--primary-accent, #0d9488)"
                          : undefined,
                      }}
                    >
                      {plan.storage}
                      {plan.name === 'self-hosted' && (
                        <span> <br /> Space</span>
                      )}
                    </span>
                    {plan.name !== 'self-hosted' && (
                      <span
                        className={`text-xs font-bold uppercase tracking-wider ${plan.featured ? "text-white/70" : "text-secondary-foreground/70"}`}
                      >
                        Safe Storage
                      </span>
                    )}
                  </div>
                </div>
              </div>

              {/* <div className="flex-1 space-y-4 mb-8">
                <div className="flex items-center gap-3">
                  <CheckCircle
                    className={`w-5 h-5 shrink-0 ${plan.featured ? "text-white" : ""}`}
                    style={{
                      color: !plan.featured
                        ? "var(--primary-accent, #0d9488)"
                        : undefined,
                    }}
                  />
                  <span
                    className={`text-sm font-medium ${plan.featured ? "text-white/90" : "text-secondary-foreground"}`}
                  >
                    End-to-End Encryption
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle
                    className={`w-5 h-5 shrink-0 ${plan.featured ? "text-white" : ""}`}
                    style={{
                      color: !plan.featured
                        ? "var(--primary-accent, #0d9488)"
                        : undefined,
                    }}
                  />
                  <span
                    className={`text-sm font-medium ${plan.featured ? "text-white/90" : "text-secondary-foreground"}`}
                  >
                    24/7 Priority Support
                  </span>
                </div>
                <div className="flex items-center gap-3">
                  <CheckCircle
                    className={`w-5 h-5 shrink-0 ${plan.featured ? "text-white" : ""}`}
                    style={{
                      color: !plan.featured
                        ? "var(--primary-accent, #0d9488)"
                        : undefined,
                    }}
                  />
                  <span
                    className={`text-sm font-medium ${plan.featured ? "text-white/90" : "text-secondary-foreground"}`}
                  >
                    Cloud File History
                  </span>
                </div>
              </div> */}

              <button
                onClick={() => handlePlanSelect(plan.name)}
                disabled={
                  isRedirecting ||
                  (isAuthenticated &&
                    !setupReq &&
                    (plan.name === currentPlan ||
                      (plan.name === "free" && !currentPlan)))
                }
                className={`w-full py-4 px-6 rounded-2xl font-bold transition-all duration-300 disabled:opacity-50 flex items-center justify-center gap-2 cursor-pointer ${plan.featured
                  ? "bg-white hover:bg-gray-100 hover:scale-[1.02]"
                  : "text-white hover:scale-[1.02]"
                  }`}
                style={{
                  color: plan.featured
                    ? "var(--primary-accent, #0d9488)"
                    : undefined,
                  background: !plan.featured
                    ? "var(--primary-gradient, #0d9488)"
                    : undefined,
                }}
              >
                {isRedirecting && selectedPlan === plan.name && (
                  <Loader2 size={18} className="animate-spin" />
                )}
                <span className="flex items-center gap-2">
                  {isAuthenticated &&
                    (plan.name === currentPlan ||
                      (plan.name === "free" && !currentPlan))
                    ? setupReq && plan.name === "free"
                      ? "Continue with Free"
                      : "Active Plan"
                    : plan.buttonText}
                  <ArrowRight className="w-4 h-4" />
                </span>
              </button>
            </div>
          ))}
        </div>

        <div className="mt-16 text-center">
          <div className="inline-flex items-center gap-2 px-6 py-3 bg-secondary/30 rounded-full border border-border/50">
            <CheckCircle
              className="w-4 h-4"
              style={{ color: "var(--primary-accent, #0d9488)" }}
            />
            <p className="text-xs font-bold text-secondary-foreground uppercase tracking-widest">
              Secure Payments Powered by Stripe
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
