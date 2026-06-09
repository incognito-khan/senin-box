"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { organizationService } from "@/lib/organizationService";
import { showToast } from "@/store/slices/toastSlice";
import { fetchUserProfile } from "@/store/slices/authSlice";
import { Building2 as HiOutlineOfficeBuilding, Users as HiOutlineUsers, Check as HiOutlineCheck, ArrowLeft as HiOutlineArrowLeft } from "lucide-react"; // TODO: migrate remaining

const employeeRanges = [
  { label: "1-5", value: 5 },
  { label: "6-10", value: 10 },
  { label: "11-25", value: 25 },
  { label: "26-50", value: 50 },
  { label: "51-100", value: 100 },
  { label: "100+", value: 150 },
];

const subscriptionPlans = [
  {
    id: "free",
    name: "Free",
    price: "$0",
    period: "forever",
    features: [
      "Up to 5 team members",
      "5 GB storage",
      "Basic file sharing",
      "Email support",
    ],
    highlighted: true,
    available: true,
  },
  {
    id: "team",
    name: "Team",
    price: "$12",
    period: "per user/month",
    features: [
      "Up to 25 team members",
      "100 GB storage per user",
      "Advanced sharing controls",
      "Priority support",
      "Team analytics",
    ],
    highlighted: false,
    available: false,
    comingSoon: true,
  },
  {
    id: "organization",
    name: "Organization",
    price: "$25",
    period: "per user/month",
    features: [
      "Unlimited team members",
      "Unlimited storage",
      "Admin controls",
      "SSO integration",
      "Dedicated support",
      "Custom branding",
    ],
    highlighted: false,
    available: false,
    comingSoon: true,
  },
];

