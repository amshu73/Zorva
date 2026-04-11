import axios from "axios";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { API_BASE_URL } from "../config";

export const api = axios.create({
  baseURL: API_BASE_URL,
  timeout: 10000,
});

const getStoredWorker = async () => {
  const rawWorker = await AsyncStorage.getItem("zorva_worker");
  return rawWorker ? JSON.parse(rawWorker) : null;
};

api.interceptors.request.use(async (config) => {
  const token = await AsyncStorage.getItem("zorva_token");
  const worker = await getStoredWorker();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  if (worker?.worker_id) {
    const method = (config.method || "get").toLowerCase();
    if (["get", "delete"].includes(method)) {
      config.params = {
        ...(config.params || {}),
        worker_id: config.params?.worker_id || worker.worker_id,
      };
    } else if (config.data instanceof FormData) {
      if (!config.data.has("worker_id")) {
        config.data.append("worker_id", worker.worker_id);
      }
    } else if (config.data && typeof config.data === "object" && !Array.isArray(config.data)) {
      config.data = {
        worker_id: config.data.worker_id || worker.worker_id,
        ...config.data,
      };
    } else if (!config.data) {
      config.data = { worker_id: worker.worker_id };
    }
  }
  return config;
});

api.interceptors.response.use(
  (response) => response,
  async (error) => {
    if (error.response?.status === 401) {
      // Don't clear storage for local demo tokens (they're offline-safe)
      const token = await AsyncStorage.getItem("zorva_token");
      if (!token?.startsWith("local-demo-token-")) {
        await AsyncStorage.multiRemove(["zorva_token", "zorva_worker"]);
      }
    }
    return Promise.reject(error);
  }
);

export const extractApiMessage = (error) =>
  error?.response?.data?.message
  || error?.response?.data?.detail?.message
  || (typeof error?.response?.data?.detail === "string" ? error.response.data.detail : "")
  || error?.message
  || "";

export const getWorkerId = async () => {
  const worker = await getStoredWorker();
  return worker?.worker_id || "";
};

export const getWorkerSession = getStoredWorker;

export const handleApiError = (error) => {
  const extractedMessage = extractApiMessage(error);
  if (extractedMessage) {
    return extractedMessage;
  }
  if (error.response?.status === 500) {
    return "Zorva hit a server issue. Demo fallback is still available.";
  }
  if (error.code === "ECONNABORTED") {
    return "The request took too long. Please retry once.";
  }
  if (error.message?.includes("Network")) {
    return "Could not reach the Zorva backend. Showing demo-ready fallback data.";
  }
  return "Something went wrong. Please try again.";
};
