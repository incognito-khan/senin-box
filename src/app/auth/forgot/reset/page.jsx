"use client";

import { useState } from "react";
import Link from "next/link";
import { useForm } from "react-hook-form";
import { Lock as AiOutlineLock, Eye as AiOutlineEye, EyeOff as AiOutlineEyeInvisible } from "lucide-react"; // TODO: migrate remaining
import { useAppDispatch } from "@/store/hooks";
import { resetPassword } from "@/store/slices/authSlice";
import { useRouter, useSearchParams } from "next/navigation";
import { showToast } from "@/store/slices/toastSlice";
import { Quote as BiSolidQuoteLeft } from "lucide-react";
import { SiNextdotjs } from "react-icons/si";
import { DiDjango } from "react-icons/di";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import { reviews } from "@/lib/data/reviews";
import ReCAPTCHA from "react-google-recaptcha";
import { useRef } from "react";

export default function ResetPassword() {
  const {
    register,
    handleSubmit,
    watch,
    formState: { errors },
  } = useForm();
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [showPwd, setShowPwd] = useState(false);
  const [showConfirmPwd, setShowConfirmPwd] = useState(false);
  const [recaptchaToken, setRecaptchaToken] = useState(null);
  const recaptchaRef = useRef(null);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");
  const otp = searchParams.get("otp");

  const password = watch("password");

  async function onSubmit(data) {
    if (!email || !otp) {
      dispatch(
        showToast({
          message: "Reset information is missing. Please restart the process.",
          type: "error",
        }),
      );
      router.push("/auth/forgot");
      return;
    }

    setIsSubmitting(true);
    try {
      const result = await dispatch(
        resetPassword({
          resetData: {
            email,
            otp,
            password: data.password,
            confirm_password: data.confirm_password,
          },
          recaptchaToken: recaptchaToken,
        }),
      ).unwrap();

      dispatch(
        showToast({
          message: result.message || "Password reset successfully",
          type: "success",
        }),
      );

      router.push("/auth/login");
    } catch (error) {
      // Reset reCAPTCHA on failure
      if (recaptchaRef.current) {
        recaptchaRef.current.reset();
        setRecaptchaToken(null);
      }
      dispatch(
        showToast({
          message: error?.error || "Password reset failed. Please try again.",
          type: "error",
        }),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex">
      <div className="w-full lg:w-1/2 bg-white flex items-center justify-center text-gray-800">
        <div className="max-w-md w-full px-8 py-12">
          <div className="flex items-center gap-3 mb-8">
            <img src="/logo.png" alt="logo" className="w-10 object-contain" />
            <h1 className="text-3xl font-semibold">Senin Box</h1>
          </div>

          <h2 className="text-2xl font-semibold mb-2">Set New Password</h2>
          <p className="text-sm text-gray-500 mb-6">
            Please enter your new password below.
          </p>

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {/* New Password */}
            <div>
              <label className="text-xs text-gray-600 mb-1 block">
                New Password
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <AiOutlineLock />
                </span>
                <input
                  {...register("password", {
                    required: "Password is required",
                    minLength: {
                      value: 6,
                      message: "Password must be at least 6 characters",
                    },
                  })}
                  type={showPwd ? "text" : "password"}
                  placeholder="Enter new password"
                  className={`w-full border rounded-lg py-3 pl-11 pr-11 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                    errors.password ? "border-red-400" : "border-gray-200"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowPwd(!showPwd)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showPwd ? (
                    <AiOutlineEyeInvisible size={20} />
                  ) : (
                    <AiOutlineEye size={20} />
                  )}
                </button>
              </div>
              {errors.password && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.password.message}
                </p>
              )}
            </div>

            {/* Confirm Password */}
            <div>
              <label className="text-xs text-gray-600 mb-1 block">
                Confirm Password
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <AiOutlineLock />
                </span>
                <input
                  {...register("confirm_password", {
                    required: "Please confirm your password",
                    validate: (value) =>
                      value === password || "Passwords do not match",
                  })}
                  type={showConfirmPwd ? "text" : "password"}
                  placeholder="Confirm new password"
                  className={`w-full border rounded-lg py-3 pl-11 pr-11 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                    errors.confirm_password
                      ? "border-red-400"
                      : "border-gray-200"
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPwd(!showConfirmPwd)}
                  className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-400 hover:text-gray-600"
                >
                  {showConfirmPwd ? (
                    <AiOutlineEyeInvisible size={20} />
                  ) : (
                    <AiOutlineEye size={20} />
                  )}
                </button>
              </div>
              {errors.confirm_password && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.confirm_password.message}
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
              className="w-full bg-teal-900 text-white py-3 rounded-lg shadow-md hover:opacity-95 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              {isSubmitting ? "Resetting Password..." : "Reset Password"}
            </button>
          </form>
        </div>
      </div>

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
  );
}

