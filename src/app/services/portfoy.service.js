import apiClient from "@/app/lib/apiClient";

const BASE = "/portfoy";
const unwrap = (response) => response?.data ?? response;

export async function getPortfoySaglik(signal) {
  return unwrap(await apiClient.get(`${BASE}/saglik`, { signal }));
}

export async function getPortfoyEmlaklar(
  { ara = "", sayfa = 1, sayfaBoyutu = 20 } = {},
  signal,
) {
  return unwrap(
    await apiClient.get(`${BASE}/emlaklar`, {
      params: { ara: ara.trim() || undefined, sayfa, sayfaBoyutu },
      signal,
    }),
  );
}

function fileNameFromDisposition(disposition, fallback) {
  if (!disposition) return fallback;
  const utf8 = disposition.match(/filename\*=UTF-8''([^;]+)/i);
  if (utf8) {
    try {
      return decodeURIComponent(utf8[1]);
    } catch {}
  }
  const plain = disposition.match(/filename="?([^";]+)"?/i);
  return plain?.[1] ?? fallback;
}

function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  document.body.appendChild(link);
  link.click();
  link.remove();
  // Delay revocation to let browsers begin the download.
  setTimeout(() => URL.revokeObjectURL(url), 60_000);
}

export async function exportPortfoyExcel(emlakIds = null) {
  if (Array.isArray(emlakIds) && emlakIds.length === 0)
    throw new Error("En az bir villa seçmelisin.");
  const response = await apiClient.post(
    `${BASE}/export`,
    { emlakIds },
    { responseType: "blob" },
  );
  const fallback = `Goksoft_Portfoy_${new Date().toISOString().slice(0, 10)}.xlsx`;
  downloadBlob(
    response.data,
    fileNameFromDisposition(
      response.headers?.["content-disposition"],
      fallback,
    ),
  );
}

export async function downloadPortfoyTemplate() {
  const response = await apiClient.get(`${BASE}/import/sablon`, {
    responseType: "blob",
  });
  downloadBlob(response.data, "Goksoft_Portfoy_Sablonu.xlsx");
}

export async function previewPortfoyImport(file, signal) {
  const form = new FormData();
  form.append("file", file);
  return unwrap(
    await apiClient.post(`${BASE}/import/onizleme`, form, { signal }),
  );
}

export async function confirmPortfoyImport(file, sha256, seciliSatirlar) {
  const form = new FormData();
  form.append("file", file);
  form.append("sha256", sha256);
  form.append("seciliSatirlar", JSON.stringify(seciliSatirlar));
  return unwrap(await apiClient.post(`${BASE}/import/onayla`, form));
}

export async function getPortfoyError(error, fallback = "İşlem başarısız.") {
  const data = error?.response?.data;
  if (data instanceof Blob) {
    try {
      const value = JSON.parse(await data.text());
      return value?.message || value?.detail || value?.title || fallback;
    } catch {
      return fallback;
    }
  }
  if (typeof data === "string") return data;
  return (
    data?.message || data?.detail || data?.title || error?.message || fallback
  );
}
