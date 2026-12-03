import apiClient from "./apiClient";

export async function startWhatsAppOAuth() {
  const response = await apiClient.get("/whatsapp/oauth/start");

  return response.data;
}

export async function completeWhatsAppOAuth(payload) {
  const response = await apiClient.post("/whatsapp/oauth/complete", payload);

  return response.data;
}

export async function getWhatsAppAccounts() {
  const response = await apiClient.get("/whatsapp/accounts");

  return response.data;
}

export async function disconnectWhatsAppAccount(id) {
  const response = await apiClient.delete(`/whatsapp/accounts/${id}`);

  return response.data;
}

export function getWhatsAppApiError(error) {
  const data = error?.response?.data;

  if (typeof data === "string" && data.trim()) {
    return data;
  }

  return (
    data?.error ||
    data?.message ||
    data?.title ||
    error?.message ||
    "WhatsApp işlemi sırasında hata oluştu."
  );
}
