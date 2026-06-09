'use client';

import React, { createContext, useContext, useState, useEffect, useCallback } from 'react';
import { authService } from '@/lib/authService';
import { useRouter } from 'next/navigation';

const AuthContext = createContext();

export const AuthProvider = ({ children }) => {
  const [user, setUser] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isAuthenticated, setIsAuthenticated] = useState(false);
  const [error, setError] = useState(null);
  const router = useRouter();

  // Initialize auth state from localStorage
  useEffect(() => {
    const initializeAuth = () => {
      try {
        const token = authService.getToken();
        const storedUser = authService.getStoredUser();
        
        if (token && storedUser) {
          setUser(storedUser);
          setIsAuthenticated(true);
        } else {
          setUser(null);
          setIsAuthenticated(false);
        }
      } catch (err) {
        console.error('Auth initialization error:', err);
        setUser(null);
        setIsAuthenticated(false);
      } finally {
        setIsLoading(false);
      }
    };

    initializeAuth();
  }, []);

  const signup = useCallback(async (userData) => {
    try {
      setError(null);
      setIsLoading(true);
      const result = await authService.signup(userData);
      
      if (result.success) {
        setUser(result.user);
        setIsAuthenticated(true);
        router.push('/dashboard');
        return { success: true };
      }
      
      return result;
    } catch (err) {
      const errorMessage = err.message || 'Signup failed';
      setError(errorMessage);
      return { success: false, message: errorMessage, errors: err.errors };
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  const login = useCallback(async (email, password) => {
    try {
      setError(null);
      setIsLoading(true);
      const result = await authService.login(email, password);
      
      if (result.success) {
        setUser(result.user);
        setIsAuthenticated(true);
        router.push('/dashboard');
        return { success: true };
      }
      
      return result;
    } catch (err) {
      const errorMessage = err.message || 'Login failed';
      setError(errorMessage);
      return { success: false, message: errorMessage };
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  const logout = useCallback(async () => {
    try {
      setError(null);
      setIsLoading(true);
      await authService.logout();
      setUser(null);
      setIsAuthenticated(false);
      router.push('/auth/login');
    } catch (err) {
      console.error('Logout error:', err);
    } finally {
      setIsLoading(false);
    }
  }, [router]);

  const updateProfile = useCallback(async (profileData) => {
    try {
      setError(null);
      const result = await authService.updateProfile(profileData);
      
      if (result.success) {
        setUser(result.user);
        return { success: true };
      }
      
      return result;
    } catch (err) {
      const errorMessage = err.message || 'Profile update failed';
      setError(errorMessage);
      return { success: false, message: errorMessage, errors: err.errors };
    }
  }, []);

  const changePassword = useCallback(async (passwordData) => {
    try {
      setError(null);
      const result = await authService.changePassword(passwordData);
      
      if (result.success) {
        return { success: true };
      }
      
      return result;
    } catch (err) {
      const errorMessage = err.message || 'Password change failed';
      setError(errorMessage);
      return { success: false, message: errorMessage, errors: err.errors };
    }
  }, []);

  const value = {
    user,
    isLoading,
    isAuthenticated,
    error,
    signup,
    login,
    logout,
    updateProfile,
    changePassword,
  };

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
};

export const useAuth = () => {
  const context = useContext(AuthContext);
  if (!context) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return context;
};
