import { api } from "./api";

export const fetchGigScore = async () => {
  const response = await api.get("/gigscore/compute");
  return response.data;
};
