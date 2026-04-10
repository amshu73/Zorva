import { api } from "./api";

export const fetchIncomeSummary = async () => {
  const response = await api.get("/income/summary");
  return response.data;
};

export const fetchIncomeHistory = async () => {
  const response = await api.get("/income/history?limit=10&page=1");
  return response.data;
};
