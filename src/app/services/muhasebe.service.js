import apiClient from "@/app/lib/apiClient";

// Mevcut muhasebe endpoint'leri — değiştirilmedi.
export async function getMuhasebeOzet(params = {}) {
  const { data } = await apiClient.get("/Muhasebe/ozet", { params });
  return data;
}
export async function getMuhasebeRezervasyonlar(params = {}) {
  const { data } = await apiClient.get("/Muhasebe/rezervasyonlar", { params });
  return data;
}
export async function getMuhasebeAylikGrafik(params = {}) {
  const { data } = await apiClient.get("/Muhasebe/aylik-grafik", { params });
  return data;
}

// Yeni Kâr/Zarar endpoint'leri.
export async function getKarZararAylik({ yil, ay } = {}) {
  const { data } = await apiClient.get("/muhasebe/kar-zarar", {
    params: { yil, ay },
  });
  return data;
}
export async function getKarZararYillik(yil) {
  const { data } = await apiClient.get("/muhasebe/kar-zarar/yillik", {
    params: { yil },
  });
  return data;
}

// Tek seferlik giderler.
export async function getGiderler(params = {}) {
  const { data } = await apiClient.get("/muhasebe/giderler", { params });
  return data;
}
export async function createGider(payload) {
  const { data } = await apiClient.post("/muhasebe/giderler", payload);
  return data;
}
export async function updateGider(id, payload) {
  const { data } = await apiClient.put(`/muhasebe/giderler/${id}`, payload);
  return data;
}
export async function deleteGider(id) {
  await apiClient.delete(`/muhasebe/giderler/${id}`);
}

// Sabit giderler.
export async function getSabitGiderler() {
  const { data } = await apiClient.get("/muhasebe/sabit-giderler");
  return data;
}
export async function createSabitGider(payload) {
  const { data } = await apiClient.post("/muhasebe/sabit-giderler", payload);
  return data;
}
export async function updateSabitGider(id, payload) {
  const { data } = await apiClient.put(
    `/muhasebe/sabit-giderler/${id}`,
    payload,
  );
  return data;
}
export async function updateSabitGiderTutar(id, tutar) {
  const { data } = await apiClient.put(`/muhasebe/sabit-giderler/${id}/tutar`, {
    tutar,
  });
  return data;
}
export async function stopSabitGider(id) {
  await apiClient.delete(`/muhasebe/sabit-giderler/${id}`);
}
