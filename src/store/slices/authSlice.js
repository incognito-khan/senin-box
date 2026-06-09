import { createSlice, createAsyncThunk } from "@reduxjs/toolkit";
import { authService } from "@/lib/authService";
import { addFile } from "./filesSlice";

// Async thunks
export const initializeAuth = createAsyncThunk(
  "auth/initialize",
  async (_, { rejectWithValue }) => {
    try {
      const token = authService.getToken();
      const storedUser = authService.getStoredUser();

      if (token && storedUser) {
        // We have a session, but let's refresh the profile in the background to ensure latest limits
        return { user: storedUser, isAuthenticated: true };
      }

      return { user: null, isAuthenticated: false };
    } catch (error) {
      console.error("Auth initialization error:", error);
      return { user: null, isAuthenticated: false };
    }
  },
);

export const signup = createAsyncThunk(
  "auth/signup",
  async ({ userData, recaptchaToken = null }, { rejectWithValue }) => {
    try {
      const result = await authService.signup(userData, recaptchaToken);

      if (result.email) {
        return { email: result.email };
      }

      return rejectWithValue(result);
    } catch (error) {
      const errorData = error || {};
      if (!errorData.message && Object.keys(errorData).length === 0) {
        return rejectWithValue({ message: "Signup failed. Please try again." });
      }
      return rejectWithValue(errorData);
    }
  },
);

export const verifyOTP = createAsyncThunk(
  "auth/verifyOTP",
  async ({ userData, recaptchaToken = null }, { rejectWithValue }) => {
    try {
      console.log(userData, "userData");
      const result = await authService.verifyOTP(userData, recaptchaToken);

      if (result.success) {
        return result;
      }

      return rejectWithValue(result);
    } catch (error) {
      const errorData = error || {};
      if (!errorData.message && Object.keys(errorData).length === 0) {
        return rejectWithValue({ message: "Signup failed. Please try again." });
      }
      return rejectWithValue(errorData);
    }
  },
);

export const login = createAsyncThunk(
  "auth/login",
  async ({ email, password, twoFactorCode = null, recaptchaToken = null }, { rejectWithValue }) => {
    try {
      const result = await authService.login(email, password, twoFactorCode, recaptchaToken);
      console.log(result, "result from login");

      if (result.success) {
        if (result.requires_2fa) {
          return { requires_2fa: true, email: result.email };
        }
        return {
          user: result.user,
          storage: result.storage,
          token: result.token,
          pending_invitation: result.pending_invitation || null,
        };
      }

      return rejectWithValue(result);
    } catch (error) {
      const errorData = error || {};
      if (!errorData.message && Object.keys(errorData).length === 0) {
        return rejectWithValue({
          message: "Login failed. Please check your credentials.",
        });
      }
      return rejectWithValue(errorData);
    }
  },
);

export const loginPasskey = createAsyncThunk(
  "auth/loginPasskey",
  async ({ credential }, { rejectWithValue }) => {
    try {
      const result = await authService.loginPasskeyComplete(credential);
      console.log(result, "result from passkey login");

      if (result.success) {
        return {
          user: result.user,
          storage: result.storage,
          token: result.token,
          pending_invitation: result.pending_invitation || null,
        };
      }

      return rejectWithValue(result);
    } catch (error) {
      const errorData = error || {};
      return rejectWithValue(errorData);
    }
  }
);


export const logout = createAsyncThunk(
  "auth/logout",
  async (_, { rejectWithValue }) => {
    try {
      await authService.logout();
      return {};
    } catch (error) {
      console.error("Logout error:", error);
      return rejectWithValue({ message: error.message });
    }
  },
);

export const updateProfile = createAsyncThunk(
  "auth/updateProfile",
  async (profileData, { rejectWithValue }) => {
    try {
      const result = await authService.updateProfile(profileData);

      if (result.success) {
        return { user: result.user };
      }

      return rejectWithValue(result);
    } catch (error) {
      return rejectWithValue({
        message: error.message || "Profile update failed",
        errors: error.errors,
      });
    }
  },
);

export const changePassword = createAsyncThunk(
  "auth/changePassword",
  async (passwordData, { rejectWithValue }) => {
    try {
      const result = await authService.changePassword(passwordData);

      if (result.success) {
        return { success: true };
      }

      return rejectWithValue(result);
    } catch (error) {
      return rejectWithValue({
        message: error.message || "Password change failed",
        errors: error.errors,
      });
    }
  },
);

export const forgotPassword = createAsyncThunk(
  "auth/forgotPassword",
  async ({ email, recaptchaToken = null }, { rejectWithValue }) => {
    try {
      const response = await authService.forgotPassword(email, recaptchaToken);
      return response;
    } catch (error) {
      return rejectWithValue(error);
    }
  },
);

