import apiClient from "./apiClient";

export async function getInstagramAccounts() {
  const response = await apiClient.get("/instagram/accounts");

  return response.data;
}

export async function startInstagramOAuth() {
  const response = await apiClient.get("/instagram/oauth/start");

  return response.data;
}

export async function disconnectInstagramAccount(id) {
  const response = await apiClient.delete(`/instagram/accounts/${id}`);

  return response.data;
}

export function getInstagramApiError(error) {
  const data = error?.response?.data;

  if (typeof data === "string" && data.trim()) {
    return data;
  }

  return (
    data?.message ||
    data?.title ||
    error?.message ||
    "Instagram işlemi sırasında hata oluştu."
  );
}
