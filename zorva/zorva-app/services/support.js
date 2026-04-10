import AsyncStorage from "@react-native-async-storage/async-storage";
import { api } from "./api";

const getWorkerId = async () => {
  const worker = await AsyncStorage.getItem("zorva_worker");
  return worker ? JSON.parse(worker).worker_id : null;
};

export const fetchAssistantLanguages = async () => {
  const response = await api.get("/support/languages");
  return response.data;
};

export const sendAssistantMessage = async (payload) => {
  const workerId = await getWorkerId();
  const response = await api.post("/support/assistant/chat", {
    ...payload,
    worker_id: workerId,
  });
  return response.data;
};

export const fetchWomenMode = async () => {
  const workerId = await getWorkerId();
  const response = await api.get("/support/women-mode", {
    headers: { "X-Worker-ID": workerId },
  });
  return response.data;
};

export const sendWomenModeCheckIn = async (payload) => {
  const workerId = await getWorkerId();
  const response = await api.post("/support/women-mode/check-in", {
    ...payload,
    worker_id: workerId,
  });
  return response.data;
};