export const verifyForgotOTP = createAsyncThunk(
  "auth/verifyForgotOTP",
  async ({ email, otp, recaptchaToken = null }, { rejectWithValue }) => {
    try {
      const result = await authService.verifyForgotOTP(email, otp, recaptchaToken);
      return result;
    } catch (error) {
      return rejectWithValue(error);
    }
  },
);

export const resetPassword = createAsyncThunk(
  "auth/resetPassword",
  async ({ resetData, recaptchaToken = null }, { rejectWithValue }) => {
    try {
      const result = await authService.resetPassword(resetData, recaptchaToken);
      return result;
    } catch (error) {
      return rejectWithValue(error);
    }
  },
);

export const fetchStorageStats = createAsyncThunk(
  "auth/fetchStorageStats",
  async (params = {}, { rejectWithValue }) => {
    try {
      const force = params?.force || false;
      const [breakdownResult, allocationResult] = await Promise.all([
        authService.getStorageBreakdown(force),
        authService.getStorageAllocation(force),
      ]);

      if (breakdownResult.success && allocationResult.success) {
        return {
          breakdown: breakdownResult,
          allocation: allocationResult,
        };
      }
      return rejectWithValue({ message: "Failed to fetch storage stats" });
    } catch (error) {
      return rejectWithValue({ message: error.message || "Failed to fetch storage stats" });
    }
  },
  {
    condition: (params, { getState }) => {
      const { auth } = getState();
      if (params?.force) return true;
      if (auth.isLoading) return false;
      const isStale = !auth.storageStatsLastFetched || Date.now() - auth.storageStatsLastFetched > 120000;
      if (!isStale) return false;
    },
  },
);

export const fetchUserProfile = createAsyncThunk(
  "auth/fetchUserProfile",
  async (_, { dispatch, rejectWithValue }) => {
    try {
      const [profileResult, allocationResult] = await Promise.all([
        authService.getProfile(),
        authService.getStorageAllocation().catch(() => null), // Gracefully handle if fails
      ]);

      // Trigger storage stats fetch if needed (it has its own condition/cache)
      dispatch(fetchStorageStats());

      console.log("fetchUserProfile results:", { profileResult, allocationResult });

      let user = profileResult.user || (profileResult.id ? profileResult : null);
      let storage = profileResult.storage || null;
      let storageLimit = allocationResult?.total_quota || profileResult?.storage?.limit_bytes || null;

      if (user) {
        return { user, storage, storageLimit };
      }

      return rejectWithValue({ message: "Invalid profile response" });
    } catch (error) {
      console.error("fetchUserProfile error:", error);
      return rejectWithValue({
        message: error.message || "Failed to fetch profile",
      });
    }
  },
  {
    condition: (force, { getState }) => {
      const { auth } = getState();
      const now = Date.now();
      const isStale = !auth.profileLastFetched || now - auth.profileLastFetched > 120000;

      if (!force && auth.isLoading && auth.user) {
        return false;
      }

      if (!force && !isStale) {
        return false;
      }
    },
  },
);

export const changeSettings = createAsyncThunk(
  "auth/changeSettings",
  async (data, { rejectWithValue }) => {
    try {
      const result = await authService.changeSettings(data);
      console.log("changeSettings result:", result);

      if (result.success) {
        return { result: result };
      }

      return rejectWithValue(result);
    } catch (error) {
      console.error("changeSettings error:", error);
      return rejectWithValue({
        message: error.message || "Failed to change settings",
      });
    }
  },
);

export const fetchSessions = createAsyncThunk(
  "auth/fetchSessions",
  async (_, { rejectWithValue }) => {
    try {
      const result = await authService.getSessions();
      if (result.success) {
        return result.sessions;
      }
      return rejectWithValue(result);
    } catch (error) {
      return rejectWithValue({ message: error.message || "Failed to fetch sessions" });
    }
  }
);

export const revokeSession = createAsyncThunk(
  "auth/revokeSession",
  async (sessionId, { rejectWithValue }) => {
    try {
      const result = await authService.revokeSession(sessionId);
      if (result.success) {
        return sessionId;
      }
      return rejectWithValue(result);
    } catch (error) {
      return rejectWithValue({ message: error.message || "Failed to revoke session" });
    }
  }
);

export const revokeAllOtherSessions = createAsyncThunk(
  "auth/revokeAllOtherSessions",
  async (_, { rejectWithValue }) => {
    try {
      const result = await authService.revokeAllOtherSessions();
      if (result.success) {
        return true;
      }
      return rejectWithValue(result);
    } catch (error) {
      return rejectWithValue({ message: error.message || "Failed to revoke sessions" });
    }
  }
);

