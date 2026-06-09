"use client";

import React, { useState, useEffect } from "react";
import {
  Star,
  Quote,
  Send,
  MessageSquare,
  User,
  ChevronLeft,
  ChevronRight,
  ThumbsUp,
  ThumbsDown,
  X,
  Plus,
} from "lucide-react";
import dynamic from "next/dynamic";
const Swiper = dynamic(() => import("swiper/react").then(m => m.Swiper), { ssr: false });
const SwiperSlide = dynamic(() => import("swiper/react").then(m => m.SwiperSlide), { ssr: false });
// swiper modules loaded dynamically with Swiper
import { useAppSelector, useAppDispatch } from "@/store/hooks";
import { showToast } from "@/store/slices/toastSlice";
import { useRouter } from "next/navigation";

// Import Swiper styles
import "swiper/css";
import "swiper/css/navigation";
import "swiper/css/pagination";

export const TestimonialsSection = () => {
  const dispatch = useAppDispatch();
  const router = useRouter();
  const { isAuthenticated } = useAppSelector((state) => state.auth);

  const [testimonials, setTestimonials] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Feedback form state
  const [step, setStep] = useState("initial");
  const [type, setType] = useState("feedback");
  const [message, setMessage] = useState("");
  const [category, setCategory] = useState(null);
  const [environment, setEnvironment] = useState(null);
  const [platform, setPlatform] = useState(null);

  const DUMMY_FEEDBACKS = [
    {
      id: "d1",
      message:
        "Senin Box has completely changed how I organize my work files. The AI summaries are just incredible!",
      user_name: "Sarah Jenkins",
      created_at: null,
    },
    {
      id: "d2",
      message:
        "The most secure cloud I've ever used. The private chat feature is a lifesaver for family coordination.",
      user_name: "Michael Ross",
      created_at: null,
    },
    {
      id: "d3",
      message:
        "I love the clean UI and how fast everything syncs. 25GB free is a huge plus!",
      user_name: "David K.",
      created_at: null,
    },
    {
      id: "d4",
      message:
        "Finally a cloud storage that feels personal. The customization options are top-notch.",
      user_name: "Elena Sorokin",
      created_at: null,
    },
    {
      id: "d5",
      message:
        "Great for my school projects. Uploading assignments and getting AI insights helps me study better.",
      user_name: "Jason Miller",
      created_at: null,
    },
  ];

  useEffect(() => {
    fetchTestimonials();
  }, []);

  const fetchTestimonials = async () => {
    try {
      const backendUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const response = await fetch(`${backendUrl}/feedback/testimonials/`).then(r => r.json());
      const realData = response.data || [];

      // Combine real data with dummies to always show 5 items
      const combined = [...realData, ...DUMMY_FEEDBACKS].slice(0, 5);
      setTestimonials(combined);
    } catch (error) {
      console.error("Error fetching testimonials:", error);
      setTestimonials(DUMMY_FEEDBACKS);
    } finally {
      setIsLoading(false);
    }
  };

  const handleOpenModal = () => {
    if (!isAuthenticated) {
      dispatch(
        showToast({
          message: "Please log in to share your experience",
          type: "info",
        }),
      );
      router.push("/auth/login");
      return;
    }
    setIsModalOpen(true);
  };

  const resetForm = () => {
    setStep("initial");
    setType("feedback");
    setMessage("");
    setCategory(null);
    setEnvironment(null);
    setPlatform(null);
    setIsModalOpen(false);
  };

  const handleSubmit = async () => {
    if (!message.trim()) {
      dispatch(
        showToast({ message: "Please enter your message", type: "error" }),
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const payload = {
        type,
        message,
        ...(category && { category }),
        ...(environment && { environment }),
        ...(platform && { platform }),
      };
      const backendUrl =
        process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000";
      const authToken = localStorage.getItem("authToken");

      await fetch(`${backendUrl}/feedback/`, { method: "POST", body: JSON.stringify(payload, {
        headers: { Authorization: `Token ${authToken}` },
      }) }).then(r => r.json());

      dispatch(
        showToast({
          message:
            type === "feedback"
              ? "Thank you for your feedback!"
              : "Thank you for reaching out! Your Query will be resolved within 48 hours",
          type: "success",
        }),
      );
      resetForm();
      fetchTestimonials(); // Refresh testimonials
    } catch (error) {
      console.error("Error submitting feedback:", error);
      dispatch(
        showToast({
          message: "Failed to submit. Please try again.",
          type: "error",
        }),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <section className="py-24 px-4 sm:px-6 relative overflow-hidden bg-background">
      {/* Background Decorations */}
      <div className="absolute top-0 left-0 w-full h-full pointer-events-none opacity-20">
        <div className="absolute top-1/4 -left-20 w-96 h-96 bg-teal-500 rounded-full blur-[120px]" />
        <div className="absolute bottom-1/4 -right-20 w-96 h-96 bg-blue-500 rounded-full blur-[120px]" />
      </div>

      <div className="max-w-7xl mx-auto relative z-10">
        <div className="text-center mb-16">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-teal-500/10 text-teal-600 dark:text-teal-400 text-sm font-medium mb-4">
            <Star className="w-4 h-4 fill-current" />
            <span>User Testimonials</span>
          </div>
          <h2 className="text-4xl sm:text-5xl font-bold mb-6 tracking-tight">
            Loved by Thousands of{" "}
            <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-blue-600">
              Users
            </span>
          </h2>
          <p className="text-lg text-secondary-foreground max-w-2xl mx-auto">
            Discover why users trust Senin Box for their secure cloud storage,
            collaboration, and private communication needs.
          </p>
        </div>

        {isLoading ? (
          <div className="flex justify-center items-center h-64">
            <div className="relative">
              <div className="w-16 h-16 rounded-full border-4 border-teal-500/20 border-t-teal-500 animate-spin"></div>
              <div className="absolute inset-0 flex items-center justify-center">
                <div className="w-8 h-8 bg-teal-500/10 rounded-full animate-pulse"></div>
              </div>
            </div>
          </div>
        ) : testimonials.length > 0 ? (
          <div className="relative px-4 sm:px-12">
            <Swiper
              modules={[Autoplay, Navigation, Pagination]}
              spaceBetween={30}
              slidesPerView={1}
              breakpoints={{
                640: { slidesPerView: 1 },
                768: { slidesPerView: 2 },
                1024: { slidesPerView: 3 },
              }}
              autoplay={{ delay: 6000, disableOnInteraction: false }}
              navigation={{
                prevEl: ".prev-btn",
                nextEl: ".next-btn",
              }}
              pagination={{ clickable: true, el: ".swiper-pagination-custom" }}
              className="pb-20"
            >
              {testimonials.map((item) => (
                <SwiperSlide key={item.id} className="h-auto">
                  <div className="h-full bg-gradient-to-b from-card/80 to-card/40 backdrop-blur-xl p-8 rounded-[2.5rem] border border-border/50 hover:border-teal-500/40 transition-all duration-500 group flex flex-col shadow-lg hover:shadow-2xl hover:shadow-teal-500/5 relative overflow-hidden">
                    {/* Background accent */}
                    <div className="absolute -right-8 -top-8 w-24 h-24 bg-teal-500/5 rounded-full blur-2xl group-hover:bg-teal-500/10 transition-colors" />

                    <div className="mb-6 flex justify-between items-start relative z-10">
                      <div className="flex gap-0.5 text-yellow-500">
                        {[...Array(5)].map((_, i) => (
                          <Star
                            key={i}
                            className="w-4 h-4 fill-current drop-shadow-[0_0_8px_rgba(234,179,8,0.4)]"
                          />
                        ))}
                      </div>
                      <div className="p-2 bg-teal-500/10 rounded-xl">
                        <Quote className="w-5 h-5 text-teal-600" />
                      </div>
                    </div>

                    <p className="text-foreground/90 text-lg leading-relaxed mb-8 flex-grow relative z-10 font-medium italic">
                      "{item.message}"
                    </p>

                    <div className="flex items-center gap-4 pt-6 border-t border-border/30 relative z-10">
                      <div className="relative">
                        <div className="w-14 h-14 rounded-2xl bg-gradient-to-br from-teal-500 to-blue-600 flex items-center justify-center text-white shadow-lg shadow-teal-500/30 transform group-hover:rotate-6 transition-transform">
                          <User className="w-7 h-7" />
                        </div>
                        <div className="absolute -bottom-1 -right-1 w-5 h-5 bg-green-500 border-2 border-card rounded-full flex items-center justify-center">
                          <div className="w-2 h-2 bg-white rounded-full animate-pulse"></div>
                        </div>
                      </div>
                      <div>
                        <h4 className="font-bold text-lg text-foreground group-hover:text-teal-600 transition-colors">
                          {item.user_name || "Happy User"}
                        </h4>
                        {!item.id?.toString().startsWith("d") && (
                          <div className="flex items-center gap-2">
                            <span className="text-xs font-semibold px-2 py-0.5 rounded-full bg-teal-500/10 text-teal-600">
                              Verified
                            </span>
                            <span className="text-xs text-secondary-foreground">
                              {item.created_at
                                ? new Date(item.created_at).toLocaleDateString(
                                    undefined,
                                    { month: "short", year: "numeric" },
                                  )
                                : "Recent"}
                            </span>
                          </div>
                        )}
                      </div>
                    </div>
                  </div>
                </SwiperSlide>
              ))}
            </Swiper>

            {/* Custom Navigation */}
            <button className="prev-btn absolute left-0 top-[40%] -translate-y-1/2 z-20 w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-teal-600 hover:text-white transition-all shadow-2xl hover:shadow-teal-500/20 disabled:opacity-30 group">
              <ChevronLeft className="w-7 h-7 group-hover:-translate-x-0.5 transition-transform" />
            </button>
            <button className="next-btn absolute right-0 top-[40%] -translate-y-1/2 z-20 w-14 h-14 rounded-2xl bg-card border border-border flex items-center justify-center text-foreground hover:bg-teal-600 hover:text-white transition-all shadow-2xl hover:shadow-teal-500/20 disabled:opacity-30 group">
              <ChevronRight className="w-7 h-7 group-hover:translate-x-0.5 transition-transform" />
            </button>

            <div className="swiper-pagination-custom flex justify-center gap-3 mt-8" />
          </div>
        ) : (
          <div className="text-center py-20 bg-card/30 rounded-[3rem] border border-dashed border-border/50 max-w-2xl mx-auto">
            <div className="w-20 h-20 bg-teal-500/10 rounded-full flex items-center justify-center mx-auto mb-6">
              <MessageSquare className="w-10 h-10 text-teal-600" />
            </div>
            <h3 className="text-xl font-bold mb-2">No stories yet</h3>
            <p className="text-secondary-foreground">
              Be the first one to share your amazing experience with us!
            </p>
          </div>
        )}

        {/* Enhanced CTA Section */}
        <div className="mt-32 text-center">
          <div className="max-w-3xl mx-auto relative group">
            {/* Decorative elements */}
            <div className="absolute -inset-1 bg-gradient-to-r from-teal-600/30 to-blue-600/30 rounded-[3.5rem] blur-xl opacity-0 group-hover:opacity-100 transition duration-1000"></div>

            <div className="relative bg-card/60 backdrop-blur-2xl p-10 sm:p-16 rounded-[3rem] border border-border/50 shadow-2xl overflow-hidden">
              {/* Background pattern */}
              <div className="absolute top-0 right-0 w-64 h-64 bg-teal-500/5 rounded-full -mr-32 -mt-32 blur-3xl" />
              <div className="absolute bottom-0 left-0 w-64 h-64 bg-blue-500/5 rounded-full -ml-32 -mb-32 blur-3xl" />

              <div className="relative z-10">
                <h3 className="text-3xl sm:text-4xl font-bold mb-6 tracking-tight">
                  Do you want to{" "}
                  <span className="text-transparent bg-clip-text bg-gradient-to-r from-teal-600 to-blue-600">
                    share your thoughts?
                  </span>
                </h3>
                <p className="text-lg text-secondary-foreground mb-10 max-w-xl mx-auto leading-relaxed">
                  Your journey with Senin Box matters. Whether it's a feature
                  you love or an experience you want to share, we're all ears.
                </p>

                <button
                  onClick={handleOpenModal}
                  className="inline-flex items-center gap-3 px-12 py-5 bg-gradient-to-r from-teal-600 to-blue-600 hover:from-teal-500 hover:to-blue-500 text-white rounded-2xl font-extrabold text-lg transition-all hover:scale-[1.05] hover:shadow-[0_0_40px_rgba(13,148,136,0.3)] shadow-2xl shadow-teal-900/20 active:scale-95"
                >
                  <Plus className="w-6 h-6" />
                  Share Your Story Today
                </button>

                <div className="mt-8 flex items-center justify-center gap-6 grayscale opacity-40 group-hover:grayscale-0 group-hover:opacity-100 transition-all duration-700">
                  <div className="flex -space-x-3">
                    {[...Array(4)].map((_, i) => (
                      <div
                        key={i}
                        className="w-10 h-10 rounded-full border-2 border-card bg-teal-500/20 flex items-center justify-center overflow-hidden"
                      >
                        <User className="w-6 h-6 text-teal-600" />
                      </div>
                    ))}
                    <div className="w-10 h-10 rounded-full border-2 border-card bg-teal-600 text-white flex items-center justify-center text-xs font-bold">
                      +5k
                    </div>
                  </div>
                  <p className="text-sm font-medium text-secondary-foreground">
                    Joined by thousands of happy users
                  </p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Submission Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-sm animate-in fade-in duration-300">
          <div className="w-full max-w-lg bg-background border border-border rounded-[2.5rem] shadow-2xl overflow-hidden animate-in zoom-in-95 duration-300">
            <div className="flex items-center justify-between p-8 border-b border-border/50">
              <h3 className="text-2xl font-bold text-foreground">
                Submit Your Feedback
              </h3>
              <button
                onClick={resetForm}
                className="p-2 rounded-xl hover:bg-secondary transition-colors"
              >
                <X className="w-6 h-6" />
              </button>
            </div>

            <div className="p-8 max-h-[70vh] overflow-y-auto custom-scrollbar">
              {step !== "initial" && (
                <button
                  onClick={() => {
                    if (step === "msg") {
                      if (type === "feedback") setStep("initial");
                      else if (category === "contact")
                        setStep("complain_category");
                      else if (environment === "web") setStep("complain_env");
                      else setStep("complain_platform");
                    } else if (step === "complain_category") setStep("initial");
                    else if (step === "complain_env")
                      setStep("complain_category");
                    else if (step === "complain_platform")
                      setStep("complain_env");
                  }}
                  className="flex items-center gap-1 text-teal-600 font-medium mb-4 hover:underline"
                >
                  <ChevronLeft className="w-4 h-4" />
                  Back
                </button>
              )}

              {step === "initial" ? (
                <div className="space-y-6">
                  <p className="text-center text-secondary-foreground">
                    How was your experience with Senin Box?
                  </p>
                  <div className="grid grid-cols-2 gap-4">
                    <button
                      onClick={() => {
                        setType("feedback");
                        setStep("msg");
                      }}
                      className="flex flex-col items-center gap-3 p-6 rounded-3xl border-2 border-transparent bg-teal-500/5 hover:bg-teal-500/10 hover:border-teal-500/30 transition-all group text-center"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-teal-500/20 flex items-center justify-center text-teal-600 group-hover:scale-110 transition-transform">
                        <ThumbsUp className="w-8 h-8" />
                      </div>
                      <span className="font-bold">Amazing</span>
                    </button>
                    <button
                      onClick={() => {
                        setType("complain");
                        setStep("complain_category");
                      }}
                      className="flex flex-col items-center gap-3 p-6 rounded-3xl border-2 border-transparent bg-red-500/5 hover:bg-red-500/10 hover:border-red-500/30 transition-all group text-center"
                    >
                      <div className="w-14 h-14 rounded-2xl bg-red-500/20 flex items-center justify-center text-red-600 group-hover:scale-110 transition-transform">
                        <ThumbsDown className="w-8 h-8" />
                      </div>
                      <span className="font-bold">Needs Work</span>
                    </button>
                  </div>
                </div>
              ) : step === "complain_category" ? (
                <div className="space-y-4">
                  <h4 className="text-lg font-bold mb-4">
                    What is the issue about?
                  </h4>
                  {["bug", "enhancement", "feature", "contact"].map((cat) => (
                    <button
                      key={cat}
                      onClick={() => {
                        setCategory(cat);
                        if (cat === "contact") setStep("msg");
                        else setStep("complain_env");
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-2xl border border-border bg-card/30 hover:bg-secondary transition-all capitalize"
                    >
                      <span>{cat}</span>
                      <ChevronRight className="w-5 h-5 text-teal-600" />
                    </button>
                  ))}
                </div>
              ) : step === "complain_env" ? (
                <div className="space-y-4">
                  <h4 className="text-lg font-bold mb-4">
                    Where did you find this?
                  </h4>
                  {["mobile", "web", "desktop"].map((env) => (
                    <button
                      key={env}
                      onClick={() => {
                        setEnvironment(env);
                        if (env === "web") setStep("msg");
                        else setStep("complain_platform");
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-2xl border border-border bg-card/30 hover:bg-secondary transition-all capitalize"
                    >
                      <span>{env === "desktop" ? "Desktop App" : env}</span>
                      <ChevronRight className="w-5 h-5 text-teal-600" />
                    </button>
                  ))}
                </div>
              ) : step === "complain_platform" ? (
                <div className="space-y-4">
                  <h4 className="text-lg font-bold mb-4">Which platform?</h4>
                  {(environment === "mobile"
                    ? ["android", "ios"]
                    : ["windows", "mac", "linux"]
                  ).map((plat) => (
                    <button
                      key={plat}
                      onClick={() => {
                        setPlatform(plat);
                        setStep("msg");
                      }}
                      className="w-full flex items-center justify-between p-4 rounded-2xl border border-border bg-card/30 hover:bg-secondary transition-all capitalize"
                    >
                      <span>
                        {plat === "ios" ? "iOS" : plat === "mac" ? "MAC" : plat}
                      </span>
                      <ChevronRight className="w-5 h-5 text-teal-600" />
                    </button>
                  ))}
                </div>
              ) : (
                <div className="space-y-6">
                  <h4 className="text-lg font-bold">
                    {type === "feedback"
                      ? "Tell us more about your experience"
                      : "Please describe the issue or query"}
                  </h4>
                  <textarea
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    placeholder="Type your message here..."
                    className="w-full h-40 p-5 rounded-2xl border border-border bg-card/50 text-foreground focus:ring-2 focus:ring-teal-500 outline-none resize-none transition-all"
                  />
                  <button
                    onClick={handleSubmit}
                    disabled={isSubmitting || !message.trim()}
                    className="w-full py-4 bg-teal-600 hover:bg-teal-700 text-white rounded-xl font-bold transition-all shadow-lg shadow-teal-600/20 flex items-center justify-center gap-2 disabled:opacity-50"
                  >
                    {isSubmitting ? (
                      <div className="w-5 h-5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    ) : (
                      <>
                        <Send className="w-5 h-5" />
                        Submit Experience
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};

