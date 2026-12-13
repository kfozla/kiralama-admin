import apiClient from "@/app/lib/apiClient";

const ROOT = "/EmlakIndirim";

export async function getEmlakIndirimleri(emlakId) {
  const { data } = await apiClient.get(`${ROOT}/emlak/${emlakId}`);
  return data?.items ?? data?.data ?? data;
}

export async function createEmlakIndirim(emlakId, values) {
  const { data } = await apiClient.post(ROOT, {
    emlakId: Number(emlakId),
    baslangicTarihi: values.baslangicTarihi,
    bitisTarihi: values.bitisTarihi,
    indirimYuzdesi: Number(values.indirimYuzdesi),
  });
  return data;
}

export async function updateEmlakIndirim(id, emlakId, values) {
  const { data } = await apiClient.put(`${ROOT}/${id}`, {
    emlakId: Number(emlakId),
    baslangicTarihi: values.baslangicTarihi,
    bitisTarihi: values.bitisTarihi,
    indirimYuzdesi: Number(values.indirimYuzdesi),
  });
  return data;
}

export async function deleteEmlakIndirim(id) {
  await apiClient.delete(`${ROOT}/${id}`);
}
