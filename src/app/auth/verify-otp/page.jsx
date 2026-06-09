"use client";

import { useState, useEffect } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Mail as AiOutlineMail, Lock as AiOutlineLock, Eye as AiOutlineEye, EyeOff as AiOutlineEyeInvisible } from "lucide-react"; // TODO: migrate remaining
import { FcGoogle } from "react-icons/fc";
import { Apple as FaApple } from "lucide-react";
import { SiNextdotjs } from "react-icons/si";
import { DiDjango } from "react-icons/di";
import { Quote as BiSolidQuoteLeft } from "lucide-react";
import { useAppDispatch } from "@/store/hooks";
import { verifyOTP as verifyOTPAction } from "@/store/slices/authSlice";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import TermsModal from "@/components/auth/TermsCondition";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/effect-fade";
import { reviews } from "@/lib/data/reviews";
import { showToast } from "@/store/slices/toastSlice";
import ReCAPTCHA from "react-google-recaptcha";
import { useRef } from "react";

function VerifyOTPContent() {
  const {
    register,
    handleSubmit,
    formState: { errors },
    watch,
  } = useForm();
  const [showPwd, setShowPwd] = useState(false);
  const [showConPwd, setShowConPwd] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [apiErrors, setApiErrors] = useState({});
  const dispatch = useAppDispatch();
  const router = useRouter();
  const password = watch("password");
  const [showTermsModal, setShowTermsModal] = useState(false);
  const [isChecked, setIsChecked] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState(null);
  const recaptchaRef = useRef(null);
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  console.log(email, "email from verify otp page");

  const handleCheckboxChange = (event) => {
    setIsChecked(event.target.checked);
  };

  async function onSubmit(data) {
    if (!email) return;
    setIsSubmitting(true);
    setApiError("");
    setApiErrors({});
    // setEmailError(null);

    try {
      const result = await dispatch(
        verifyOTPAction({
          userData: {
            email: email,
            otp: data.otp,
          },
          recaptchaToken: recaptchaToken,
        }),
      ).unwrap();
      console.log(result, "result from verify otp");

      dispatch(
        showToast({
          message: result.message || "Email verified successfully",
          type: "success",
        }),
      );

      // success path ONLY - store token and redirect to setup
      if (result?.success) {
        // Store auth token and user
        if (result.token) {
          localStorage.setItem("authToken", result.token);
          localStorage.setItem("user", JSON.stringify(result.user));
        }

        // Check if user has completed setup
        if (result.user?.has_completed_setup) {
          router.push("/dashboard");
        } else {
          router.push("/auth/setup");
        }
      }
      // Reset reCAPTCHA on failure
      if (recaptchaRef.current) {
        recaptchaRef.current.reset();
        setRecaptchaToken(null);
      }

      dispatch(
        showToast({
          message: error?.errors?.email[0] || "Email Verification Failed",
          type: "error",
        }),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <>
      <div className="min-h-screen flex">
        {/* Left - Form area */}
        <div className="w-full lg:w-1/2 bg-white flex items-center justify-center text-gray-800">
          <div className="max-w-md w-full px-8 py-12">
            <div className="flex items-center gap-3 mb-8">
              <img src="/logo.png" alt="logo" className="w-10 object-contain" />
              <h1 className="text-3xl font-semibold">Senin Box</h1>
            </div>

            <h2 className="text-2xl font-semibold mb-2">Verify OTP</h2>
            <p className="text-sm text-gray-500 mb-6">
              Start securely storing, organizing, and sharing your files in the
              cloud.
            </p>

            {apiError && (
              <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
                <p className="text-sm text-red-700">{apiError}</p>
              </div>
            )}

            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Email */}
              {/* <div>
                <label className="text-xs text-gray-600 mb-1 block">
                  Email
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <AiOutlineMail />
                  </span>
                  <input
                    {...register("email", {
                      required: "Email is required",
                      // pattern: {
                      //   value: /^[a-zA-Z0-9._%+-]+@softexsolution\.com$/,
                      //   message: "Only @softexsolution.com emails are allowed",
                      // },
                    })}
                    type="email"
                    placeholder="Enter your email"
                    className={`w-full border rounded-lg py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                      errors.email || apiErrors.email
                        ? "border-red-400"
                        : "border-gray-200"
                    }`}
                  />
                </div>
                {errors.email && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.email.message}
                  </p>
                )}
                {apiErrors.email && (
                  <p className="text-xs text-red-500 mt-1">
                    {apiErrors.email[0]}
                  </p>
                )}
              </div> */}

              {/* Password */}
              <div>
                <label className="text-xs text-gray-600 mb-1 block">OTP</label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <AiOutlineLock />
                  </span>
                  <input
                    {...register("otp", {
                      required: "OTP is required",
                      minLength: {
                        value: 6,
                        message: "OTP must be at least 6 characters",
                      },
                    })}
                    type="text"
                    placeholder="Enter OTP"
                    className={`w-full border rounded-lg py-3 pl-11 pr-11 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                      errors.otp || apiErrors.otp
                        ? "border-red-400"
                        : "border-gray-200"
                    }`}
                  />
                </div>
                {errors.otp && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.otp.message}
                  </p>
                )}
                {apiErrors.otp && (
                  <p className="text-xs text-red-500 mt-1">
                    {apiErrors.otp[0]}
                  </p>
                )}
              </div>

               {/* reCAPTCHA */}
               {process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && (
                <div className="flex justify-center my-4 overflow-hidden rounded-xl">
                  <ReCAPTCHA
                    ref={recaptchaRef}
                    sitekey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}
                    onChange={(token) => setRecaptchaToken(token)}
                  />
                </div>
              )}

              <button
                type="submit"
                disabled={isSubmitting || !recaptchaToken}
                className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isSubmitting ? "Verifying account..." : "Verify account"}
              </button>
            </form>
          </div>
        </div>

        {/* Right - Promo area */}
        <div className="hidden lg:flex w-1/2 items-stretch justify-center bg-linear-to-br from-[#073D44] via-[#153335f3] to-[#245C62] text-white">
          <div className="max-w-[585px] w-full px- pt-[70px] pb-10 flex flex-col justify-between">
            <div className="flex-1">
              <div className="h-full flex flex-col justify-center">
                <h1 className="font-orbitron text-[55px] font-medium leading-tight">
                  Thought of the Day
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
                          <p className="text-4xl text-teal-100/90 ml-5 mt-1">
                            {review.quote}
                          </p>

                          <div className="flex items-center gap-3 mt-7">
                            {/* <img
                                  src={review.avatar}
                                  alt={review.author}
                                  className="w-[50px] h-[50px] rounded-full border-2 border-white object-cover"
                                /> */}
                            <div>
                              <div className="text-xl font-medium">
                                {review.author}
                              </div>
                              {/* <div className="text-sm text-teal-200">
                                    {review.role}
                                  </div> */}
                            </div>
                          </div>
                        </div>
                      </SwiperSlide>
                    ))}
                  </Swiper>
                </div>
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
                <div className="w-[200px]">
                  {/* <SiNextdotjs size={31} />
                        <p className="text-[17px] font-bold">Next js</p> */}
                  <img src="/softex-logo.png" alt="" className="w-full" />
                </div>
                {/* <img className="w-[130px]" src="/contabo.png" alt="contabo" /> */}
                <div className="w-[200px]">
                  {/* <DiDjango size={70} className="" /> */}
                  <img
                    src="/ayesha-solutions-logo.png"
                    alt=""
                    className="w-full"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
      <TermsModal
        isOpen={showTermsModal}
        onClose={() => setShowTermsModal(false)}
        onAccept={setIsChecked}
      />
    </>
  );
}

export default function VerifyOTP() {
  return (
    <AuthGuard>
      <VerifyOTPContent />
    </AuthGuard>
  );
}

