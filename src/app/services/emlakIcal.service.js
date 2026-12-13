import apiClient from "@/app/lib/apiClient";

// apiClient baseURL'si mevcut projede /api içeriyor olmalı.
export async function getEmlakIcalBaglantilari(emlakId) {
  const response = await apiClient.get(`/EmlakIcal/emlak/${emlakId}`);
  return response.data;
}

export async function createEmlakIcalBaglanti(payload) {
  const response = await apiClient.post("/EmlakIcal", payload);
  return response.data;
}

export async function syncEmlakIcalBaglanti(baglantiId) {
  const response = await apiClient.post(`/EmlakIcal/${baglantiId}/sync`);
  return response.data;
}

export async function deleteEmlakIcalBaglanti(baglantiId) {
  await apiClient.delete(`/EmlakIcal/${baglantiId}`);
}
