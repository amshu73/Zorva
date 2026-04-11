import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Location from "expo-location";
import * as Notifications from "expo-notifications";
import { api } from "./api";

const isNetworkError = (error) => {
  if (error?.response) {
    return false;
  }
  return error?.code === "ECONNABORTED"
    || error?.message?.includes("Network")
    || error?.message?.includes("timeout")
    || !error?.response;
};

const getLastTenDigits = (phone = "") => {
  const digits = String(phone).replace(/\D/g, "");
  return digits.slice(-10) || "0000000000";
};

const maskPhone = (phone = "") => {
  const lastTenDigits = getLastTenDigits(phone);
  return `+**-***${lastTenDigits.slice(-4)}`;
};

const getOfflineWorker = (phone) => {
  const lastTenDigits = getLastTenDigits(phone);
  if (lastTenDigits === "9876543210") {
    return {
      worker_id: "demo-raju",
      name: "Raju Kumar",
      phone: "+91-9876543210",
      email: "raju@zorva.app",
      gigscore: 724,
      platforms: ["swiggy", "ola", "zomato"],
      demo_profile: "raju",
      offline: true,
    };
  }
  return {
    worker_id: `offline-${lastTenDigits}`,
    name: "Zorva Worker",
    phone: `+91-${lastTenDigits}`,
    email: `${lastTenDigits}@offline.zorva.app`,
    gigscore: 0,
    platforms: ["swiggy"],
    demo_profile: "new-worker",
    offline: true,
  };
};

export const loginWorker = async (phone, password) => {
  try {
    const response = await api.post("/auth/login", { phone, password });
    return response.data;
  } catch (error) {
    if (!isNetworkError(error)) {
      throw error;
    }
    const timestamp = Date.now();
    const requestId = `offline-login-${timestamp}`;
    const worker = getOfflineWorker(phone);

    await AsyncStorage.setItem("zorva_pending_offline_login", JSON.stringify({
      phone,
      password,
      request_id: requestId,
      worker,
    }));
    
    return {
      success: true,
      data: {
        request_id: requestId,
        requires_otp: true,
        delivery_channel: "demo",
        destination_masked: maskPhone(phone),
        delivery_provider: "local-demo",
        debug_otp: "123456",
        offline: true,
      },
      message: "Offline demo OTP generated",
    };
  }
};

export const verifyLoginOtp = async (requestId, otpCode) => {
  if (requestId.startsWith("offline-login-")) {
    if (otpCode !== "123456") {
      throw new Error("Invalid OTP code");
    }
    
    const pendingStr = await AsyncStorage.getItem("zorva_pending_offline_login");
    if (!pendingStr) {
      throw new Error("Offline session expired");
    }
    
    const pending = JSON.parse(pendingStr);
    const worker = pending.worker;
    
    return {
      success: true,
      data: {
        token: `local-demo-token-${requestId}`,
        worker_id: worker.worker_id,
        name: worker.name,
        gigscore: worker.gigscore,
        phone: worker.phone,
        email: worker.email,
        platforms: worker.platforms,
        demo_profile: worker.demo_profile,
        offline: true,
      },
      message: "Offline demo login verified",
    };
  }

  const response = await api.post("/auth/verify-login-otp", { request_id: requestId, otp_code: otpCode });
  return response.data;
};

export const registerWorker = async (payload) => {
  try {
    const response = await api.post("/auth/register", payload);
    return response.data;
  } catch (error) {
    if (!isNetworkError(error)) {
      throw error;
    }

    const timestamp = Date.now();
    const lastTenDigits = getLastTenDigits(payload.phone);
    const worker = {
      worker_id: `offline-${lastTenDigits}`,
      name: payload.name,
      phone: `+91-${lastTenDigits}`,
      email: payload.email,
      gigscore: 0,
      platforms: payload.platforms || ["swiggy"],
      demo_profile: "new-worker",
      offline: true,
    };
    
    return {
      success: true,
      data: {
        token: `local-demo-token-register-${timestamp}`,
        worker_id: worker.worker_id,
        name: worker.name,
        gigscore: 0,
        phone: worker.phone,
        email: worker.email,
        platforms: worker.platforms,
        demo_profile: worker.demo_profile,
        offline: true,
        worker,
      },
      message: "Offline demo registration complete",
      _offline_worker: worker,
    };
  }
};

