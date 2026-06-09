import axios from "axios";

const API_URL = process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

// Create axios instance with default config
const botApi = axios.create({
  baseURL: `${API_URL}/chatbot`,
  headers: {
    "Content-Type": "application/json",
  },
});

// Add token to requests if it exists
botApi.interceptors.request.use((config) => {
  if (typeof window !== "undefined") {
    // Use kids-specific token
    const token = localStorage.getItem("authToken");
    if (token) {
      config.headers.Authorization = `Token ${token}`;
    }
  }
  return config;
});

export const queryChatbot = async (message) => {
  const response = await botApi.post("/", { message });
  return response.data;
};

export const getChatbotHistory = async (page = 1, limit = 50) => {
  const response = await botApi.get(`/history/?page=${page}&limit=${limit}`);
  return response.data;
};
