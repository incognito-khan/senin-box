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
import { useAppDispatch, useAppSelector } from "@/store/hooks";
import { login as loginAction, loginPasskey as loginPasskeyAction, reset2FA } from "@/store/slices/authSlice";
import { useRouter, useSearchParams } from "next/navigation";
import { AuthGuard } from "@/components/auth/AuthGuard";
import { authService } from "@/lib/authService";
import { preProcessAuthenticationOptions, postProcessAuthenticationResponse } from "@/lib/webauthn";
import { Fingerprint as HiFingerPrint } from "lucide-react";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";
import "swiper/css/effect-fade";
import { reviews } from "@/lib/data/reviews";
import { showToast } from "@/store/slices/toastSlice";
import ReCAPTCHA from "react-google-recaptcha";
import { useRef } from "react";

function LoginContent() {
  const {
    register,
    handleSubmit,
    formState: { errors },
    setError,
  } = useForm();
  const [showPwd, setShowPwd] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [apiError, setApiError] = useState("");
  const [twoFactorCode, setTwoFactorCode] = useState("");
  const [loginCredentials, setLoginCredentials] = useState(null);
  const [recaptchaToken, setRecaptchaToken] = useState(null);
  const recaptchaRef = useRef(null);
  const { requires2FA, twoFactorEmail } = useAppSelector((state) => state.auth);
  const dispatch = useAppDispatch();
  const router = useRouter();
  const searchParams = useSearchParams();
  const invitationKey = searchParams.get("invitation");
  const [hasPasskeySetup, setHasPasskeySetup] = useState(false);

  useEffect(() => {
    if (typeof window !== "undefined") {
      setHasPasskeySetup(localStorage.getItem("has_passkey") === "true");
    }
  }, []);

  async function onSubmit(data) {
    setIsSubmitting(true);
    setApiError("");
    
    const emailToUse = requires2FA ? loginCredentials?.email : data?.email;
    const passwordToUse = requires2FA ? loginCredentials?.password : data?.password;

    console.log("Submitting login:", { requires2FA, loginCredentials, data, emailToUse, passwordToUse, twoFactorCode });

    try {
      const resultAction = await dispatch(
        loginAction({ 
          email: emailToUse, 
          password: passwordToUse,
          twoFactorCode: requires2FA ? twoFactorCode : null,
          recaptchaToken: recaptchaToken
        }),
      ).unwrap();

      if (resultAction?.requires_2fa) {
        setLoginCredentials({ email: data.email, password: data.password });
        setIsSubmitting(false);
        dispatch(showToast({ message: "Please enter your 2FA code", type: "info" }));
        return;
      }

      dispatch(
        showToast({
          message: "Login Successful",
          type: "success",
        }),
      );

      // If there's a pending invitation from the server, redirect to accept it
      if (resultAction?.pending_invitation) {
        router.push(
          `/auth/accept-invitation/${resultAction.pending_invitation}`,
        );
        return;
      }

      // If there's an invitation key in URL, redirect to accept invitation
      if (invitationKey) {
        const type = searchParams.get("type") || "org";
        if (type === "family") {
          router.push(`/family/accept-invitation/${invitationKey}`);
        } else {
          router.push(`/auth/accept-invitation/${invitationKey}`);
        }
        return;
      }

      // Check if user has completed account setup
      if (!resultAction?.user?.has_completed_setup) {
        router.push("/auth/setup");
        return;
      }

      // Redirect based on user's start page preference
      if (resultAction?.user?.start_page === "my_box") {
        router.push("/dashboard/my-box");
      } else if (resultAction?.user?.start_page === "home") {
        router.push("/dashboard");
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      console.error(error);
      // Reset reCAPTCHA on failure
      if (recaptchaRef.current) {
        recaptchaRef.current.reset();
        setRecaptchaToken(null);
      }
      
      dispatch(
        showToast({
          message: error?.message || "Enter correct credentials",
          type: "error",
        }),
      );
      setApiError("An error occurred during login");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handlePasskeyLogin() {
    setIsSubmitting(true);
    setApiError("");
    try {
      const beginRes = await authService.loginPasskeyBegin();
      if (!beginRes.success) {
        throw new Error(beginRes.message || "Failed to initiate passkey login");
      }

      const options = preProcessAuthenticationOptions(beginRes.options);
      const credential = await navigator.credentials.get(options);
      if (!credential) {
        throw new Error("Passkey login was cancelled");
      }

      const postProcessedCredential = postProcessAuthenticationResponse(credential);
      
      const resultAction = await dispatch(
        loginPasskeyAction({ credential: postProcessedCredential })
      ).unwrap();

      dispatch(
        showToast({
          message: "Login Successful",
          type: "success",
        }),
      );

      // If there's a pending invitation from the server, redirect to accept it
      if (resultAction?.pending_invitation) {
        router.push(
          `/auth/accept-invitation/${resultAction.pending_invitation}`,
        );
        return;
      }

      // If there's an invitation key in URL, redirect to accept invitation
      if (invitationKey) {
        const type = searchParams.get("type") || "org";
        if (type === "family") {
          router.push(`/family/accept-invitation/${invitationKey}`);
        } else {
          router.push(`/auth/accept-invitation/${invitationKey}`);
        }
        return;
      }

      // Check if user has completed account setup
      if (!resultAction?.user?.has_completed_setup) {
        router.push("/auth/setup");
        return;
      }

      // Redirect based on user's start page preference
      if (resultAction?.user?.start_page === "my_box") {
        router.push("/dashboard/my-box");
      } else if (resultAction?.user?.start_page === "home") {
        router.push("/dashboard");
      } else {
        router.push("/dashboard");
      }
    } catch (error) {
      console.error(error);
      dispatch(
        showToast({
          message: error?.message || "Failed to log in with passkey",
          type: "error",
        }),
      );
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen flex">
      {/* Left - Form area */}
      <div className="w-full lg:w-1/2 bg-white flex items-center justify-center text-gray-800">
        <div className="max-w-md w-full px-8 py-12">
          <div className="flex items-center gap-3 mb-8">
            <img src="/logo.png" alt="logo" className="w-10 object-contain" />
            <h1 className="text-3xl font-semibold">Senin Box</h1>
          </div>

          <h2 className="text-2xl font-semibold mb-2">Welcome Back!</h2>
          <p className="text-sm text-gray-500 mb-6">
            Access your secure cloud storage and continue working across your
            files, photos, and projects anytime, anywhere.
          </p>

          {apiError && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{apiError}</p>
            </div>
          )}

          <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
            {!requires2FA ? (
              <>
                {/* Email */}
                <div>
                  <label className="text-xs text-gray-600 mb-1 block">Email</label>
                  <div className="relative">
                    <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                      <AiOutlineMail />
                    </span>
                    <input
                      {...register("email", {
                        required: "Email is required",
                      })}
                      type="email"
                      placeholder="Enter your email"
                      className={`w-full border rounded-lg py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                        errors.email ? "border-red-400" : "border-gray-200"
                      }`}
                    />
                  </div>
                  {errors.email && (
                    <p className="text-xs text-red-500 mt-1">
                      {errors.email.message}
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
                      })}
                      type={showPwd ? "text" : "password"}
                      placeholder="Enter your password"
                      className={`w-full border rounded-lg py-3 pl-11 pr-11 focus:outline-none focus:ring-2 focus:ring-teal-700 ${
                        errors.password ? "border-red-400" : "border-gray-200"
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
                  <div className="text-right mt-2">
                    <a
                      href="/auth/forgot"
                      className="text-sm text-teal-700 hover:underline"
                    >
                      Forgot Password?
                    </a>
                  </div>
                </div>
              </>
            ) : (
              <div className="animate-in fade-in slide-in-from-right-4 duration-500">
                <div className="bg-indigo-50 border border-indigo-100 rounded-2xl p-6 mb-6">
                  <h3 className="text-indigo-900 font-bold mb-1 flex items-center gap-2">
                    <div className="w-2 h-2 rounded-full bg-indigo-500 animate-pulse" />
                    Two-Factor Authentication
                  </h3>
                  <p className="text-xs text-indigo-700/70 font-medium">
                    Your account is protected. Please enter the 6-digit code from your authenticator app for <strong>{twoFactorEmail}</strong>.
                  </p>
                </div>
                
                <div>
                  <label className="text-xs text-gray-600 mb-1 block uppercase tracking-widest font-black">Verification Code</label>
                  <input
                    type="text"
                    value={twoFactorCode}
                    onChange={(e) => setTwoFactorCode(e.target.value.replace(/\D/g, '').slice(0, 6))}
                    placeholder="000000"
                    className="w-full border-2 border-indigo-100 rounded-xl py-4 text-center text-3xl font-black tracking-[0.5em] focus:outline-none focus:border-indigo-600 focus:ring-4 focus:ring-indigo-600/5 transition-all"
                    maxLength={6}
                    autoFocus
                  />
                  <button
                    type="button"
                    onClick={() => dispatch(reset2FA())}
                    className="text-xs text-indigo-600 font-bold hover:underline mt-4 block mx-auto"
                  >
                    ← Back to Login
                  </button>
                </div>
              </div>
            )}

            {/* reCAPTCHA */}
            {!requires2FA && process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY && (
              <div className="flex justify-center my-4 overflow-hidden rounded-xl">
                <ReCAPTCHA
                  ref={recaptchaRef}
                  sitekey={process.env.NEXT_PUBLIC_RECAPTCHA_SITE_KEY}
                  onChange={(token) => setRecaptchaToken(token)}
                />
              </div>
            )}

            <button
              type={requires2FA ? "button" : "submit"}
              onClick={requires2FA ? () => onSubmit({}) : undefined}
              disabled={isSubmitting || (requires2FA && twoFactorCode.length !== 6) || (!requires2FA && !recaptchaToken)}
              className={`w-full py-4 rounded-xl shadow-lg transition-all font-black text-white ${
                requires2FA 
                  ? 'bg-indigo-600 hover:bg-indigo-700 shadow-indigo-600/20' 
                  : 'bg-teal-900 hover:bg-black shadow-teal-900/20'
              } disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]`}
            >
              {isSubmitting 
                ? (requires2FA ? "Verifying..." : "Signing In...") 
                : (requires2FA ? "Verify Code" : "Sign In")}
            </button>

            {!requires2FA && hasPasskeySetup && (
              <>
                <div className="flex items-center gap-3 mt-4">
                  <div className="flex-1 h-px bg-gray-200" />
                  <div className="text-gray-400 text-xs font-bold uppercase tracking-wider">or secure passwordless</div>
                  <div className="flex-1 h-px bg-gray-200" />
                </div>

                <div className="mt-4">
                  <button
                    type="button"
                    onClick={handlePasskeyLogin}
                    disabled={isSubmitting}
                    className="w-full border-2 border-indigo-600/10 hover:border-indigo-600/20 bg-linear-to-br from-indigo-500/5 to-purple-500/5 hover:from-indigo-500/10 hover:to-purple-500/10 text-indigo-700 py-3.5 rounded-xl font-bold transition-all flex items-center justify-center gap-2 shadow-lg shadow-indigo-500/5 disabled:opacity-50 disabled:cursor-not-allowed active:scale-[0.98]"
                  >
                    <HiFingerPrint size={20} className="text-indigo-600" />
                    <span>Sign in with Passkey</span>
                  </button>
                </div>
              </>
            )}

            <p className="text-center text-sm text-gray-500 mt-2 flex gap-2 items-center justify-center">
              Don&apos;t have an Account?{" "}
              <Link href="/auth/sign-up" className="text-teal-700 font-medium">
                Sign Up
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

export default function Login() {
  return (
    <AuthGuard>
      <LoginContent />
    </AuthGuard>
  );
}

