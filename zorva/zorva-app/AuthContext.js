import React, { createContext, useState, useEffect, useCallback } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

export const AuthContext = createContext();

export function AuthProvider({ children }) {
  const [state, dispatch] = useState({
    isLoading: true,
    isSignedIn: false,
    token: null,
  });

  useEffect(() => {
    checkAuth();
  }, []);

  const checkAuth = async () => {
    try {
      const token = await AsyncStorage.getItem("zorva_token");
      dispatch({
        isLoading: false,
        isSignedIn: !!token,
        token: token || null,
      });
    } catch (e) {
      console.error("Auth check error:", e);
      dispatch({
        isLoading: false,
        isSignedIn: false,
        token: null,
      });
    }
  };

  const authContext = {
    signIn: async (credentials) => {
      try {
        // This will be called by LoginScreen after successful login
        await checkAuth();
      } catch (e) {
        console.error("Sign in error:", e);
      }
    },
    signUp: async (credentials) => {
      try {
        // This will be called by RegisterScreen after successful registration
        await checkAuth();
      } catch (e) {
        console.error("Sign up error:", e);
      }
    },
    signOut: async () => {
      try {
        await AsyncStorage.multiRemove(["zorva_token", "zorva_worker"]);
        dispatch({
          isLoading: false,
          isSignedIn: false,
          token: null,
        });
      } catch (e) {
        console.error("Sign out error:", e);
      }
    },
    reCheck: checkAuth,
  };

  return (
    <AuthContext.Provider value={{ state, ...authContext }}>
      {children}
    </AuthContext.Provider>
  );
}
