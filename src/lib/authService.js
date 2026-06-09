import axios from "axios";
import { e2eCrypto } from "./e2eCrypto";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://sbckend.seninbox.com/api";

export const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    "Content-Type": "application/json",
  },
});

// Promise cache for deduplication
const promiseCache = new Map();
// Persistent data cache
const dataCache = new Map();

/**
 * Executes a function with deduplication based on a key.
 * If a request with the same key is already in flight, returns the existing promise.
 */
const withDedupe = async (key, fn) => {
  if (promiseCache.has(key)) {
    return promiseCache.get(key);
  }

  const promise = fn().finally(() => {
    // Clear the cache after a short delay
    setTimeout(() => promiseCache.delete(key), 1000);
  });

  promiseCache.set(key, promise);
  return promise;
};

/**
 * Executes a function with persistent caching.
 */
const withCache = async (key, fn, force = false) => {
  if (!force) {
    if (dataCache.has(key)) return dataCache.get(key);

    if (typeof window !== "undefined") {
      const cached = localStorage.getItem(`auth_cache_${key}`);
      if (cached) {
        try {
          const parsed = JSON.parse(cached);
          dataCache.set(key, parsed);
          return parsed;
        } catch (e) {
          localStorage.removeItem(`auth_cache_${key}`);
        }
      }
    }
  }

  const result = await fn();
  dataCache.set(key, result);

  if (typeof window !== "undefined") {
    try {
      localStorage.setItem(`auth_cache_${key}`, JSON.stringify(result));
    } catch (e) {
      console.warn("Failed to persist auth cache:", e);
    }
  }

  return result;
};

/**
 * Invalidates specific cache keys or the entire cache.
 */
const invalidateCache = (key = null) => {
  if (key) {
    dataCache.delete(key);
    if (typeof window !== "undefined") {
      localStorage.removeItem(`auth_cache_${key}`);
    }
  } else {
    dataCache.clear();
    if (typeof window !== "undefined") {
      const keysToRemove = [];
      for (let i = 0; i < localStorage.length; i++) {
        const k = localStorage.key(i);
        if (k && k.startsWith("auth_cache_")) {
          keysToRemove.push(k);
        }
      }
      keysToRemove.forEach((k) => localStorage.removeItem(k));
    }
  }
};

// Add token to requests if it exists
api.interceptors.request.use((config) => {
  const token = localStorage.getItem("authToken");
  if (token) {
    config.headers.Authorization = `Token ${token}`;
  }
  return config;
});

// Add response interceptor to handle 401 errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      if (typeof window !== "undefined") {
        localStorage.removeItem("authToken");
        localStorage.removeItem("user");

        // Clear caches
        Object.keys(localStorage).forEach(k => {
          if (k.startsWith("org_cache_") || k.startsWith("auth_cache_") || k === "org_active_id") {
            localStorage.removeItem(k);
          }
        });

        // Only redirect if not already on login page
        if (!window.location.pathname.startsWith("/auth")) {
          window.location.href = "/auth/login?expired=true";
        }
      }
    }
    return Promise.reject(error);
  }
);

