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
import { signup as signupAction } from "@/store/slices/authSlice";
import { useRouter } from "next/navigation";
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

function SignUpContent() {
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

  const handleCheckboxChange = (event) => {
    setIsChecked(event.target.checked);
  };

  //   async function onSubmit(data) {
  //     setIsSubmitting(true);
  //     setApiError("");
  //     setApiErrors({});
  //     try {
  //       const resultAction = await dispatch(
  //         signupAction({
  //           email: data.email,
  //           firstName: data.firstName,
  //           lastName: data.lastName,
  //           password: data.password,
  //           confirmPassword: data.confirmPassword,
  //         })
  //       ).unwrap();
  //       console.log(resultAction, "resultAction from signup page");

  //       if (signupAction.fulfilled.match(resultAction)) {
  //         if (resultAction?.user?.start_page === "my_box") {
  //           router.push("/dashboard/my-box");
  //         } else if (resultAction?.user?.start_page === "home") {
  //           router.push("/dashboard");
  //         }
  //       } else {
  //         if (resultAction.payload?.errors) {
  //           setApiErrors(resultAction.payload.errors);
  //         } else {
  //           setApiError(resultAction.payload?.message || "Signup failed");
  //         }
  //       }
  //     } catch (error) {
  //       setApiErrors(error.errors);
  //       console.error(error);
  //     } finally {
  //       setIsSubmitting(false);
  //     }
  //   }

  async function onSubmit(data) {
    setIsSubmitting(true);
    setApiError("");
    setApiErrors({});
    // setEmailError(null);

    try {
      const result = await dispatch(
        signupAction({
          userData: {
            email: data.email,
            firstName: data.firstName,
            lastName: data.lastName,
            password: data.password,
            confirmPassword: data.confirmPassword,
          },
          recaptchaToken: recaptchaToken,
        }),
      ).unwrap();

      dispatch(
        showToast({
          message: result.message || "Email sent to email",
          type: "success",
        }),
      );

      // success path ONLY
      if (result?.email) {
        router.push(`/auth/verify-otp?email=${result?.email}`);
      }
      // Reset reCAPTCHA on failure
      if (recaptchaRef.current) {
        recaptchaRef.current.reset();
        setRecaptchaToken(null);
      }

      dispatch(
        showToast({
          message: error?.errors?.email[0] || "Signup Failed",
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

            <h2 className="text-2xl font-semibold mb-2">Create your account</h2>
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
              {/* First + Last Name in a row */}
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-xs text-gray-600 mb-1 block">
                    First name
                  </label>
                  <input
                    {...register("firstName", {
                      required: "First name is required",
                    })}
                    type="text"
                    placeholder="First name"
                    className={`w-full border rounded-lg py-3 px-3 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                      errors.firstName || apiErrors.first_name
                        ? "border-red-400"
                        : "border-gray-200"
                    }`}
                  />
                  {errors.firstName && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.firstName.message}
                    </p>
                  )}
                  {apiErrors.first_name && (
                    <p className="text-xs text-red-500 mt-1">
                      {apiErrors.first_name[0]}
                    </p>
                  )}
                </div>

                <div>
                  <label className="text-xs text-gray-600 mb-1 block">
                    Last name
                  </label>
                  <input
                    {...register("lastName", {
                      required: "Last name is required",
                    })}
                    type="text"
                    placeholder="Last name"
                    className={`w-full border rounded-lg py-3 px-3 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                      errors.lastName || apiErrors.last_name
                        ? "border-red-400"
                        : "border-gray-200"
                    }`}
                  />
                  {errors.lastName && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.lastName.message}
                    </p>
                  )}
                  {apiErrors.last_name && (
                    <p className="text-xs text-red-500 mt-1">
                      {apiErrors.last_name[0]}
                    </p>
                  )}
                </div>
              </div>

              {/* Email */}
              <div>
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
              </div>

              {/* Password */}
              <div>
                <label className="text-xs text-gray-600 mb-1 block">
                  Password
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
                      pattern: {
                        value: /^(?=.*[A-Z])(?=.*\d).{6,}$/,
                        message:
                          "Password must contain at least 1 capital letter and 1 number",
                      },
                    })}
                    type={showPwd ? "text" : "password"}
                    placeholder="Create a password"
                    className={`w-full border rounded-lg py-3 pl-11 pr-11 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                      errors.password || apiErrors.password
                        ? "border-red-400"
                        : "border-gray-200"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPwd((s) => !s)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"
                  >
                    {showPwd ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
                  </button>
                </div>
                {errors.password && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.password.message}
                  </p>
                )}
                {apiErrors.password && (
                  <p className="text-xs text-red-500 mt-1">
                    {apiErrors.password[0]}
                  </p>
                )}
              </div>

              {/* Confirm Password */}
              <div>
                <label className="text-xs text-gray-600 mb-1 block">
                  Confirm password
                </label>
                <div className="relative">
                  <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                    <AiOutlineLock />
                  </span>
                  <input
                    {...register("confirmPassword", {
                      required: "Please confirm your password",
                      validate: (value) =>
                        value === password || "Passwords do not match",
                    })}
                    type={showConPwd ? "text" : "password"}
                    placeholder="Confirm your password"
                    className={`w-full border rounded-lg py-3 pl-11 pr-11 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                      errors.confirmPassword || apiErrors.confirm_password
                        ? "border-red-400"
                        : "border-gray-200"
                    }`}
                  />
                  <button
                    type="button"
                    onClick={() => setShowConPwd((s) => !s)}
                    className="absolute right-3 top-1/2 transform -translate-y-1/2 text-gray-500"
                  >
                    {showConPwd ? <AiOutlineEyeInvisible /> : <AiOutlineEye />}
                  </button>
                </div>
                {errors.confirmPassword && (
                  <p className="text-xs text-red-500 mt-1">
                    {errors.confirmPassword.message}
                  </p>
                )}
                {apiErrors.confirm_password && (
                  <p className="text-xs text-red-500 mt-1">
                    {apiErrors.confirm_password[0]}
                  </p>
                )}
              </div>

              {/* Terms checkbox (rounded) */}
              <div className="flex items-start gap-3 mt-1">
                <label className="flex items-center cursor-pointer select-none">
                  <input
                    {...register("terms", {
                      required: "You must accept terms and conditions",
                    })}
                    type="checkbox"
                    checked={isChecked}
                    onChange={handleCheckboxChange}
                    className="h-[15px] w-[15px] rounded-full border-gray-300 text-teal-700 focus:ring-2 focus:ring-teal-200"
                  />
                  <span className="ml-3 text-sm text-gray-600">
                    I agree to the{" "}
                    <button
                      type="button"
                      onClick={() => setShowTermsModal(true)}
                      className="text-teal-700 hover:underline cursor-pointer"
                    >
                      Terms & Conditions
                    </button>
                  </span>
                </label>
              </div>
              {errors.terms && (
                <p className="text-xs text-red-500 mt-1">
                  {errors.terms.message}
                </p>
              )}

              {/* reCAPTCHA */}
              {process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && (
                <div className="flex justify-center my-4 overflow-hidden rounded-xl scale-90">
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
                {isSubmitting ? "Creating account..." : "Create account"}
              </button>

              <div className="flex items-center gap-3 mt-2">
                <div className="flex-1 h-px bg-gray-400" />
                <div className="text-gray-700 text-sm">OR</div>
                <div className="flex-1 h-px bg-gray-400" />
              </div>

              <p className="text-center text-sm text-gray-500 mt-4 flex gap-2 items-center justify-center">
                Already have an account?
                <Link
                  href="/auth/login"
                  className="text-teal-700 font-medium ml-1"
                >
                  Sign In
                </Link>
              </p>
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
        isSignupPage={true}
      />
    </>
  );
}

export default function SignUp() {
  return (
    <AuthGuard>
      <SignUpContent />
    </AuthGuard>
  );
}

