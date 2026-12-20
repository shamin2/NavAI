import api from "./api";

export async function checkHealth(signal?: AbortSignal) {
  const response = await api.get("/health", {
    signal,
    timeout: 5000
  });

  return response.data;
}