export const authService = {
  initializeDeviceSecret: async (password, user) => {
    if (!e2eCrypto.isAvailable() || !user?.e2e_enabled) return;

    // 1. Derive KEK from password
    const kek = await e2eCrypto.deriveKEK(password, user.id);

    // 2. Check if server has an encrypted device secret for this user
    try {
      const response = await api.get("/auth/device-secret/");

      if (response.data?.encrypted_device_secret) {
        // Server has it — decrypt and restore to localStorage
        console.log("AuthService: Restoring device secret from server...");
        const deviceSecret = await e2eCrypto.decryptDeviceSecretWithKEK(
          response.data.encrypted_device_secret,
          kek
        );
        localStorage.setItem("e2e_device_secret", deviceSecret);
        console.log("AuthService: ✅ Device secret restored successfully.");
      } else {
        // First time — generate a new random device secret
        console.log("AuthService: Generating new device secret...");
        const random = crypto.getRandomValues(new Uint8Array(32));
        const deviceSecret = btoa(String.fromCharCode(...random));
        localStorage.setItem("e2e_device_secret", deviceSecret);

        // Encrypt with KEK and store on server
        const encryptedDeviceSecret = await e2eCrypto.encryptDeviceSecretWithKEK(
          deviceSecret,
          kek
        );
        await api.post("/auth/device-secret/", {
          encrypted_device_secret: encryptedDeviceSecret,
        });
        console.log("AuthService: ✅ New device secret generated and saved to server.");
      }
    } catch (err) {
      console.error("AuthService: Failed to initialize device secret:", err);
      throw err;
    }
  },

  rotateDeviceSecretOnPasswordChange: async (oldPassword, newPassword, user) => {
    if (!e2eCrypto.isAvailable() || !user?.e2e_enabled) return;

    console.log("AuthService: Rotating KEK after password change...");

    // 1. Derive old KEK to decrypt the stored device secret
    const oldKEK = await e2eCrypto.deriveKEK(oldPassword, user.id);

    // 2. Fetch encrypted device secret from server
    const response = await api.get("/auth/device-secret/");
    if (!response.data?.encrypted_device_secret) {
      throw new Error("No device secret found on server");
    }

    // 3. Decrypt device secret with OLD kek
    const deviceSecret = await e2eCrypto.decryptDeviceSecretWithKEK(
      response.data.encrypted_device_secret,
      oldKEK
    );

    // 4. Derive NEW kek from new password
    const newKEK = await e2eCrypto.deriveKEK(newPassword, user.id);

    // 5. Re-encrypt SAME device secret with NEW kek
    const newEncryptedDeviceSecret = await e2eCrypto.encryptDeviceSecretWithKEK(
      deviceSecret,
      newKEK
    );

    // 6. Save new encrypted device secret to server
    await api.put("/auth/device-secret/", {
      encrypted_device_secret: newEncryptedDeviceSecret,
    });

    // 7. Update localStorage (same secret, nothing changes for files)
    localStorage.setItem("e2e_device_secret", deviceSecret);

    console.log("AuthService: ✅ KEK rotated. Device secret unchanged. All files still accessible.");
  },
  /**
   * Sign up a new user
   */
  signup: async (userData, recaptchaToken = null) => {
    try {
      const response = await api.post("/auth/signup/", {
        email: userData.email,
        first_name: userData.firstName,
        last_name: userData.lastName,
        password: userData.password,
        confirm_password: userData.confirmPassword,
        recaptcha_token: recaptchaToken,
      });

      sessionStorage.setItem("_tmp_pwd", userData.password);
      await e2eCrypto.ensureDeviceKey();

      // if (response.data.token) {
      //   localStorage.setItem('authToken', response.data.token);
      //   localStorage.setItem('user', JSON.stringify(response.data.user));
      // }

      return response.data;
    } catch (error) {
      const errorData = error.response?.data;
      if (!errorData || Object.keys(errorData).length === 0) {
        throw {
          success: false,
          message: "Signup failed. Please check your connection and try again.",
        };
      }
      throw errorData;
    }
  },

  /**
   * verify otp
   */
  verifyOTP: async (userData, recaptchaToken = null) => {
    try {
      const response = await api.post("/auth/verify-otp/", {
        email: userData.email,
        otp: userData.otp,
        recaptcha_token: recaptchaToken,
      });

      // Store token and user if returned
      if (response.data.token) {
        localStorage.setItem("authToken", response.data.token);
        localStorage.setItem("user", JSON.stringify(response.data.user));

        const tmpPassword = sessionStorage.getItem("_tmp_pwd");
        if (tmpPassword) {
          await authService.initializeDeviceSecret(tmpPassword, response.data.user);
          sessionStorage.removeItem("_tmp_pwd");
        }

        await authService.initializeE2ESecurity(response.data.user);
      }

      return response.data;
    } catch (error) {
      const errorData = error.response?.data;
      if (!errorData || Object.keys(errorData).length === 0) {
        throw {
          success: false,
          message:
            "Verification failed. Please check your connection and try again.",
        };
      }
      throw errorData;
    }
  },

  /**
   * Login a user
   */
  login: async (email, password, twoFactorCode = null, recaptchaToken = null) => {
    try {
      const response = await api.post("/auth/login/", {
        email,
        password,
        two_factor_code: twoFactorCode,
        recaptcha_token: recaptchaToken,
      });

      if (response.data.token) {
        localStorage.setItem("authToken", response.data.token);
        localStorage.setItem("user", JSON.stringify(response.data.user));

        await authService.initializeDeviceSecret(password, response.data.user);
        await authService.initializeE2ESecurity(response.data.user);
      }

      return response.data;
    } catch (error) {
      const errorData = error.response?.data;
      if (!errorData || Object.keys(errorData).length === 0) {
        throw {
          success: false,
          message: "Login failed. Please check your credentials and try again.",
        };
      }
      throw errorData;
    }
  },

  /**
   * Logout the current user
   */
  logout: async () => {
    try {
      await api.post("/auth/logout/");
    } catch (error) {
      console.error("Logout error:", error);
    } finally {
      localStorage.removeItem("authToken");
      localStorage.removeItem("user");

      // Clear caches
      Object.keys(localStorage).forEach(k => {
        if (k.startsWith("org_cache_") || k.startsWith("auth_cache_") || k === "org_active_id") {
          localStorage.removeItem(k);
        }
      });
    }
  },

  /**
   * Get current user profile
   */
  getProfile: async (force = false) => {
    return withDedupe("getProfile", async () => {
      return withCache(
        "getProfile",
        async () => {
          try {
            const response = await api.get("/auth/profile/");
            console.log(response, "response");
            const user = response.data.user || response.data;
            await authService.initializeE2ESecurity(user);
            return response.data;
          } catch (error) {
            throw (
              error.response?.data || {
                success: false,
                message: "Failed to get profile",
              }
            );
          }
        },
        force,
      );
    });
  },

  /**
   * Get stored user from localStorage
   */
  getStoredUser: () => {
    if (typeof window !== "undefined") {
      const user = localStorage.getItem("user");
      return user ? JSON.parse(user) : null;
    }
    return null;
  },

  /**
   * Check if user is authenticated
   */
  isAuthenticated: () => {
    if (typeof window !== "undefined") {
      return !!localStorage.getItem("authToken");
    }
    return false;
  },

  /**
   * Get auth token
   */
  getToken: () => {
    if (typeof window !== "undefined") {
      return localStorage.getItem("authToken");
    }
    return null;
  },

  /**
   * Update user profile
   */
  updateProfile: async (profileData) => {
    try {
      const response = await api.patch("/auth/update-profile/", profileData);
      if (response.data.user) {
        localStorage.setItem("user", JSON.stringify(response.data.user));
        invalidateCache("getProfile");
      }
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Profile update failed",
        }
      );
    }
  },

  /**
   * Change user password
   */
  changePassword: async (passwordData) => {
    try {
      const user = authService.getStoredUser();

      // ✅ Rotate KEK BEFORE changing password on server
      // (we need old password to still be valid to decrypt old device secret)
      if (user?.e2e_enabled && passwordData.old_password && passwordData.new_password) {
        await authService.rotateDeviceSecretOnPasswordChange(
          passwordData.old_password,
          passwordData.new_password,
          user
        );
      }

      const response = await api.post("/auth/change-password/", passwordData);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Password change failed",
        }
      );
    }
  },

  /**
   * Request OTP for forgot password
   */
  forgotPassword: async (email, recaptchaToken = null) => {
    try {
      const response = await api.post("/auth/forgot-password/", {
        email,
        recaptcha_token: recaptchaToken
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to request OTP",
        }
      );
    }
  },

  /**
   * Verify OTP for forgot password
   */
  verifyForgotOTP: async (email, otp, recaptchaToken = null) => {
    try {
      const response = await api.post("/auth/verify-forgot-otp/", {
        email,
        otp,
        recaptcha_token: recaptchaToken,
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "OTP verification failed",
        }
      );
    }
  },

  /**
   * Reset password using OTP
   */
  resetPassword: async (resetData, recaptchaToken = null) => {
    try {
      const response = await api.post("/auth/reset-password/", {
        ...resetData,
        recaptcha_token: recaptchaToken
      });
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Password reset failed",
        }
      );
    }
  },

  changeSettings: async (data) => {
    try {
      const response = await api.patch("/user/settings/", data);
      invalidateCache("getProfile");

      // If E2E was just enabled, ensure keys are initialized
      if (data.e2e_enabled && response.data.user?.e2e_enabled) {
        await authService.initializeE2ESecurity(response.data.user);
      }

      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Settings change failed",
        }
      );
    }
  },

  /**
   * Ensure E2E keys are generated and synced with the server
   */
  initializeE2ESecurity: async (user = null) => {
    if (!e2eCrypto.isAvailable()) return;

    const currentUser = user || authService.getStoredUser();
    if (!currentUser || !currentUser.e2e_enabled) return;

    try {
      await e2eCrypto.ensureDeviceKey();

      let publicKey = await e2eCrypto.getStoredPublicKey();
      if (!publicKey) {
        console.log("AuthService: Generating new RSA key pair for E2E...");
        const keys = await e2eCrypto.generateRsaKeyPair();
        publicKey = keys.publicKey;
      }

      // Sync public key with server if missing or if we just generated it
      if (!currentUser.public_key || currentUser.public_key !== publicKey) {
        console.log("AuthService: Syncing public key with server...");
        await api.patch("/auth/update-profile/", { public_key: publicKey });

        // Update local user object
        const updatedUser = { ...currentUser, public_key: publicKey };
        localStorage.setItem("user", JSON.stringify(updatedUser));
      }
    } catch (error) {
      console.error("AuthService: Failed to initialize E2E security:", error);
    }
  },

  getStorageBreakdown: async (force = false) => {
    return withDedupe("getStorageBreakdown", async () => {
      return withCache("getStorageBreakdown", async () => {
        try {
          const response = await api.get("/user/storage-breakdown/");
          return response.data;
        } catch (error) {
          throw (
            error.response?.data || {
              success: false,
              message: "Failed to get storage breakdown",
            }
          );
        }
      }, force);
    });
  },

  getStorageAllocation: async (force = false) => {
    return withDedupe("getStorageAllocation", async () => {
      return withCache("getStorageAllocation", async () => {
        try {
          const response = await api.get("/user/storage-allocation/");
          return response.data;
        } catch (error) {
          throw (
            error.response?.data || {
              success: false,
              message: "Failed to get storage allocation",
            }
          );
        }
      }, force);
    });
  },

  updateStorageAllocation: async (data) => {
    try {
      const response = await api.post("/user/storage-allocation/update/", data);
      return response.data;
    } catch (error) {
      throw (
        error.response?.data || {
          success: false,
          message: "Failed to update storage allocation",
        }
      );
    }
  },

  /**
   * 2FA Methods
   */
  setup2FA: async () => {
    try {
      const response = await api.post("/auth/2fa/setup/");
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to setup 2FA" };
    }
  },

  verify2FASetup: async (code) => {
    try {
      const response = await api.post("/auth/2fa/verify-setup/", { code });
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to verify 2FA setup" };
    }
  },

  disable2FA: async (code) => {
    try {
      const response = await api.post("/auth/2fa/disable/", { code });
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to disable 2FA" };
    }
  },

  /**
   * Session Management
   */
  getSessions: async () => {
    try {
      const response = await api.get("/auth/sessions/");
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to fetch sessions" };
    }
  },

  revokeSession: async (sessionId) => {
    try {
      const response = await api.delete(`/auth/sessions/${sessionId}/`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to revoke session" };
    }
  },

  revokeAllOtherSessions: async () => {
    try {
      const response = await api.post("/auth/sessions/revoke-others/");
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to revoke all other sessions" };
    }
  },

  /**
   * Security Activity Logs
   */
  getActivityLogs: async (page = 1) => {
    try {
      const response = await api.get(`/auth/activity/?page=${page}`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to fetch activity logs" };
    }
  },

  exportActivityLogsCSV: async () => {
    try {
      const response = await api.get("/auth/activity/export-csv/", {
        responseType: 'blob',
      });

      // Create a link to download the file
      const url = window.URL.createObjectURL(new Blob([response.data]));
      const link = document.createElement('a');
      link.href = url;

      // Extract filename from content-disposition if possible, or use default
      const contentDisposition = response.headers['content-disposition'];
      let fileName = 'security_logs.csv';
      if (contentDisposition) {
        const fileNameMatch = contentDisposition.match(/filename="(.+)"/);
        if (fileNameMatch.length === 2) fileName = fileNameMatch[1];
      }

      link.setAttribute('download', fileName);
      document.body.appendChild(link);
      link.click();
      link.remove();
      window.URL.revokeObjectURL(url);

      return { success: true };
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to export logs" };
    }
  },

  submitFeedback: async (feedbackData) => {
    try {
      const response = await api.post("/feedback/", feedbackData);
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to submit feedback" };
    }
  },

  getPasskeys: async () => {
    try {
      const response = await api.get("/auth/passkeys/");
      if (response.data.passkeys && response.data.passkeys.length > 0) {
        localStorage.setItem("has_passkey", "true");
      } else {
        localStorage.removeItem("has_passkey");
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to fetch passkeys" };
    }
  },

  deletePasskey: async (passkeyId) => {
    try {
      const response = await api.delete(`/auth/passkeys/${passkeyId}/`);
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to delete passkey" };
    }
  },

  registerPasskeyBegin: async (attachment = null) => {
    try {
      const payload = attachment ? { authenticator_attachment: attachment } : {};
      const response = await api.post("/auth/passkey/register/begin/", payload);
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to start passkey registration" };
    }
  },

  registerPasskeyComplete: async (credential, name) => {
    try {
      const response = await api.post("/auth/passkey/register/complete/", {
        credential,
        name
      });
      if (response.data && response.data.success !== false) {
        localStorage.setItem("has_passkey", "true");
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to complete passkey registration" };
    }
  },

  loginPasskeyBegin: async (email = "") => {
    try {
      const response = await api.post("/auth/passkey/login/begin/", { email });
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to start passkey authentication" };
    }
  },

  loginPasskeyComplete: async (credential) => {
    try {
      const response = await api.post("/auth/passkey/login/complete/", { credential });
      if (response.data.token) {
        localStorage.setItem("authToken", response.data.token);
        localStorage.setItem("user", JSON.stringify(response.data.user));
        localStorage.setItem("has_passkey", "true");
        await authService.initializeE2ESecurity(response.data.user);
      }
      return response.data;
    } catch (error) {
      throw error.response?.data || { success: false, message: "Failed to complete passkey authentication" };
    }
  },
};
