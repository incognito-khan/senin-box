"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { useAppDispatch } from "@/store/hooks";
import { organizationService } from "@/lib/organizationService";
import { showToast } from "@/store/slices/toastSlice";
import { setUser } from "@/store/slices/authSlice";
import { Building2 as HiOutlineOfficeBuilding, Users as HiOutlineUsers, Check as HiOutlineCheck, ArrowLeft as HiOutlineArrowLeft } from "lucide-react"; // TODO: migrate remaining
import { Quote as BiSolidQuoteLeft } from "lucide-react";
import { SiNextdotjs } from "react-icons/si";
import { DiDjango } from "react-icons/di";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import { reviews } from "@/lib/data/reviews";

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

export default function OrganizationSetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const dispatch = useAppDispatch();
  const [step, setStep] = useState(1); // 1: org name, 2: employee count, 3: plan selection
  const [organizationName, setOrganizationName] = useState("");
  const [employeeCount, setEmployeeCount] = useState(null);
  const [selectedPlan, setSelectedPlan] = useState("free");
  const [isLoading, setIsLoading] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);

  useEffect(() => {
    const token = localStorage.getItem("authToken");
    const userStr = localStorage.getItem("user");

    if (!token) {
      router.push("/auth/login");
      return;
    }

    // Check if user has already completed setup
    if (userStr) {
      try {
        const user = JSON.parse(userStr);
        if (user.has_completed_setup) {
          router.push("/dashboard");
          return;
        }
      } catch (e) {
        console.error("Error parsing user data:", e);
      }
    }

    setIsCheckingAuth(false);
  }, [router]);

  const handleBack = () => {
    if (step > 1) {
      setStep(step - 1);
    } else {
      router.push("/auth/setup");
    }
  };

  const handleNext = () => {
    if (step === 1 && organizationName.trim()) {
      setStep(2);
    } else if (step === 2 && employeeCount) {
      router.push("/dashboard/pricing?q=setup&type=org");
      // setStep(3);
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
        // Update user in localStorage and Redux state directly
        localStorage.setItem("user", JSON.stringify(result.user));
        dispatch(setUser(result.user));

        dispatch(
          showToast({
            message: "Organization created successfully!",
            type: "success",
          }),
        );

        // Check if there's an invitation to accept
        const invitationKey = searchParams.get("invitation");
        if (invitationKey) {
          router.push(`/auth/accept-invitation/${invitationKey}`);
        } else {
          router.push("/dashboard/pricing?q=setup&type=org");
        }
      }
    } catch (error) {
      dispatch(
        showToast({
          message: error.message || "Setup failed",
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
            <p className="text-sm text-gray-500 mb-8">
              This will be visible to your team members.
            </p>

            <div className="mb-6">
              <label className="text-sm font-medium text-gray-700 mb-2 block">
                Organization Name
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <HiOutlineOfficeBuilding size={20} />
                </span>
                <input
                  type="text"
                  value={organizationName}
                  onChange={(e) => setOrganizationName(e.target.value)}
                  placeholder="Enter organization name"
                  className="w-full border border-gray-200 rounded-lg py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-teal-700"
                />
              </div>
            </div>

            <button
              onClick={handleNext}
              disabled={!organizationName.trim()}
              className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
            </button>
          </>
        );

      case 2:
        return (
          <>
            <h2 className="text-2xl font-semibold mb-2">How many employees?</h2>
            <p className="text-sm text-gray-500 mb-8">
              Select your team size to help us recommend the best plan.
            </p>

            <div className="grid grid-cols-2 gap-3 mb-8">
              {employeeRanges.map((range) => (
                <button
                  key={range.value}
                  onClick={() => setEmployeeCount(range.value)}
                  className={`p-4 rounded-xl border-2 transition-all duration-200 ${
                    employeeCount === range.value
                      ? "border-teal-600 bg-teal-50"
                      : "border-gray-200 hover:border-teal-300"
                  }`}
                >
                  <div className="flex items-center gap-2">
                    <HiOutlineUsers
                      className={`${
                        employeeCount === range.value
                          ? "text-teal-600"
                          : "text-gray-400"
                      }`}
                      size={20}
                    />
                    <span
                      className={`font-medium ${
                        employeeCount === range.value
                          ? "text-teal-600"
                          : "text-gray-700"
                      }`}
                    >
                      {range.label}
                    </span>
                  </div>
                </button>
              ))}
            </div>

            <button
              onClick={handleSetup}
              disabled={!employeeCount}
              className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
            >
              Continue
            </button>
          </>
        );

      case 3:
        return (
          <>
            <h2 className="text-2xl font-semibold mb-2">Choose your plan</h2>
            <p className="text-sm text-gray-500 mb-6">
              Start with Free and upgrade anytime as your team grows.
            </p>

            <div className="space-y-4 mb-6">
              {subscriptionPlans.map((plan) => (
                <div
                  key={plan.id}
                  onClick={() => plan.available && setSelectedPlan(plan.id)}
                  className={`relative p-5 rounded-xl border-2 transition-all duration-200 ${
                    !plan.available
                      ? "opacity-60 cursor-not-allowed bg-gray-50"
                      : selectedPlan === plan.id
                        ? "border-teal-600 bg-teal-50 cursor-pointer"
                        : "border-gray-200 hover:border-teal-300 cursor-pointer"
                  }`}
                >
                  {plan.comingSoon && (
                    <span className="absolute top-3 right-3 text-xs bg-gray-200 text-gray-600 px-2 py-1 rounded-full">
                      Coming Soon
                    </span>
                  )}

                  <div className="flex items-start justify-between mb-3">
                    <div>
                      <h3 className="font-semibold text-lg">{plan.name}</h3>
                      <div className="flex items-baseline gap-1">
                        <span className="text-2xl font-bold text-teal-900">
                          {plan.price}
                        </span>
                        <span className="text-sm text-gray-500">
                          /{plan.period}
                        </span>
                      </div>
                    </div>
                    {plan.available && (
                      <div
                        className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                          selectedPlan === plan.id
                            ? "border-teal-600"
                            : "border-gray-300"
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
                        className="flex items-center gap-2 text-sm text-gray-600"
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
          <p className="text-gray-600">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen flex">
      {/* Left - Form area */}
      <div className="w-full lg:w-1/2 bg-white flex items-center justify-center text-gray-800">
        <div className="max-w-lg w-full px-8 py-12">
          <button
            onClick={handleBack}
            className="flex items-center gap-2 text-gray-500 hover:text-gray-700 mb-6 transition-colors"
          >
            <HiOutlineArrowLeft size={20} />
            <span>Back</span>
          </button>

          <div className="flex items-center gap-3 mb-8">
            <img src="/logo.png" alt="logo" className="w-10 object-contain" />
            <h1 className="text-3xl font-semibold">Senin Box</h1>
          </div>

          {/* Progress indicator */}
          <div className="flex items-center gap-2 mb-8">
            {[1, 2].map((s) => (
              <div
                key={s}
                className={`h-1 flex-1 rounded-full transition-colors ${
                  s <= step ? "bg-teal-600" : "bg-gray-200"
                }`}
              />
            ))}
          </div>

          {renderStep()}
        </div>
      </div>

      {/* Right - Promo area */}
      <div className="hidden lg:flex w-1/2 items-stretch justify-center bg-linear-to-br from-[#073D44] via-[#153335f3] to-[#245C62] text-white">
        <div className="max-w-lg w-full px- pt-[70px] pb-10 flex flex-col justify-between">
          <div>
            <h1 className="font-inter text-5xl font-normal leading-tight">
              Empower Your
              <br /> Team
            </h1>
            <p className="mt-4 text-lg text-teal-100/90">
              Collaborate securely, share effortlessly, and keep your
              organization&apos;s files organized.
            </p>
            <div className="mt-8 w-full overflow-hidden">
              <Swiper
                modules={[Autoplay, EffectFade]}
                effect="fade"
                fadeEffect={{ crossFade: true }}
                autoplay={{
                  delay: 3700,
                  disableOnInteraction: false,
                }}
                speed={900}
                loop={true}
                slidesPerView={1}
                allowTouchMove={false}
                spaceBetween={40}
                className="w-full"
              >
                {reviews.map((review, index) => (
                  <SwiperSlide key={index} className="w-full">
                    <div className="w-full transition-opacity duration-700 ease-in-out">
                      <BiSolidQuoteLeft
                        size={22}
                        className="text-teal-100/90"
                      />
                      <p className="text-lg text-teal-100/90 ml-5 mt-1">
                        &quot;{review.quote}&quot;
                      </p>

                      <div className="flex items-center gap-3 mt-7">
                        <img
                          src={review.avatar}
                          alt={review.name}
                          className="w-[50px] h-[50px] rounded-full border-2 border-white object-cover"
                        />
                        <div>
                          <div className="text-base font-medium">
                            {review.name}
                          </div>
                          <div className="text-sm text-teal-200">
                            {review.role}
                          </div>
                        </div>
                      </div>
                    </div>
                  </SwiperSlide>
                ))}
              </Swiper>
            </div>
          </div>

          <div className="flex flex-col items-center justify-center w-full">
            <div className="flex items-center gap-3 mt-2 mb-3 w-full">
              <div className="flex-1 h-px bg-gray-400" />
              <div className="text-white text-sm uppercase tracking-wider font-semibold">
                Powered By
              </div>
              <div className="flex-1 h-px bg-gray-400" />
            </div>
            <div className="flex gap-20 text-gray-100 text-sm opacity-90 items-center">
              <div className="flex gap-2 items-center">
                <SiNextdotjs size={31} />
                <p className="text-[17px] font-bold">Next js</p>
              </div>
              <img className="w-[130px]" src="/contabo.png" alt="contabo" />
              <div className="">
                <DiDjango size={70} className="" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