export const fetchActivityLogs = createAsyncThunk(
  "auth/fetchActivityLogs",
  async (page = 1, { rejectWithValue }) => {
    try {
      const result = await authService.getActivityLogs(page);
      if (result.success) {
        return result;
      }
      return rejectWithValue(result);
    } catch (error) {
      return rejectWithValue({ message: error.message || "Failed to fetch activity logs" });
    }
  }
);

const getStoredStorageBreakdown = () => {
  if (typeof window !== "undefined") {
    const cached = localStorage.getItem("auth_cache_getStorageBreakdown");
    return cached ? JSON.parse(cached) : null;
  }
  return null;
};

const getStoredStorageAllocation = () => {
  if (typeof window !== "undefined") {
    const cached = localStorage.getItem("auth_cache_getStorageAllocation");
    return cached ? JSON.parse(cached) : null;
  }
  return null;
};

// Initial state
const initialState = {
  user: null,
  storage: null,
  storageLimit: null,
  isLoading: true,
  isAuthenticated: false,
  error: null,
  profileLastFetched: null,
  storageBreakdown: getStoredStorageBreakdown(),
  storageAllocation: getStoredStorageAllocation(),
  storageStatsLastFetched: typeof window !== "undefined" && localStorage.getItem("auth_cache_getStorageBreakdown") ? Date.now() : null,
  requires2FA: false,
  twoFactorEmail: null,
  sessions: [],
  sessionsLoading: false,
  activityLogs: [],
  activityPagination: null,
  activityLoading: false,
};

