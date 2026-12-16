import apiClient from "@/app/lib/apiClient";

const BASE = "/emlak/toplu-islemler";

export async function getTopluEmlaklar(params, signal) {
  const response = await apiClient.get("/portfoy/emlaklar", { params, signal });
  return response.data;
}

export async function previewTopluIslem(tur, payload) {
  const response = await apiClient.post(`${BASE}/${tur}/onizleme`, payload, {
    timeout: 60000,
  });
  return response.data;
}

export async function applyTopluIslem(tur, payload) {
  const response = await apiClient.post(`${BASE}/${tur}/uygula`, payload, {
    timeout: 120000,
  });
  return response.data;
}

export function getTopluIslemError(error) {
  const data = error.response?.data;
  if (data?.errors) {
    return Object.values(data.errors).flat().join(" | ");
  }
  return data?.message || data?.title || error.message || "İşlem başarısız.";
}
