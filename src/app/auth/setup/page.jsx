"use client";

import { useState, useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { User as HiOutlineUser, Building2 as HiOutlineOfficeBuilding, Users as HiOutlineUserGroup } from "lucide-react"; // TODO: migrate remaining
import { Quote as BiSolidQuoteLeft } from "lucide-react";
import { SiNextdotjs } from "react-icons/si";
import { DiDjango } from "react-icons/di";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import { reviews } from "@/lib/data/reviews";

export default function AccountSetupPage() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const [selectedType, setSelectedType] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [shouldRender, setShouldRender] = useState(false);

  // Check if user came from OTP verification and hasn't completed setup
  useEffect(() => {
    let isMounted = true;

    const checkAuth = () => {
      const token = localStorage.getItem("authToken");
      const userStr = localStorage.getItem("user");

      if (!token) {
        router.push("/auth/login");
        return false;
      }

      // Check if user has already completed setup
      if (userStr) {
        try {
          const user = JSON.parse(userStr);
          if (user.has_completed_setup) {
            // User has already completed setup, redirect to dashboard
            router.push("/dashboard");
            return false;
          }
        } catch (e) {
          console.error("Error parsing user data:", e);
        }
      }

      return true;
    };

    const canRender = checkAuth();
    if (canRender && isMounted) {
      // eslint-disable-next-line react-hooks/set-state-in-effect
      setShouldRender(true);
      setIsLoading(false);
    }

    return () => {
      isMounted = false;
    };
  }, [router]);

  const handleContinue = () => {
    if (selectedType === "personal") {
      // router.push("/auth/setup/personal");
      router.push("/dashboard/pricing?q=setup&type=personal");
    } else if (selectedType === "organization") {
      router.push("/auth/setup/organization");
    } else if (selectedType === "family") {
      router.push("/auth/setup/family");
    }
  };

  if (isLoading) {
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
          <div className="flex items-center gap-3 mb-8">
            <img src="/logo.png" alt="logo" className="w-10 object-contain" />
            <h1 className="text-3xl font-semibold">Senin Box</h1>
          </div>

          <h2 className="text-2xl font-semibold mb-2">
            How will you use Senin Box?
          </h2>
          <p className="text-sm text-gray-500 mb-8">
            Choose how you&apos;d like to get started. You can always change
            this later.
          </p>

          <div className="space-y-4">
            {/* Personal Use Option */}
            <div
              onClick={() => setSelectedType("personal")}
              className={`relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                selectedType === "personal"
                  ? "border-teal-600 bg-teal-50"
                  : "border-gray-200 hover:border-teal-300 hover:bg-gray-50"
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`p-3 rounded-lg ${
                    selectedType === "personal"
                      ? "bg-teal-600 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <HiOutlineUser size={24} />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg mb-1">
                    For Personal Use
                  </h3>
                  <p className="text-sm text-gray-500">
                    Store, organize, and access your personal files from
                    anywhere. Perfect for individuals.
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    selectedType === "personal"
                      ? "border-teal-600"
                      : "border-gray-300"
                  }`}
                >
                  {selectedType === "personal" && (
                    <div className="w-3 h-3 rounded-full bg-teal-600" />
                  )}
                </div>
              </div>
            </div>

            {/* Organization Option */}
            <div
              onClick={() => setSelectedType("organization")}
              className={`relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                selectedType === "organization"
                  ? "border-teal-600 bg-teal-50"
                  : "border-gray-200 hover:border-teal-300 hover:bg-gray-50"
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`p-3 rounded-lg ${
                    selectedType === "organization"
                      ? "bg-teal-600 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <HiOutlineOfficeBuilding size={24} />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg mb-1">
                    For Your Organization
                  </h3>
                  <p className="text-sm text-gray-500">
                    Collaborate with your team, manage access, and keep your
                    organization&apos;s files secure.
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    selectedType === "organization"
                      ? "border-teal-600"
                      : "border-gray-300"
                  }`}
                >
                  {selectedType === "organization" && (
                    <div className="w-3 h-3 rounded-full bg-teal-600" />
                  )}
                </div>
              </div>
            </div>

            {/* Family Option */}
            <div
              onClick={() => setSelectedType("family")}
              className={`relative p-6 rounded-xl border-2 cursor-pointer transition-all duration-200 ${
                selectedType === "family"
                  ? "border-teal-600 bg-teal-50"
                  : "border-gray-200 hover:border-teal-300 hover:bg-gray-50"
              }`}
            >
              <div className="flex items-start gap-4">
                <div
                  className={`p-3 rounded-lg ${
                    selectedType === "family"
                      ? "bg-teal-600 text-white"
                      : "bg-gray-100 text-gray-600"
                  }`}
                >
                  <HiOutlineUserGroup size={24} />
                </div>
                <div className="flex-1">
                  <h3 className="font-semibold text-lg mb-1">
                    For Your Family
                  </h3>
                  <p className="text-sm text-gray-500">
                    Share and manage files with your family members in a secure
                    private space.
                  </p>
                </div>
                <div
                  className={`w-5 h-5 rounded-full border-2 flex items-center justify-center ${
                    selectedType === "family"
                      ? "border-teal-600"
                      : "border-gray-300"
                  }`}
                >
                  {selectedType === "family" && (
                    <div className="w-3 h-3 rounded-full bg-teal-600" />
                  )}
                </div>
              </div>
            </div>
          </div>

          <button
            onClick={handleContinue}
            disabled={!selectedType}
            className="w-full mt-8 bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
          >
            Continue
          </button>
        </div>
      </div>

      {/* Right - Promo area */}
      <div className="hidden lg:flex w-1/2 items-stretch justify-center bg-linear-to-br from-[#073D44] via-[#153335f3] to-[#245C62] text-white">
        <div className="max-w-lg w-full px- pt-[70px] pb-10 flex flex-col justify-between">
          <div>
            <h1 className="font-inter text-5xl font-normal leading-tight">
              Secure Simple Cloud
              <br /> Storage
            </h1>
            <div className="mt-6 w-full overflow-hidden">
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

