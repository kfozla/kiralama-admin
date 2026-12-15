import apiClient from "@/app/lib/apiClient";

const BASE = "/sms-ayarlari";
const extract = (response) => response?.data ?? response;

export async function getSmsAyarlari(signal) {
  return extract(await apiClient.get(BASE, { signal }));
}

// Backend V2's PUT is a FULL replacement. Do not omit reminder fields.
export async function updateSmsAyarlari(data) {
  return extract(
    await apiClient.put(BASE, {
      aktif: Boolean(data.aktif),
      onayOtomatikGonder: Boolean(data.onayOtomatikGonder),
      onayMesajSablonu: String(data.onayMesajSablonu ?? ""),
      iptalOtomatikGonder: Boolean(data.iptalOtomatikGonder),
      iptalMesajSablonu: String(data.iptalMesajSablonu ?? ""),
      girisHatirlatmaAktif: Boolean(data.girisHatirlatmaAktif),
      girisHatirlatmaGunOnce: Number(data.girisHatirlatmaGunOnce),
      girisHatirlatmaSaat: String(data.girisHatirlatmaSaat ?? "10:00"),
      girisMesajSablonu: String(data.girisMesajSablonu ?? ""),
      cikisHatirlatmaAktif: Boolean(data.cikisHatirlatmaAktif),
      cikisHatirlatmaGunOnce: Number(data.cikisHatirlatmaGunOnce),
      cikisHatirlatmaSaat: String(data.cikisHatirlatmaSaat ?? "10:00"),
      cikisMesajSablonu: String(data.cikisMesajSablonu ?? ""),
    }),
  );
}

export async function getSmsGonderimler(take = 50, signal) {
  const response = extract(
    await apiClient.get(`${BASE}/gonderimler`, {
      params: { take: Math.min(100, Math.max(1, Number(take) || 50)) },
      signal,
    }),
  );
  return Array.isArray(response) ? response : [];
}

// Nullable choice: null means use backend automation setting.
export async function changeRezervasyonStatusWithSms(
  id,
  durum,
  smsGonderilsinMi = null,
) {
  return extract(
    await apiClient.patch(`/Rezervasyon/${id}/durum`, {
      durum,
      smsGonderilsinMi:
        smsGonderilsinMi === null ? null : Boolean(smsGonderilsinMi),
    }),
  );
}

export function getSmsApiError(error, fallback = "İşlem gerçekleştirilemedi.") {
  const detail = error?.response?.data;
  if (typeof detail === "string") return detail;
  return detail?.message || detail?.title || error?.message || fallback;
}
