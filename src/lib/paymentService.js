import axios from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

export const paymentService = {
  /**
   * Create a Stripe checkout session
   */
  createCheckoutSession: async (planName, billingCycle) => {
    try {
      const response = await api.post("/payments/create-checkout-session/", {
        plan_name: planName,
        billing_cycle: billingCycle,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to initiate payment. Please try again.",
        }
      );
    }
  },

  /**
   * Confirm a Stripe checkout session
   */
  confirmPayment: async (sessionId) => {
    try {
      const response = await api.post("/payments/confirm-session/", {
        session_id: sessionId,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to verify payment. Please contact support.",
        }
      );
    }
  },
};
