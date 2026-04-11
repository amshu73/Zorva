import AsyncStorage from "@react-native-async-storage/async-storage";
import { createClient } from "@supabase/supabase-js";
import * as WebBrowser from "expo-web-browser";
import { makeRedirectUri } from "expo-auth-session";

WebBrowser.maybeCompleteAuthSession();

const SUPABASE_URL = "https://fnffntjrgknqvzxjsnfa.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6ImZuZmZudGpyZ2tucXZ6eGpzbmZhIiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzU4MDAyODQsImV4cCI6MjA5MTM3NjI4NH0.6rjrQYsxsIsdOHK3mSiy2bRmyuXDu0v3YxCqS5H-upo";

export const supabase = createClient(SUPABASE_URL, SUPABASE_ANON_KEY, {
  auth: {
    storage: AsyncStorage,
    autoRefreshToken: true,
    persistSession: true,
    detectSessionInUrl: false,
    flowType: "implicit",
  },
});

export async function signInWithGoogle() {
  const redirectTo = makeRedirectUri({
    scheme: "com.zorva.app",
    path: "auth/callback",
  });

  await supabase.auth.signOut();

  const { data, error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      skipBrowserRedirect: true,
    },
  });

  if (error) throw error;

  const result = await WebBrowser.openAuthSessionAsync(data?.url ?? "", redirectTo);

  if (result.type === "success") {
    const { url } = result;
    const fragment = url.split("#")[1] ?? url.split("?")[1] ?? "";
    const params = new URLSearchParams(fragment);
    const accessToken = params.get("access_token");
    const refreshToken = params.get("refresh_token") ?? "";

    if (!accessToken) throw new Error("Google sign-in failed: no token returned");

    const { error: setError } = await supabase.auth.setSession({
      access_token: accessToken,
      refresh_token: refreshToken,
    });
    if (setError) throw setError;
  } else if (result.type === "cancel" || result.type === "dismiss") {
    throw new Error("Google sign-in was cancelled");
  }

  const { data: sessionData, error: getSessionError } = await supabase.auth.getSession();
  if (getSessionError) throw getSessionError;

  return sessionData.session;
}

export async function getSupabaseSession() {
  const { data } = await supabase.auth.getSession();
  return data.session;
}

export async function signOutSupabase() {
  await supabase.auth.signOut();
}
