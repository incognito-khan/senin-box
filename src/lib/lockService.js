import axios from "axios";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://localhost:8000/api";

const api = axios.create({
  baseURL: API_BASE_URL,
  headers: { "Content-Type": "application/json" },
});

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) config.headers.Authorization = `Token ${token}`;
  return config;
});

/**
 * Lock an item (file or folder) with a password.
 * @param {string} type - e.g. 'personal_file', 'personal_folder', 'organization_file', etc.
 * @param {number} id - The item's numeric ID.
 * @param {string} password - The password to set.
 */
export async function lockItem(type, id, password) {
  try {
    const response = await api.post("/items/lock/", { type, id, password });
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: "Failed to lock item" };
  }
}

/**
 * Permanently unlock an item by verifying the password and removing the lock.
 * @param {string} type - e.g. 'personal_file', 'personal_folder', etc.
 * @param {number} id - The item's numeric ID.
 * @param {string} password - The current lock password for verification.
 */
export async function unlockItem(type, id, password) {
  try {
    const response = await api.post("/items/unlock/", { type, id, password });
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: "Failed to unlock item" };
  }
}

/**
 * Verify a lock password without removing the lock.
 * @param {string} type - e.g. 'personal_file', 'personal_folder', etc.
 * @param {number} id - The item's numeric ID.
 * @param {string} password - The password to verify.
 */
export async function verifyLock(type, id, password) {
  try {
    const response = await api.post("/items/verify-lock/", { type, id, password });
    return response.data;
  } catch (error) {
    throw error.response?.data || { error: "Incorrect password" };
  }
}