// Slice
const authSlice = createSlice({
  name: "auth",
  initialState,
  reducers: {
    clearError: (state) => {
      state.error = null;
    },
    setUser: (state, action) => {
      state.user = action.payload;
      state.isAuthenticated = !!action.payload;
    },
    reset2FA: (state) => {
      state.requires2FA = false;
      state.twoFactorEmail = null;
    },
  },
  extraReducers: (builder) => {
    builder
      // Initialize auth
      .addCase(initializeAuth.pending, (state) => {
        state.isLoading = true;
      })
      .addCase(initializeAuth.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.isAuthenticated = action.payload.isAuthenticated;
        state.isLoading = false;
        state.error = null;
      })
      .addCase(initializeAuth.rejected, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.isLoading = false;
      })

      // Signup
      .addCase(signup.pending, (state) => {
        state.error = null;
      })
      .addCase(signup.fulfilled, (state, action) => {
        state.isAuthenticated = false;
        state.isLoading = false;
        state.error = null;
      })
      .addCase(signup.rejected, (state, action) => {
        state.error = action.payload?.message || "Signup failed";
        state.isLoading = false;
      })

      // Verify OTP
      .addCase(verifyOTP.pending, (state) => {
        state.error = null;
      })
      .addCase(verifyOTP.fulfilled, (state, action) => {
        state.isLoading = false;
        state.error = null;
        // If the OTP response includes user + token, mark the user as authenticated
        if (action.payload?.user) {
          state.user = action.payload.user;
          state.isAuthenticated = true;
        }
      })
      .addCase(verifyOTP.rejected, (state, action) => {
        state.error = action.payload?.message || "Signup failed";
        state.isLoading = false;
      })

      .addCase(addFile, (state, action) => {
        state.storage = (state.storage || 0) + action.payload.file_size;
      })

      // Login
      .addCase(login.pending, (state) => {
        state.error = null;
      })
      .addCase(login.fulfilled, (state, action) => {
        if (action.payload.requires_2fa) {
          state.requires2FA = true;
          state.twoFactorEmail = action.payload.email;
          state.isLoading = false;
          return;
        }
        console.log(action.payload.storage, "action.payload.storage");
        state.user = action.payload.user;
        state.storage = action.payload?.storage?.used_bytes;
        state.storageLimit = action.payload?.storage?.limit_bytes;
        state.isAuthenticated = true;
        state.requires2FA = false;
        state.twoFactorEmail = null;
        state.isLoading = false;
        state.error = null;
      })
      .addCase(login.rejected, (state, action) => {
        state.error = action.payload?.message || "Login failed";
        state.isLoading = false;
      })

      // Passkey Login
      .addCase(loginPasskey.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(loginPasskey.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.storage = action.payload?.storage?.used_bytes;
        state.storageLimit = action.payload?.storage?.limit_bytes;
        state.isAuthenticated = true;
        state.requires2FA = false;
        state.twoFactorEmail = null;
        state.isLoading = false;
        state.error = null;
      })
      .addCase(loginPasskey.rejected, (state, action) => {
        state.error = action.payload?.message || "Passkey login failed";
        state.isLoading = false;
      })

      // Logout
      .addCase(logout.pending, (state) => {
        state.isLoading = true;
        state.error = null;
      })
      .addCase(logout.fulfilled, (state) => {
        state.user = null;
        state.isAuthenticated = false;
        state.isLoading = false;
        state.error = null;
        state.storage = null;
        state.storageBreakdown = null;
        state.storageAllocation = null;
        state.storageStatsLastFetched = null;
      })
      .addCase(logout.rejected, (state) => {
        state.isLoading = false;
      })

      // Update profile
      .addCase(updateProfile.pending, (state) => {
        state.error = null;
      })
      .addCase(updateProfile.fulfilled, (state, action) => {
        state.user = action.payload.user;
        state.error = null;
      })
      .addCase(updateProfile.rejected, (state, action) => {
        state.error = action.payload?.message || "Profile update failed";
      })

      // Change password
      .addCase(changePassword.pending, (state) => {
        state.error = null;
      })
      .addCase(changePassword.fulfilled, (state) => {
        state.error = null;
      })
      .addCase(changePassword.rejected, (state, action) => {
        state.error = action.payload?.message || "Password change failed";
      })

      // Fetch user profile
      .addCase(fetchUserProfile.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchUserProfile.fulfilled, (state, action) => {
        console.log("fetchUserProfile fulfilled - payload:", action.payload);
        state.user = action.payload.user;
        state.storage = action.payload.storage?.used_bytes || action.payload.storage;
        state.storageLimit = action.payload.storageLimit || action.payload.storage?.limit_bytes;

        // Update localStorage to keep it in sync
        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(action.payload.user));
        }

        console.log("Storage updated in state:", state.storage);
        state.profileLastFetched = Date.now();
        state.error = null;
      })
      .addCase(fetchUserProfile.rejected, (state, action) => {
        console.log("fetchUserProfile rejected:", action.payload);
        state.error = action.payload?.message || "Failed to fetch profile";
      })

      // Change Start page value
      .addCase(changeSettings.pending, (state) => {
        state.error = null;
      })
      .addCase(changeSettings.fulfilled, (state, action) => {
        console.log("changeSettings fulfilled - payload:", action.payload);
        state.user.start_page = action.payload.result.data.start_page;
        state.user.pdf_open = action.payload.result.data.pdf_open;
        state.user.toast_location = action.payload.result.data.toast_location;
        state.user.uploader_location =
          action.payload.result.data.uploader_location;
        state.user.chat_font_size = action.payload.result.data.chat_font_size;
        state.user.trash_retention_days =
          action.payload.result.data.trash_retention_days;
        state.user.is_auto_backup_enabled =
          action.payload.result.data.is_auto_backup_enabled;
        state.user.auto_backup_frequency =
          action.payload.result.data.auto_backup_frequency;
        state.user.ai_suggestions_enabled =
          action.payload.result.data.ai_suggestions_enabled;
        state.user.e2e_enabled = action.payload.result.data.e2e_enabled;

        // Update localStorage to keep it in sync
        if (typeof window !== "undefined") {
          localStorage.setItem("user", JSON.stringify(state.user));
        }
        state.error = null;
      })
      .addCase(changeSettings.rejected, (state, action) => {
        state.error =
          action.payload?.message || "Failed to change start page value";
      })

      // Sessions
      .addCase(fetchSessions.pending, (state) => {
        state.sessionsLoading = true;
      })
      .addCase(fetchSessions.fulfilled, (state, action) => {
        state.sessions = action.payload;
        state.sessionsLoading = false;
      })
      .addCase(fetchSessions.rejected, (state) => {
        state.sessionsLoading = false;
      })
      .addCase(revokeSession.fulfilled, (state, action) => {
        state.sessions = state.sessions.filter(s => s.id !== action.payload);
      })
      .addCase(revokeAllOtherSessions.fulfilled, (state) => {
        state.sessions = state.sessions.filter(s => s.is_current);
      })
      
      // Activity Logs
      .addCase(fetchActivityLogs.pending, (state) => {
        state.activityLoading = true;
      })
      .addCase(fetchActivityLogs.fulfilled, (state, action) => {
        state.activityLogs = action.payload.logs;
        state.activityPagination = action.payload.pagination;
        state.activityLoading = false;
      })
      .addCase(fetchActivityLogs.rejected, (state) => {
        state.activityLoading = false;
      })

      // Storage stats
      .addCase(fetchStorageStats.pending, (state) => {
        state.error = null;
      })
      .addCase(fetchStorageStats.fulfilled, (state, action) => {
        state.storageBreakdown = action.payload.breakdown;
        state.storageAllocation = action.payload.allocation;
        state.storageStatsLastFetched = Date.now();
        state.error = null;
      })
      .addCase(fetchStorageStats.rejected, (state, action) => {
        state.error = action.payload?.message || "Failed to fetch storage stats";
      });
  },
});

export const { clearError, setUser, reset2FA } = authSlice.actions;
export default authSlice.reducer;
