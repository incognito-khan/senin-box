"use client";

import { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { Lock as AiOutlineLock } from "lucide-react";
import { kidsVerifyForgotOTP } from "@/lib/kidsService";
import { useRouter, useSearchParams } from "next/navigation";
import { Quote as BiSolidQuoteLeft } from "lucide-react";
import { SiNextdotjs } from "react-icons/si";
import { DiDjango } from "react-icons/di";
import { Swiper, SwiperSlide } from "swiper/react";
import { Autoplay, EffectFade } from "swiper/modules";
import "swiper/css";
import "swiper/css/effect-fade";

const kidsReviews = [
  {
    quote:
      "Senin Kids made it so easy to manage our school's digital resources. The platform is intuitive and the kids absolutely love it!",
    name: "Mrs. Johnson",
    role: "School Principal",
    avatar: "/avatars/principal.jpg",
  },
  {
    quote:
      "My students are more engaged than ever. The interface makes learning fun while keeping everything organized and secure.",
    name: "Mr. Smith",
    role: "5th Grade Teacher",
    avatar: "/avatars/teacher.jpg",
  },
  {
    quote:
      "I love using Senin Kids! It's so easy to find my homework and talk to my friends. The best part is sharing my projects with my class!",
    name: "Emma, Age 10",
    role: "Student",
    avatar: "/avatars/student.jpg",
  },
];

export default function KidsVerifyForgotOTP() {
  const [otp, setOtp] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email");

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError("");
    setMessage("");

    if (!otp) {
      setError("Please enter the verification code");
      return;
    }

    if (!email) {
      setError("Email is missing. Please restart the process.");
      return;
    }

    try {
      setLoading(true);
      const result = await kidsVerifyForgotOTP(email, otp);
      setMessage(result.message || "OTP verified successfully!");

      // Redirect to reset page after a short delay
      setTimeout(() => {
        router.push(
          `/kids/auth/forgot/reset?email=${encodeURIComponent(email)}&otp=${encodeURIComponent(otp)}`,
        );
      }, 1500);
    } catch (err) {
      setError(
        err.response?.data?.error ||
          "Invalid or expired OTP. Please try again.",
      );
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex">
      {/* Left - Form area */}
      <div className="w-full lg:w-1/2 bg-white flex items-center justify-center text-gray-800">
        <div className="max-w-md w-full px-8 py-12">
          <div className="flex items-center gap-3 mb-8">
            <Image
              src="/Senin-Kids-logo.png"
              alt="logo"
              width={40}
              height={40}
              className="object-contain"
            />
            <h1 className="text-3xl font-semibold bg-gradient-to-r from-purple-600 to-purple-800 bg-clip-text text-transparent">
              Senin Kids
            </h1>
          </div>

          <h2 className="text-2xl font-semibold mb-2">Verify OTP</h2>
          <p className="text-sm text-gray-500 mb-6">
            We&apos;ve sent a 6-digit verification code to{" "}
            <span className="font-medium text-purple-600">{email}</span>.
          </p>

          {error && (
            <div className="mb-4 p-3 bg-red-50 border border-red-200 rounded-lg">
              <p className="text-sm text-red-700">{error}</p>
            </div>
          )}

          {message && (
            <div className="mb-4 p-3 bg-green-50 border border-green-200 rounded-lg">
              <p className="text-sm text-green-700">{message}</p>
            </div>
          )}

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="text-xs text-gray-600 mb-1 block">
                Verification Code
              </label>
              <div className="relative">
                <span className="absolute left-3 top-1/2 transform -translate-y-1/2 text-gray-400">
                  <AiOutlineLock />
                </span>
                <input
                  type="text"
                  value={otp}
                  onChange={(e) => setOtp(e.target.value)}
                  placeholder="Enter 6-digit code"
                  className="w-full border rounded-lg py-3 pl-11 pr-4 focus:outline-none focus:ring-2 focus:ring-purple-600 border-gray-200"
                  disabled={loading}
                  maxLength={6}
                />
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full bg-purple-600 text-white py-3 rounded-lg shadow-md hover:bg-purple-700 transition disabled:opacity-50 disabled:cursor-not-allowed text-sm font-medium"
            >
              {loading ? "Verifying..." : "Verify OTP"}
            </button>

            <div className="text-center mt-6">
              <Link
                href="/kids/auth/forgot"
                className="text-sm text-purple-600 font-medium hover:underline"
              >
                Resend code
              </Link>
            </div>
          </form>
        </div>
      </div>

      {/* Right - Promo area */}
      <div className="hidden lg:flex w-1/2 items-stretch justify-center bg-gradient-to-br from-purple-600 via-purple-700 to-purple-800 text-white">
        <div className="max-w-lg w-full px-8 pt-[70px] pb-10 flex flex-col justify-between">
          <div>
            <h1 className="font-inter text-5xl font-normal leading-tight">
              Modern Cloud Platform
              <br /> for Schools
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
                {kidsReviews.map((review, index) => (
                  <SwiperSlide key={index} className="w-full">
                    <div className="w-full transition-opacity duration-700 ease-in-out">
                      <BiSolidQuoteLeft
                        size={22}
                        className="text-purple-200/90"
                      />
                      <p className="text-lg text-purple-100/90 ml-5 mt-1">
                        &quot;{review.quote}&quot;
                      </p>

                      <div className="flex items-center gap-3 mt-7">
                        <div className="w-[50px] h-[50px] rounded-full border-2 border-white bg-purple-500 flex items-center justify-center text-2xl">
                          {index === 0 ? "👩‍💼" : index === 1 ? "👨‍🏫" : "👧"}
                        </div>
                        <div>
                          <div className="text-base font-medium">
                            {review.name}
                          </div>
                          <div className="text-sm text-purple-200">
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
              <div className="flex-1 h-px bg-purple-400" />
              <div className="text-white text-sm uppercase tracking-wider font-semibold">
                Powered By
              </div>
              <div className="flex-1 h-px bg-purple-400" />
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

