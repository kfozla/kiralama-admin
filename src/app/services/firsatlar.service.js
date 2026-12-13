import apiClient from "@/app/lib/apiClient";

function paramsFor(filters = {}) {
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(filters)) {
    if (value == null || value === "") continue;
    if (Array.isArray(value)) {
      for (const item of value) params.append(key, String(item));
    } else {
      params.set(key, String(value));
    }
  }
  return params.toString();
}

export async function getFirsatIndirimleri(filters = {}) {
  const qs = paramsFor(filters);
  const { data } = await apiClient.get(
    `/EmlakIndirim/aktif${qs ? `?${qs}` : ""}`,
  );
  return data?.data ?? data;
}

export async function getKisaKonaklamaFirsatlari(filters = {}) {
  const qs = paramsFor(filters);
  const { data } = await apiClient.get(
    `/Emlak/kisa-konaklama-firsatlari${qs ? `?${qs}` : ""}`,
  );
  return data?.data ?? data;
}

export async function removeFirsatIndirim(id) {
  await apiClient.delete(`/EmlakIndirim/${id}`);
}

export function firsatApiError(error) {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  if (data?.errors) {
    return Object.entries(data.errors)
      .flatMap(([key, values]) =>
        (Array.isArray(values) ? values : [values]).map((v) => `${key}: ${v}`),
      )
      .join(" | ");
  }
  return (
    data?.message ?? data?.title ?? error?.message ?? "İşlem başarısız oldu."
  );
}
