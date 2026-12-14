import apiClient from "@/app/lib/apiClient";

const BASE = "/Rapor";

export async function createRapor(payload) {
  const { data } = await apiClient.post(`${BASE}/olustur`, payload);
  return data; // { id, rapor }
}

export async function getGecmisRaporlar() {
  const { data } = await apiClient.get(`${BASE}/gecmis`);
  return Array.isArray(data) ? data : [];
}

export async function getRapor(id) {
  const { data } = await apiClient.get(`${BASE}/${encodeURIComponent(id)}`);
  return data;
}

export async function deleteRapor(id) {
  await apiClient.delete(`${BASE}/${encodeURIComponent(id)}`);
}

export async function downloadRaporExcel(
  id,
  fileName = `Goksoft_Rapor_${id}.xlsx`,
) {
  // Auth token / cookies apiClient ile gönderilir; window.open kullanmayın.
  const response = await apiClient.get(
    `${BASE}/${encodeURIComponent(id)}/excel`,
    {
      responseType: "blob",
    },
  );
  const blob = response.data;
  if (blob.type?.includes("json")) {
    const message = await blob.text();
    throw new Error(message);
  }
  const url = URL.createObjectURL(blob);
  try {
    const a = document.createElement("a");
    a.href = url;
    a.download = fileName.replace(/[\\/:*?"<>|]/g, "_");
    document.body.appendChild(a);
    a.click();
    a.remove();
  } finally {
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}

export function raporError(error) {
  const d = error?.response?.data;
  const detail = d?.errors && Object.values(d.errors).flat().join(" ");
  return (
    detail ||
    d?.message ||
    d?.error ||
    d?.title ||
    error?.message ||
    "İşlem başarısız."
  );
}
