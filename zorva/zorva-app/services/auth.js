import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "./api";

export const loginWorker = async (phone, password) => {
  const response = await api.post("/auth/login", { phone, password });
  return response.data;
};

export const verifyLoginOtp = async (requestId, otpCode) => {
  const response = await api.post("/auth/verify-login-otp", { request_id: requestId, otp_code: otpCode });
  return response.data;
};

export const registerWorker = async (payload) => {
  const response = await api.post("/auth/register", payload);
  return response.data;
};

export const normalizeWorkerSession = (worker = {}, fallback = {}) => ({
  worker_id: worker.worker_id || worker.id || fallback.worker_id || "",
  name: worker.name || fallback.name || "",
  phone: worker.phone || fallback.phone || "",
  email: worker.email || fallback.email || "",
  gigscore: worker.gigscore ?? fallback.gigscore ?? 0,
  platforms: worker.platforms || fallback.platforms || [],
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
};

export const getSessionWorker = async () => {
  const raw = await AsyncStorage.getItem("zorva_worker");
  return raw ? JSON.parse(raw) : null;
};

export const logoutWorker = async () => {
  await AsyncStorage.multiRemove(["zorva_token", "zorva_worker"]);
};