export const googleSignInWithIdToken = async (googleIdToken, name = "", email = "") => {
  try {
    const response = await api.post("/auth/google-signin", {
      google_id_token: googleIdToken,
      name: name || undefined,
      email: email || undefined,
    });
    return response.data;
  } catch (error) {
    if (!isNetworkError(error)) {
      throw error;
    }
    
    // Fallback for offline mode
    const worker = {
      worker_id: "google-offline-worker",
      name: name || "Google User",
      phone: "+91-0000000000",
      email: email || "google@offline.zorva.app",
      gigscore: 0,
      platforms: ["swiggy"],
      demo_profile: "new-worker",
      offline: true,
    };

    return {
      success: true,
      data: {
        token: `local-demo-token-google-${Date.now()}`,
        worker_id: worker.worker_id,
        name: worker.name,
        phone: worker.phone,
        email: worker.email,
        gigscore: worker.gigscore,
        platforms: worker.platforms,
        demo_profile: worker.demo_profile,
        offline: true,
      },
      message: "Offline demo Google sign-in complete",
    };
  }
};

export const demoGoogleSignIn = async () => {
  const worker = {
    worker_id: "google-demo-worker",
    name: "Google Demo Worker",
    phone: "+91-9000000000",
    email: "demo.google@zorva.app",
    gigscore: 0,
    platforms: ["swiggy"],
    demo_profile: "new-worker",
    offline: true,
  };

  return {
    success: true,
    data: {
      token: `local-demo-token-google-${Date.now()}`,
      worker_id: worker.worker_id,
      name: worker.name,
      phone: worker.phone,
      email: worker.email,
      gigscore: worker.gigscore,
      platforms: worker.platforms,
      demo_profile: worker.demo_profile,
      offline: true,
    },
    message: "Demo Google sign-in complete",
  };
};

export const normalizeWorkerSession = (worker = {}, fallback = {}) => ({
  worker_id: worker.worker_id || worker.id || fallback.worker_id || "",
  name: worker.name || fallback.name || "",
  phone: worker.phone || fallback.phone || "",
  email: worker.email || fallback.email || "",
  gigscore: worker.gigscore ?? fallback.gigscore ?? 0,
  platforms: worker.platforms || fallback.platforms || [],
  gender: worker.gender || fallback.gender || null,
  demo_profile: worker.demo_profile || fallback.demo_profile,
  offline: worker.offline || fallback.offline,
});

export const fetchWorkerProfileWithToken = async (token) => {
  const response = await api.get("/auth/me", {
    headers: {
      Authorization: `Bearer ${token}`,
    },
  });
  return response.data.data.worker;
};

export const hydrateWorkerSession = async (token, fallback = {}) => {
  if (token?.startsWith("local-demo-token-")) {
    return normalizeWorkerSession(fallback, fallback);
  }
  try {
    const worker = await fetchWorkerProfileWithToken(token);
    return normalizeWorkerSession(worker, fallback);
  } catch {
    return normalizeWorkerSession(fallback, fallback);
  }
};

export const saveSession = async (token, worker) => {
  await AsyncStorage.setItem("zorva_token", token);
  await AsyncStorage.setItem("zorva_worker", JSON.stringify(normalizeWorkerSession(worker, worker)));
  
  // Register Expo push token for notifications
  try {
    const { status: existingStatus } = await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;
    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }
    if (finalStatus === "granted") {
      const expoPushToken = await Notifications.getExpoPushTokenAsync({
        projectId: "zorva",
      });
      if (expoPushToken?.data) {
        await api.post(
          "/auth/update-fcm-token",
          { fcm_token: expoPushToken.data },
          { headers: { Authorization: `Bearer ${token}` } }
        );
        console.log("Expo push token registered:", expoPushToken.data);
      }
    }
  } catch (error) {
    console.log("Push token registration failed (non-critical):", error);
  }
  
  // Update location on login
  try {
    const { status } = await Location.requestForegroundPermissionsAsync();
    if (status === "granted") {
      const location = await Location.getCurrentPositionAsync({
        accuracy: Location.Accuracy.Balanced,
      });
      await api.post(
        "/location/update",
        {
          latitude: location.coords.latitude,
          longitude: location.coords.longitude,
          is_online: true,
        },
        { headers: { Authorization: `Bearer ${token}` } }
      );
    }
  } catch (error) {
    console.log("Location update on login failed (non-critical):", error);
  }
};

export const getSessionWorker = async () => {
  const raw = await AsyncStorage.getItem("zorva_worker");
  return raw ? JSON.parse(raw) : null;
};

export const logoutWorker = async () => {
  await AsyncStorage.multiRemove(["zorva_token", "zorva_worker"]);
};