export default function CreateOrganizationPage() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const user = useAppSelector((state) => state.auth.user);

  const [step, setStep] = useState(1); // 1: org name, 2: employee count, 3: plan selection
  const [organizationName, setOrganizationName] = useState("");
  const [employeeCount, setEmployeeCount] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState("free");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("authToken");

    if (!token) {
      router.push("/auth/login");
      return;
    }

    // Check if user already has an organization
    if (user?.user_type === "org_admin" || user?.user_type === "org_member") {
      dispatch(
        showToast({
          message: "You are already part of an organization",
          type: "info",
        }),
      );
      router.push("/dashboard/organization");
      return;
    }

    setIsCheckingAuth(false);
  }, [router, user, dispatch]);

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      router.push("/dashboard/settings");
    }
  };

  const handleNext = () => {
    if (step === 1 && organizationName.trim()) {
      setStep(2);
    } else if (step === 2 && employeeCount) {
      setStep(3);
    }
  };

  const handleSetup = async () => {
    if (!organizationName.trim() || !employeeCount) return;

    setIsLoading(true);
    try {
      const result = await organizationService.setupAccountType({
        user_type: "org_admin",
        organization_name: organizationName.trim(),
        employee_count: employeeCount,
        subscription_plan: selectedPlan,
      });

      if (result.success) {
        localStorage.setItem("user", JSON.stringify(result.user));

        dispatch(fetchUserProfile());
        dispatch(
          showToast({
            message: "Organization created successfully!",
            type: "success",
          }),
        );

        router.push("/dashboard/organization?tab=files");
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Failed to create organization",
          type: "error",
        }),
      );
    } finally {
      setIsLoading(false);
    }
  };

  const renderStep = () => {
    switch (step) {
      case 1:
        return (
          <>
            <h2 className="text-2xl font-semibold mb-2">
              Name your organization
            </h2>
            <p className="text-sm text-muted-foreground mb-8">
              This will be visible to your team members.
            </p>

            <div className="mb-6">
              <label className="text-sm font-medium mb-2 block">
                Organization Name
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground">
                  <HiOutlineOfficeBuilding size={20} />
                </span>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Enter organization name"
                  className="w-full border border-border rounded-lg py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-teal-700 bg-background"
                />
              </div>
            </div>

            <button
              onClick={handleNext}
              disabled={!organizationName.trim()}
              className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              Continue
            </button>
          </>
        );

      case 2:
        return (
          <>
            <h2 className="text-2xl font-semibold mb-2">How many employees?</h2>
            <p className="text-sm text-muted-foreground mb-8">
              Select your team size to help us recommend the best plan.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-8">
              {employeeRanges.map((range) => (
                <button
                  key={range.value}
                  onClick={() => setEmployeeCount(range.value)}
                  className={`p-4 rounded-xl border-2 transition-all duration-200 cursor-pointer ${
                    employeeCount === range.value
                      ? "border-teal-600 bg-card"
                      : "border-border hover:border-teal-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <HiOutlineUsers
                      className={`${
                        employeeCount === range.value
                          ? "text-teal-600"
                          : "text-muted-foreground"
                      }`}
                      size={20}
                    />
                    <span
                      className={`font-medium ${
                        employeeCount === range.value ? "text-teal-600" : ""
                      }`}
                    >
                      {range.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            {/* <button
              onClick={handleNext}
              disabled={!employeeCount}
              className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
            </button> */}
            <button
              onClick={handleSetup}
              disabled={isLoading || !employeeCount}
              className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed"
            >
              {isLoading ? "Creating Organization..." : "Create Organization"}
            </button>
          </>
        );

      case 3:
        return (
          <>
            <h2 className="text-2xl font-semibold mb-2">Choose your plan</h2>
            <p className="text-sm text-muted-foreground mb-6">
              Start with Free and upgrade anytime as your team grows.
            </p>

            <div className="space-y-4 mb-6">
              {subscriptionPlans.map((plan) => (
                <div
                  key={plan.id}
                  onClick={() => plan.available && setSelectedPlan(plan.id)}
                  className={`relative p-5 rounded-xl border-2 transition-all duration-200 ${
                    !plan.available
                      ? "opacity-60 cursor-not-allowed bg-muted"
                      : selectedPlan === plan.id
                        ? "border-teal-600 bg-teal-50 dark:bg-teal-950 cursor-pointer"
                        : "border-border hover:border-teal-300 cursor-pointer"
                  }`}
                >
                  {plan.comingSoon && (
                    <span className="absolute top-3 right-3 text-xs bg-muted text-muted-foreground px-2 py-1 rounded-full">
                      Coming Soon
                    </span>
                  )}

                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{plan.name}</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-teal-900 dark:text-teal-600">
                          {plan.price}
                        </span>
                        <span className="text-sm text-muted-foreground">
                          /{plan.period}
                        </span>
                      </div>
                    </div>
                    {plan.available && (
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedPlan === plan.id
                            ? "border-teal-600"
                            : "border-muted-foreground"
                        }`}
                      >
                        {selectedPlan === plan.id && (
                          <div className="w-3 h-3 rounded-full bg-teal-600" />
                        )}
                      </div>
                    )}
                  </div>

                  <ul className="space-y-2">
                    {plan.features.map((feature, idx) => (
                      <li
                        key={idx}
                        className="flex items-center gap-2 text-sm text-muted-foreground"
                      >
                        <HiOutlineCheck
                          className="text-teal-600 flex-shrink-0"
                          size={16}
                        />
                        {feature}
                      </li>
                    ))}
                  </ul>
                </div>
              ))}
            </div>

            <button
              onClick={handleSetup}
              disabled={isLoading}
              className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              {isLoading ? "Creating Organization..." : "Create Organization"}
            </button>
          </>
        );

      default:
        return null;
    }
  };

  if (isCheckingAuth) {
    return (
      <div className="flex items-center justify-center min-h-screen">
        <div className="flex flex-col items-center gap-4">
          <div className="w-12 h-12 border-4 border-teal-200 border-t-teal-700 rounded-full animate-spin"></div>
          <p className="text-muted-foreground">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="px-4 sm:px-10 py-5 sm:py-7 max-w-3xl mx-auto">
      <button
        onClick={handleBack}
        className="flex items-center gap-2 text-muted-foreground hover:text-foreground mb-6 transition-colors"
      >
        <HiOutlineArrowLeft size={20} />
        <span>Back</span>
      </button>

      <div className="mb-8">
        <div className="flex items-center gap-3 mb-6">
          <img src="/logo.png" alt="logo" className="w-10 object-contain" />
          <h1 className="text-3xl font-semibold">Create Organization</h1>
        </div>

        {/* Progress indicator */}
        <div className="flex items-center gap-2 mb-8">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={`h-1 flex-1 rounded-full transition-colors ${
                s <= step ? "bg-teal-600" : "bg-muted"
              }`}
            />
          ))}
        </div>
      </div>

      {renderStep()}
    </div>
  );
}

