"use client";
import { useEffect, useMemo, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useRouter } from "next/navigation";
import {
  House,
  CalendarDays,
  Users,
  UserRound,
  Phone,
  Mail,
  Wallet,
  Tags,
  Percent,
  ArrowLeft,
  Save,
  Loader2,
  AlertCircle,
  AlertTriangle,
  X,
  CheckCircle2,
  Info,
} from "lucide-react";
import { createRezervasyon } from "@/app/services/rezervasyon.service";
import { getEmlakIndirimleri } from "@/app/services/emlakIndirim.service";
import {
  getTakvimBlokeleri,
  getTakvimFiyatlari,
  takvimApiError,
} from "@/app/services/emlakTakvim.service";
import EmlakSearch from "@/components/emlak/emlakSearch";
import { getEmlakById } from "@/app/services/emlak.service";
import {
  todayISO,
  addDays,
  formatPrice,
  normalizePriceRanges,
  getDailyPriceInfo,
  rangesOverlap,
} from "@/utils/emlakCalendar";
const inputClass =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm text-slate-800 outline-none transition focus:border-blue-500 focus:ring-4 focus:ring-blue-50 disabled:bg-slate-50 disabled:text-slate-400";
const labelClass = "mb-2 block text-sm font-semibold text-slate-700";
const initialDiscount = {
  indirimModu: "genel",
  genelIndirimTipi: 0,
  genelIndirimDegeri: "0",
  evSahibiIndirimTipi: 0,
  evSahibiIndirimDegeri: "0",
  acenteIndirimTipi: 0,
  acenteIndirimDegeri: "0",
  temizlikUcretiAlinsin: true,
};

const roundMoney = (value) => Math.round((value + Number.EPSILON) * 100) / 100;

const initialForm = {
  girisTarihi: "",
  cikisTarihi: "",
  kisiSayisi: "2",
  musteriAd: "",
  musteriSoyad: "",
  telefon: "",
  email: "",
};
function getVillaName(villa) {
  return (
    villa?.["emlakAdı"] ?? villa?.emlakAdi ?? villa?.ad ?? `Emlak #${villa.id}`
  );
}
function getNights(start, end) {
  if (!start || !end || start >= end) return 0;
  const from = Date.parse(`${start}T00:00:00Z`);
  const to = Date.parse(`${end}T00:00:00Z`);
  return Math.round((to - from) / 86400000);
}
export default function rezervasyonForm() {
  const router = useRouter();
  const [form, setForm] = useState(initialForm);
  const [discount, setDiscount] = useState(initialDiscount);
  const [discountOpen, setDiscountOpen] = useState(false);
  // EmlakSearch React Hook Form üzerinden sadece villa ID'sini yönetir.
  const { control: emlakControl } = useForm({
    defaultValues: { emlakId: null },
  });
  const selectedEmlakId = useWatch({ control: emlakControl, name: "emlakId" });
  const [selectedVilla, setSelectedVilla] = useState(null);
  const [blokeler, setBlokeler] = useState([]);
  const [fiyatlar, setFiyatlar] = useState([]);
  const [takvimIndirimleri, setTakvimIndirimleri] = useState([]);
  const [loadingEmlak, setLoadingEmlak] = useState(false);
  const [loadingTakvim, setLoadingTakvim] = useState(false);
  const [takvimLoaded, setTakvimLoaded] = useState(false);
  const [saving, setSaving] = useState(false);
  const [showMinimumConfirm, setShowMinimumConfirm] = useState(false);
  const [error, setError] = useState("");
  const today = todayISO();
  const update = (key, value) => {
    setForm((current) => ({
      ...current,
      [key]: value,
    }));
    setError("");
    setShowMinimumConfirm(false);
  };
  // Bütün emlakları çekmek yerine sadece seçilen emlağın detayını al.
  // Kapasite kontrolü ve fiyat özetindeki villa adı için gerekli.
  useEffect(() => {
    if (!selectedEmlakId) {
      setSelectedVilla(null);
      setLoadingEmlak(false);
      return;
    }
    let active = true;
    setLoadingEmlak(true);
    setSelectedVilla(null);
    setError("");
    getEmlakById(selectedEmlakId)
      .then((villa) => {
        if (!active) return;
        if (villa?.isDeleted) {
          throw new Error("Seçilen villa artık kullanılamıyor.");
        }
        setSelectedVilla(villa);
      })
      .catch((err) => {
        if (!active) return;
        setSelectedVilla(null);
        setError(err?.message || "Seçilen villa yüklenemedi.");
      })
      .finally(() => {
        if (active) setLoadingEmlak(false);
      });
    return () => {
      active = false;
    };
  }, [selectedEmlakId]);
  // Seçilen emlağın fiyat ve bloke kayıtlarını yükle.
  useEffect(() => {
    if (!selectedEmlakId) {
      setBlokeler([]);
      setFiyatlar([]);
      setTakvimIndirimleri([]);
      setTakvimLoaded(false);
      setLoadingTakvim(false);
      return;
    }
    let active = true;
    async function loadTakvim() {
      setLoadingTakvim(true);
      setTakvimLoaded(false);
      setBlokeler([]);
      setFiyatlar([]);
      setTakvimIndirimleri([]);
      setError("");
      try {
        // Başarısız indirim isteğinde normal fiyatı doğruymuş gibi göstermeyelim.
        const [blocks, prices, discounts] = await Promise.all([
          getTakvimBlokeleri(selectedEmlakId),
          getTakvimFiyatlari(selectedEmlakId),
          getEmlakIndirimleri(selectedEmlakId),
        ]);
        if (!active) return;
        if (!Array.isArray(discounts)) {
          throw new Error(
            "Takvim indirimleri beklenen liste biçiminde gelmedi.",
          );
        }
        setBlokeler(blocks);
        setFiyatlar(prices);
        setTakvimIndirimleri(discounts);
        setTakvimLoaded(true);
      } catch (err) {
        if (active) setError(takvimApiError(err));
      } finally {
        if (active) setLoadingTakvim(false);
      }
    }
    loadTakvim();
    return () => {
      active = false;
    };
  }, [selectedEmlakId]);
  // Yeni villa seçilince eski villanın indirimleri taşınmaz.
  useEffect(() => {
    setDiscount({ ...initialDiscount });
    setDiscountOpen(false);
  }, [selectedEmlakId]);

  // Önceki villanın kapasitesini yeni seçimde kullanmayalım.
  const currentVilla =
    selectedVilla && Number(selectedVilla.id) === Number(selectedEmlakId)
      ? selectedVilla
      : null;
  const nights = getNights(form.girisTarihi, form.cikisTarihi);
  const minimumKonaklama = Number(currentVilla?.minimumKonaklamaSuresi ?? 1);
  const minimumTemizlik = Number(currentVilla?.minimumKonaklamaTemizlik ?? 0);
  const temizlikUcreti = Number(currentVilla?.temizlikUcreti ?? 0);
  const uygulanacakTemizlikUcreti =
    currentVilla &&
    minimumTemizlik > 0 &&
    nights > 0 &&
    nights < minimumTemizlik
      ? temizlikUcreti
      : 0;
  const minimumKonaklamaUygun = nights >= minimumKonaklama;
  const priceRanges = useMemo(() => normalizePriceRanges(fiyatlar), [fiyatlar]);
  const dateConflict = useMemo(() => {
    if (
      !takvimLoaded ||
      !form.girisTarihi ||
      !form.cikisTarihi ||
      nights <= 0
    ) {
      return false;
    }
    return blokeler.some((block) =>
      rangesOverlap(
        form.girisTarihi,
        form.cikisTarihi,
        String(block.baslangicTarihi).slice(0, 10),
        String(block.bitisTarihi).slice(0, 10),
      ),
    );
  }, [blokeler, form.girisTarihi, form.cikisTarihi, nights, takvimLoaded]);
  // İndirim öncesi gecelik fiyatları tek tek hesapla.
  // Backend de her geceyi [giriş, çıkış) aralığında hesaplıyor.
  const priceSummary = useMemo(() => {
    if (!takvimLoaded || nights <= 0) {
      return {
        total: null,
        originalTotal: null,
        calendarDiscountTotal: 0,
        discountedNights: 0,
        valid: false,
        missing: [],
      };
    }

    let originalTotal = 0;
    let discountedTotal = 0;
    let discountedNights = 0;
    const missing = [];

    for (
      let day = form.girisTarihi;
      day < form.cikisTarihi;
      day = addDays(day, 1)
    ) {
      const info = getDailyPriceInfo(day, priceRanges);
      if (info.conflict || info.price == null) {
        missing.push(day);
        continue;
      }

      const normalNightPrice = Number(info.price);
      if (!Number.isFinite(normalNightPrice) || normalNightPrice < 0) {
        missing.push(day);
        continue;
      }

      const matchingDiscounts = takvimIndirimleri.filter((item) => {
        const start = String(item.baslangicTarihi ?? "").slice(0, 10);
        const end = String(item.bitisTarihi ?? "").slice(0, 10);
        return start <= day && day < end;
      });

      // İndirimlerin çakışması veya geçersiz yüzde sessizce geçilmez.
      if (matchingDiscounts.length > 1) {
        missing.push(day);
        continue;
      }

      let nightlyPrice = normalNightPrice;
      if (matchingDiscounts.length === 1) {
        const percent = Number(matchingDiscounts[0].indirimYuzdesi);
        if (!Number.isFinite(percent) || percent < 0 || percent > 100) {
          missing.push(day);
          continue;
        }
        // Backend: Math.Round(..., 2, AwayFromZero), pozitif para tutarları.
        nightlyPrice = roundMoney((normalNightPrice * (100 - percent)) / 100);
        discountedNights += 1;
      }

      originalTotal += normalNightPrice;
      discountedTotal += nightlyPrice;
    }

    const valid = missing.length === 0;
    return {
      total: valid ? roundMoney(discountedTotal) : null,
      originalTotal: valid ? roundMoney(originalTotal) : null,
      calendarDiscountTotal: valid
        ? roundMoney(originalTotal - discountedTotal)
        : 0,
      discountedNights: valid ? discountedNights : 0,
      valid,
      missing,
    };
  }, [
    takvimLoaded,
    nights,
    form.girisTarihi,
    form.cikisTarihi,
    priceRanges,
    takvimIndirimleri,
  ]);
  const hasarDepozitosu = Number(currentVilla?.hasarDepozitosu ?? 0);

  // Bu hesaplama yalnızca önizleme içindir. Kesin tutarlar backend'de hesaplanır.
  // Backend: ev sahibi % brüt konaklamadan, acente % brüt komisyondan düşer.
  const brutKonaklama = priceSummary.valid ? priceSummary.total : 0;
  const komisyonOrani = Number(currentVilla?.komisyonOrani);
  const validCommission =
    Number.isFinite(komisyonOrani) &&
    komisyonOrani >= 0 &&
    komisyonOrani <= 100;
  const bazKomisyon = validCommission
    ? roundMoney((brutKonaklama * komisyonOrani) / 100)
    : 0;
  const evSahibiPayLimiti = Math.max(0, brutKonaklama - bazKomisyon);

  const genelMod = discount.indirimModu === "genel";
  const genelDeger = Number(discount.genelIndirimDegeri);
  const evDeger = Number(discount.evSahibiIndirimDegeri);
  const acenteDeger = Number(discount.acenteIndirimDegeri);

  // Genel indirimden SONRA komisyon, indirimli fiyat üzerinden yeniden hesaplanır.
  const genelIndirim =
    genelMod && discount.genelIndirimTipi === 1
      ? roundMoney((brutKonaklama * genelDeger) / 100)
      : genelMod && discount.genelIndirimTipi === 2
        ? roundMoney(genelDeger)
        : 0;

  // Pay bazlı indirimler genel indirim ile aynı anda uygulanmaz.
  const evSahibiIndirimi =
    !genelMod && discount.evSahibiIndirimTipi === 1
      ? roundMoney((brutKonaklama * evDeger) / 100)
      : !genelMod && discount.evSahibiIndirimTipi === 2
        ? roundMoney(evDeger)
        : 0;
  const acenteIndirimi =
    !genelMod && discount.acenteIndirimTipi === 1
      ? roundMoney((bazKomisyon * acenteDeger) / 100)
      : !genelMod && discount.acenteIndirimTipi === 2
        ? roundMoney(acenteDeger)
        : 0;

  const indirimHatasi = (() => {
    if (genelMod) {
      if (
        discount.genelIndirimTipi !== 0 &&
        (!Number.isFinite(genelDeger) || genelDeger < 0)
      )
        return "Genel indirim değeri geçersiz.";
      if (discount.genelIndirimTipi === 1 && genelDeger > 100)
        return "Genel indirim yüzdesi %100'ü geçemez.";
      if (genelIndirim > brutKonaklama)
        return "Genel indirim konaklama tutarını aşamaz.";
      if (discount.genelIndirimTipi !== 0 && !validCommission)
        return "Komisyon oranı okunamadı; genel indirim hesaplanamıyor.";
    } else {
      if (
        discount.evSahibiIndirimTipi !== 0 &&
        (!Number.isFinite(evDeger) || evDeger < 0)
      )
        return "Ev sahibi indirim değeri geçersiz.";
      if (
        discount.acenteIndirimTipi !== 0 &&
        (!Number.isFinite(acenteDeger) || acenteDeger < 0)
      )
        return "Acente indirim değeri geçersiz.";
      if (discount.evSahibiIndirimTipi === 1 && evDeger > 100)
        return "Ev sahibi yüzdesi %100'ü geçemez.";
      if (discount.acenteIndirimTipi === 1 && acenteDeger > 100)
        return "Acente yüzdesi %100'ü geçemez.";
      if (
        (discount.evSahibiIndirimTipi !== 0 ||
          discount.acenteIndirimTipi !== 0) &&
        !validCommission
      )
        return "Villa komisyon oranı okunamadı; indirim hesabı doğrulanamıyor.";
      if (
        discount.evSahibiIndirimTipi !== 0 &&
        evSahibiIndirimi > evSahibiPayLimiti
      )
        return "Ev sahibi indirimi ev sahibinin payını aşamaz.";
      if (discount.acenteIndirimTipi !== 0 && acenteIndirimi > bazKomisyon)
        return "Acente indirimi mevcut komisyonu aşamaz.";
    }
    return "";
  })();

  const toplamIndirim = roundMoney(
    genelIndirim + evSahibiIndirimi + acenteIndirimi,
  );
  const netKonaklama = roundMoney(brutKonaklama - toplamIndirim);
  const netKomisyon = genelMod
    ? roundMoney((netKonaklama * komisyonOrani) / 100)
    : roundMoney(bazKomisyon - acenteIndirimi);
  const netEvSahibiPayi = roundMoney(netKonaklama - netKomisyon);
  const netTemizlik = discount.temizlikUcretiAlinsin
    ? uygulanacakTemizlikUcreti
    : 0;
  const toplamRezervasyonTutari = priceSummary.valid
    ? roundMoney(netKonaklama + netTemizlik)
    : null;
  const hasDiscountChanges =
    (genelMod
      ? discount.genelIndirimTipi !== 0
      : discount.evSahibiIndirimTipi !== 0 ||
        discount.acenteIndirimTipi !== 0) || !discount.temizlikUcretiAlinsin;

  const updateDiscount = (key, value) => {
    setDiscount((previous) => ({ ...previous, [key]: value }));
    setError("");
  };

  const capacity = Number(currentVilla?.kapasite ?? currentVilla?.Kapasite);
  const capacityExceeded =
    currentVilla &&
    Number.isFinite(capacity) &&
    Number(form.kisiSayisi) > capacity;
  const invalidDates =
    !form.girisTarihi ||
    !form.cikisTarihi ||
    form.girisTarihi < today ||
    nights <= 0;
  const minimumAltinda = Boolean(
    currentVilla && nights > 0 && !minimumKonaklamaUygun,
  );
  // Minimum gece eksikliği tek başına kaydetmeyi engellemez; ikinci onay açılır.
  const canSave =
    !saving &&
    !loadingEmlak &&
    !loadingTakvim &&
    takvimLoaded &&
    selectedEmlakId &&
    currentVilla &&
    !invalidDates &&
    !dateConflict &&
    priceSummary.valid &&
    !indirimHatasi &&
    !capacityExceeded &&
    Number.isInteger(Number(form.kisiSayisi)) &&
    Number(form.kisiSayisi) > 0 &&
    form.musteriAd.trim() &&
    form.musteriSoyad.trim() &&
    form.telefon.trim();
  async function submitReservation(minimumSureIstisnasiOnaylandi = false) {
    if (!canSave || saving) return;
    // Onay verilmediyse kısa rezervasyonu doğrudan API'ye yollama.
    if (minimumAltinda && !minimumSureIstisnasiOnaylandi) {
      setShowMinimumConfirm(true);
      return;
    }

    setSaving(true);
    setError("");
    try {
      await createRezervasyon({
        emlakId: Number(selectedEmlakId),
        girisTarihi: form.girisTarihi,
        cikisTarihi: form.cikisTarihi,
        kisiSayisi: Number(form.kisiSayisi),
        musteriAd: form.musteriAd.trim(),
        musteriSoyad: form.musteriSoyad.trim(),
        telefon: form.telefon.trim(),
        email: form.email.trim() || null,
        genelIndirimTipi: genelMod ? discount.genelIndirimTipi : 0,
        genelIndirimDegeri:
          genelMod && discount.genelIndirimTipi !== 0 ? genelDeger : 0,
        evSahibiIndirimTipi: genelMod ? 0 : discount.evSahibiIndirimTipi,
        evSahibiIndirimDegeri:
          genelMod || discount.evSahibiIndirimTipi === 0 ? 0 : evDeger,
        acenteIndirimTipi: genelMod ? 0 : discount.acenteIndirimTipi,
        acenteIndirimDegeri:
          genelMod || discount.acenteIndirimTipi === 0 ? 0 : acenteDeger,
        temizlikUcretiAlinsin: discount.temizlikUcretiAlinsin,
        minimumSureIstisnasiOnaylandi: Boolean(
          minimumAltinda && minimumSureIstisnasiOnaylandi,
        ),
      });
      setShowMinimumConfirm(false);
      router.push("/rezervasyonlar");
      router.refresh();
    } catch (err) {
      setShowMinimumConfirm(false);
      setError(takvimApiError(err));
    } finally {
      setSaving(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!canSave) return;
    if (minimumAltinda) {
      setShowMinimumConfirm(true);
      return;
    }
    void submitReservation(false);
  }

  // Uyarı açıkken temel rezervasyon verileri değişirse eski onayı kapat.
  useEffect(() => {
    setShowMinimumConfirm(false);
  }, [
    selectedEmlakId,
    form.girisTarihi,
    form.cikisTarihi,
    form.kisiSayisi,
    form.musteriAd,
    form.musteriSoyad,
    form.telefon,
    form.email,
  ]);

  useEffect(() => {
    if (!showMinimumConfirm) return;
    const onKeyDown = (event) => {
      if (event.key === "Escape" && !saving) setShowMinimumConfirm(false);
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, [showMinimumConfirm, saving]);
  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <House size={21} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Konaklama Bilgileri
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Emlak, konaklama tarihleri ve misafir sayısı
            </p>
          </div>
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <label className={labelClass}>
              Emlak <span className="text-red-500">*</span>
            </label>
            <EmlakSearch
              control={emlakControl}
              name="emlakId"
              disabled={saving}
            />
            {currentVilla && (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                <Users size={14} />
                Kapasite: {capacity || "Belirtilmemiş"} kişi
              </p>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label htmlFor="rez-giris" className={labelClass}>
                Giriş Tarihi <span className="text-red-500">*</span>
              </label>
              <input
                id="rez-giris"
                type="date"
                required
                min={today}
                value={form.girisTarihi}
                onChange={(e) => {
                  const value = e.target.value;
                  setForm((current) => ({
                    ...current,
                    girisTarihi: value,
                    cikisTarihi:
                      current.cikisTarihi && current.cikisTarihi > value
                        ? current.cikisTarihi
                        : "",
                  }));
                  setError("");
                }}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="rez-cikis" className={labelClass}>
                Çıkış Tarihi <span className="text-red-500">*</span>
              </label>
              <input
                id="rez-cikis"
                type="date"
                required
                min={form.girisTarihi ? addDays(form.girisTarihi, 1) : today}
                value={form.cikisTarihi}
                onChange={(e) => update("cikisTarihi", e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label htmlFor="rez-kisi" className={labelClass}>
                Kişi Sayısı <span className="text-red-500">*</span>
              </label>
              <input
                id="rez-kisi"
                type="number"
                min="1"
                max={
                  Number.isFinite(capacity) && capacity > 0
                    ? capacity
                    : undefined
                }
                step="1"
                required
                value={form.kisiSayisi}
                onChange={(e) => update("kisiSayisi", e.target.value)}
                className={inputClass}
              />
            </div>
            <div>
              <label className={labelClass}>Konaklama Süresi</label>
              <div className="flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 text-sm font-semibold text-slate-700">
                <CalendarDays size={17} className="text-blue-600" />
                {nights > 0 ? `${nights} gece` : "—"}
              </div>
            </div>
          </div>
          {selectedEmlakId && (
            <div
              className={`flex items-start gap-3 rounded-xl p-4 ${
                loadingTakvim || !takvimLoaded
                  ? "bg-slate-50 text-slate-600"
                  : dateConflict
                    ? "bg-red-50 text-red-700"
                    : !invalidDates
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-blue-50 text-blue-700"
              }`}
            >
              {loadingTakvim ? (
                <Loader2 size={18} className="mt-0.5 animate-spin" />
              ) : dateConflict ? (
                <AlertCircle size={18} className="mt-0.5 shrink-0" />
              ) : !invalidDates && takvimLoaded ? (
                <CheckCircle2 size={18} className="mt-0.5 shrink-0" />
              ) : (
                <Info size={18} className="mt-0.5 shrink-0" />
              )}
              <div>
                <p className="text-sm font-bold">
                  {loadingTakvim
                    ? "Takvim kontrol ediliyor..."
                    : !takvimLoaded
                      ? "Takvim bilgileri alınamadı"
                      : invalidDates
                        ? "Konaklama tarihlerini seçiniz"
                        : dateConflict
                          ? "Seçilen tarihler bloke edilmiş"
                          : "Seçilen tarihler müsait görünüyor"}
                </p>
                <p className="mt-1 text-xs leading-5">
                  {dateConflict
                    ? "Bu aralıkta manuel veya rezervasyon kaynaklı bloke bulunuyor."
                    : "Kesin müsaitlik kontrolü rezervasyon kaydedilirken backend tarafından yapılır."}
                </p>
              </div>
            </div>
          )}
          {capacityExceeded && (
            <p className="text-xs font-medium text-red-600">
              Kişi sayısı emlak kapasitesini aşıyor.
            </p>
          )}

          {currentVilla && nights > 0 && !minimumKonaklamaUygun && (
            <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm text-amber-800">
              <AlertTriangle size={18} className="mt-0.5 shrink-0" />
              <p>
                Bu emlak için minimum konaklama süresi{" "}
                <strong>{minimumKonaklama} gece</strong>. Seçtiğiniz konaklama{" "}
                <strong>{nights} gece</strong>. Rezervasyonu oluştururken ek
                onay vermeniz istenecek.
              </p>
            </div>
          )}
        </div>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <UserRound size={21} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Müşteri Bilgileri
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Rezervasyon sahibinin iletişim bilgileri
            </p>
          </div>
        </div>
        <div className="grid grid-cols-1 gap-5 p-5 sm:grid-cols-2 sm:p-6">
          <div>
            <label htmlFor="rez-ad" className={labelClass}>
              Ad <span className="text-red-500">*</span>
            </label>
            <input
              id="rez-ad"
              required
              value={form.musteriAd}
              onChange={(e) => update("musteriAd", e.target.value)}
              placeholder="Müşteri adı"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="rez-soyad" className={labelClass}>
              Soyad <span className="text-red-500">*</span>
            </label>
            <input
              id="rez-soyad"
              required
              value={form.musteriSoyad}
              onChange={(e) => update("musteriSoyad", e.target.value)}
              placeholder="Müşteri soyadı"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="rez-tel" className={labelClass}>
              <Phone size={14} className="mr-1 inline text-slate-400" />
              Telefon <span className="text-red-500">*</span>
            </label>
            <input
              id="rez-tel"
              type="tel"
              required
              value={form.telefon}
              onChange={(e) => update("telefon", e.target.value)}
              placeholder="05xx xxx xx xx"
              className={inputClass}
            />
          </div>
          <div>
            <label htmlFor="rez-email" className={labelClass}>
              <Mail size={14} className="mr-1 inline text-slate-400" />
              E-posta
            </label>
            <input
              id="rez-email"
              type="email"
              value={form.email}
              onChange={(e) => update("email", e.target.value)}
              placeholder="ornek@mail.com"
              className={inputClass}
            />
          </div>
        </div>
      </section>
      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="flex items-center gap-3 border-b border-slate-100 p-5 sm:p-6">
          <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-600">
            <Wallet size={21} />
          </div>
          <div>
            <h2 className="text-base font-bold text-slate-900">
              Fiyat ve Rezervasyon Özeti
            </h2>
            <p className="mt-1 text-xs text-slate-500">
              Takvim ve rezervasyon indirimleri dahil tahmini tutar
            </p>
          </div>
        </div>
        <div className="space-y-4 p-5 sm:p-6">
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-slate-500">Seçilen emlak</span>
            <span className="font-semibold text-slate-800">
              {currentVilla ? getVillaName(currentVilla) : "—"}
            </span>
          </div>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-slate-500">Gece sayısı</span>
            <span className="font-semibold text-slate-800">
              {nights > 0 ? `${nights} gece` : "—"}
            </span>
          </div>
          <div className="flex justify-between gap-3 text-sm">
            <span className="text-slate-500">Kişi sayısı</span>
            <span className="font-semibold text-slate-800">
              {form.kisiSayisi || "—"}
            </span>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-4">
            <div>
              <p className="text-sm font-semibold text-slate-800">
                Fiyat düzenlemeleri
              </p>
              <p className="mt-1 text-xs text-slate-500">
                Genel indirim, pay bazlı indirimler ve temizlik ücreti
              </p>
            </div>
            <button
              type="button"
              disabled={!priceSummary.valid || saving || !currentVilla}
              onClick={() => setDiscountOpen(true)}
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 text-sm font-semibold text-blue-700 hover:bg-blue-100 disabled:opacity-50"
            >
              <Tags size={17} /> Fiyatı Düzenle
            </button>
          </div>
          <div className="space-y-3">
            <div className="flex items-center justify-between gap-3">
              <span className="text-sm text-slate-600">
                {priceSummary.calendarDiscountTotal > 0
                  ? "İndirimsiz Konaklama Bedeli"
                  : "Konaklama Bedeli"}
              </span>
              <span className="text-sm font-semibold text-slate-800">
                {priceSummary.valid
                  ? formatPrice(priceSummary.originalTotal)
                  : "—"}
              </span>
            </div>

            {priceSummary.valid && priceSummary.calendarDiscountTotal > 0 && (
              <>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-emerald-700">
                    Takvim indirimi ({priceSummary.discountedNights} gece)
                  </span>
                  <span className="font-semibold text-emerald-700">
                    −{formatPrice(priceSummary.calendarDiscountTotal)}
                  </span>
                </div>
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-slate-600">
                    Takvim İndirimli Konaklama
                  </span>
                  <span className="font-semibold text-slate-800">
                    {formatPrice(priceSummary.total)}
                  </span>
                </div>
              </>
            )}

            {priceSummary.valid && genelIndirim > 0 && (
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-emerald-700">Genel indirim</span>
                <span className="font-semibold text-emerald-700">
                  −{formatPrice(genelIndirim)}
                </span>
              </div>
            )}
            {priceSummary.valid && evSahibiIndirimi > 0 && (
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-emerald-700">Ev sahibi indirimi</span>
                <span className="font-semibold text-emerald-700">
                  −{formatPrice(evSahibiIndirimi)}
                </span>
              </div>
            )}
            {priceSummary.valid && acenteIndirimi > 0 && (
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-emerald-700">Acente indirimi</span>
                <span className="font-semibold text-emerald-700">
                  −{formatPrice(acenteIndirimi)}
                </span>
              </div>
            )}
            {priceSummary.valid && hasDiscountChanges && (
              <div className="flex justify-between gap-3 text-sm">
                <span className="text-slate-500">
                  İndirim sonrası konaklama
                </span>
                <span className="font-semibold text-slate-800">
                  {formatPrice(netKonaklama)}
                </span>
              </div>
            )}
            {priceSummary.valid &&
              !discount.temizlikUcretiAlinsin &&
              uygulanacakTemizlikUcreti > 0 && (
                <div className="flex justify-between gap-3 text-sm">
                  <span className="text-emerald-700">
                    Temizlik ücreti kaldırıldı
                  </span>
                  <span className="font-semibold text-emerald-700">0 TL</span>
                </div>
              )}

            {priceSummary.valid && netTemizlik > 0 && (
              <div className="flex items-center justify-between gap-3">
                <div>
                  <span className="text-sm text-slate-600">
                    Temizlik Ücreti
                  </span>
                  <p className="mt-0.5 text-xs text-slate-400">
                    {minimumTemizlik} geceden kısa konaklamalara uygulanır.
                  </p>
                </div>
                <span className="text-sm font-semibold text-slate-800">
                  {formatPrice(netTemizlik)}
                </span>
              </div>
            )}

            <div className="flex items-center justify-between gap-3 border-t border-slate-100 pt-4">
              <span className="text-sm font-bold text-slate-800">
                Toplam Rezervasyon Tutarı
              </span>
              <span className="text-2xl font-bold text-blue-600">
                {toplamRezervasyonTutari !== null
                  ? formatPrice(toplamRezervasyonTutari)
                  : "—"}
              </span>
            </div>

            {indirimHatasi && (
              <p role="alert" className="text-sm font-medium text-red-600">
                {indirimHatasi}
              </p>
            )}
            {nights > 0 && takvimLoaded && !priceSummary.valid && (
              <p className="mt-3 text-xs text-red-600">
                Seçilen tarihlerde fiyatı eksik, çakışan veya geçersiz indirim
                bulunan günler var. Fiyat ve takvim indirim kayıtlarını kontrol
                ediniz.
              </p>
            )}

            {/* HASAR DEPOZİTOSU */}
            {hasarDepozitosu > 0 && (
              <div className="mt-5 rounded-xl border border-amber-200 bg-amber-50 p-4">
                <div className="flex items-start gap-3">
                  <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-amber-100 text-amber-700">
                    <Wallet size={18} />
                  </div>
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-sm font-semibold text-amber-900">
                        Hasar Depozitosu
                      </span>
                      <span className="text-lg font-bold text-amber-900">
                        {formatPrice(hasarDepozitosu)}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-amber-800">
                      Bu tutar konaklama ücretine dahil değildir. Misafirden
                      giriş sırasında nakit olarak tahsil edilir. Çıkışta
                      yapılan hasar kontrolünün ardından, herhangi bir hasar
                      veya eksik bulunmaması durumunda iade edilir.
                    </p>
                    <div className="mt-3 flex flex-wrap gap-2">
                      <span className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-amber-800">
                        Girişte nakit tahsilat
                      </span>
                      <span className="rounded-md bg-white px-2.5 py-1 text-xs font-medium text-amber-800">
                        Konaklama toplamına dahil değil
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            )}
          </div>
          <div className="rounded-xl bg-slate-50 p-4">
            <p className="text-xs leading-5 text-slate-500">
              Rezervasyon <strong>Beklemede</strong> durumuyla oluşturulacaktır.
              Onaylandığında backend otomatik bloke kaydı oluşturacak ve takvim
              ilgili geceleri kapatacaktır. Toplam fiyatın kesin değeri backend
              tarafından hesaplanır.
            </p>
          </div>
        </div>
      </section>
      {error && (
        <div
          role="alert"
          className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={19} className="mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-end gap-3">
        <button
          type="button"
          onClick={() => router.push("/rezervasyonlar")}
          disabled={saving}
          className="inline-flex h-11 items-center gap-2 rounded-xl border border-slate-200 bg-white px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <ArrowLeft size={17} />
          Vazgeç
        </button>
        <button
          type="submit"
          disabled={!canSave}
          className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-6 text-sm font-semibold text-white transition hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50"
        >
          {saving ? (
            <Loader2 size={18} className="animate-spin" />
          ) : (
            <Save size={18} />
          )}
          {saving ? "Kaydediliyor..." : "Rezervasyon Oluştur"}
        </button>
      </div>

      {/* Finans düzenlemeleri: forma bağlıdır, API'ye yalnızca onaylı alanlar gönderilir. */}
      {discountOpen && (
        <div
          className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving)
              setDiscountOpen(false);
          }}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="indirim-modal-baslik"
            className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="rounded-xl bg-blue-50 p-3 text-blue-600">
                  <Tags size={22} />
                </div>
                <div>
                  <h2
                    id="indirim-modal-baslik"
                    className="text-lg font-bold text-slate-900"
                  >
                    Fiyat Düzenlemeleri
                  </h2>
                  <p className="mt-1 text-xs text-slate-500">
                    İndirimler rezervasyonla birlikte kaydedilir.
                  </p>
                </div>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                onClick={() => setDiscountOpen(false)}
                className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
              >
                <X size={19} />
              </button>
            </div>

            <div className="mt-5 space-y-5">
              <div className="grid grid-cols-2 gap-2 rounded-xl bg-slate-100 p-1">
                <button
                  type="button"
                  onClick={() => updateDiscount("indirimModu", "genel")}
                  className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${genelMod ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}
                >
                  Genel indirim
                </button>
                <button
                  type="button"
                  onClick={() => updateDiscount("indirimModu", "pay")}
                  className={`rounded-lg px-3 py-2.5 text-sm font-semibold ${!genelMod ? "bg-white text-blue-700 shadow-sm" : "text-slate-600"}`}
                >
                  Ev sahibi / acente
                </button>
              </div>
              <div className="rounded-xl bg-slate-50 p-4 text-sm">
                <div className="flex justify-between gap-2">
                  <span className="text-slate-500">
                    Konaklama (takvim indirimi sonrası)
                  </span>
                  <strong>{formatPrice(brutKonaklama)}</strong>
                </div>
                <div className="mt-2 flex justify-between gap-2">
                  <span className="text-slate-500">
                    İndirim öncesi komisyon{" "}
                    {validCommission ? `(%${komisyonOrani})` : "(bilinmiyor)"}
                  </span>
                  <strong>
                    {validCommission ? formatPrice(bazKomisyon) : "—"}
                  </strong>
                </div>
              </div>

              {genelMod && (
                <div className="space-y-3 rounded-xl border border-emerald-200 bg-emerald-50/40 p-4">
                  <div className="flex items-center gap-2 font-semibold text-slate-800">
                    <Tags size={17} className="text-emerald-600" /> Genel
                    rezervasyon indirimi
                  </div>
                  <p className="text-xs leading-5 text-slate-500">
                    Brüt tutardan düşülür. Komisyon indirimli konaklama
                    bedelinden yeniden hesaplanır; kalan tutar ev sahibinin
                    payıdır.
                  </p>
                  <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                    <div>
                      <label className={labelClass}>İndirim türü</label>
                      <select
                        className={inputClass}
                        value={discount.genelIndirimTipi}
                        onChange={(e) =>
                          updateDiscount(
                            "genelIndirimTipi",
                            Number(e.target.value),
                          )
                        }
                      >
                        <option value={0}>İndirim yok</option>
                        <option value={1}>Yüzde (%)</option>
                        <option value={2}>Sabit tutar (TL)</option>
                      </select>
                    </div>
                    <div>
                      <label className={labelClass}>Değer</label>
                      <input
                        className={inputClass}
                        type="number"
                        min="0"
                        step="0.01"
                        max={discount.genelIndirimTipi === 1 ? 100 : undefined}
                        disabled={discount.genelIndirimTipi === 0}
                        value={discount.genelIndirimDegeri}
                        onChange={(e) =>
                          updateDiscount("genelIndirimDegeri", e.target.value)
                        }
                      />
                    </div>
                  </div>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="text-slate-600">Genel indirim</span>
                    <strong className="text-emerald-700">
                      −{formatPrice(Math.max(0, genelIndirim || 0))}
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="text-slate-600">İndirimli konaklama</span>
                    <strong>
                      {formatPrice(Math.max(0, netKonaklama || 0))}
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="text-slate-600">
                      Acente komisyonu (
                      {validCommission ? `%${komisyonOrani}` : "—"})
                    </span>
                    <strong>
                      {validCommission
                        ? formatPrice(Math.max(0, netKomisyon || 0))
                        : "—"}
                    </strong>
                  </div>
                  <div className="flex justify-between gap-2 text-sm">
                    <span className="text-slate-600">Ev sahibinin payı</span>
                    <strong>
                      {validCommission
                        ? formatPrice(Math.max(0, netEvSahibiPayi || 0))
                        : "—"}
                    </strong>
                  </div>
                </div>
              )}

              {!genelMod && (
                <>
                  <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center gap-2 font-semibold text-slate-800">
                      <Percent size={17} className="text-blue-600" /> Ev sahibi
                      indirimi
                    </div>
                    <p className="text-xs text-slate-500">
                      Yüzde seçilirse brüt konaklama bedeli üzerinden
                      hesaplanır. Ev sahibinin payını aşamaz.
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>İndirim türü</label>
                        <select
                          value={discount.evSahibiIndirimTipi}
                          onChange={(e) =>
                            updateDiscount(
                              "evSahibiIndirimTipi",
                              Number(e.target.value),
                            )
                          }
                          className={inputClass}
                        >
                          <option value={0}>İndirim yok</option>
                          <option value={1}>Yüzde (%)</option>
                          <option value={2}>Sabit tutar (TL)</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Değer</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          max={
                            discount.evSahibiIndirimTipi === 1 ? 100 : undefined
                          }
                          disabled={discount.evSahibiIndirimTipi === 0}
                          value={discount.evSahibiIndirimDegeri}
                          onChange={(e) =>
                            updateDiscount(
                              "evSahibiIndirimDegeri",
                              e.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div className="text-right text-sm font-semibold text-emerald-700">
                      İndirim: −
                      {formatPrice(Math.max(0, evSahibiIndirimi || 0))}
                    </div>
                  </div>

                  <div className="space-y-3 rounded-xl border border-slate-200 p-4">
                    <div className="flex items-center gap-2 font-semibold text-slate-800">
                      <Percent size={17} className="text-blue-600" /> Acente
                      indirimi
                    </div>
                    <p className="text-xs text-slate-500">
                      Yüzde seçilirse komisyonun yüzdesi alınır. Komisyonun
                      tamamından fazlası indirilemez.
                    </p>
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      <div>
                        <label className={labelClass}>İndirim türü</label>
                        <select
                          value={discount.acenteIndirimTipi}
                          onChange={(e) =>
                            updateDiscount(
                              "acenteIndirimTipi",
                              Number(e.target.value),
                            )
                          }
                          className={inputClass}
                        >
                          <option value={0}>İndirim yok</option>
                          <option value={1}>Komisyon yüzdesi (%)</option>
                          <option value={2}>Sabit tutar (TL)</option>
                        </select>
                      </div>
                      <div>
                        <label className={labelClass}>Değer</label>
                        <input
                          type="number"
                          min="0"
                          step="0.01"
                          inputMode="decimal"
                          max={
                            discount.acenteIndirimTipi === 1 ? 100 : undefined
                          }
                          disabled={discount.acenteIndirimTipi === 0}
                          value={discount.acenteIndirimDegeri}
                          onChange={(e) =>
                            updateDiscount(
                              "acenteIndirimDegeri",
                              e.target.value,
                            )
                          }
                          className={inputClass}
                        />
                      </div>
                    </div>
                    <div className="flex justify-between gap-2 text-sm">
                      <span className="text-slate-500">
                        Net komisyon (önizleme)
                      </span>
                      <strong>{formatPrice(netKomisyon)}</strong>
                    </div>
                    <div className="text-right text-sm font-semibold text-emerald-700">
                      İndirim: −{formatPrice(Math.max(0, acenteIndirimi || 0))}
                    </div>
                  </div>
                </>
              )}

              <label className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-200 p-4">
                <div>
                  <p className="text-sm font-semibold text-slate-800">
                    Temizlik ücreti alınsın
                  </p>
                  <p className="mt-1 text-xs text-slate-500">
                    Kapalıysa koşullu temizlik ücreti 0 TL kaydedilir.
                  </p>
                </div>
                <input
                  type="checkbox"
                  checked={discount.temizlikUcretiAlinsin}
                  onChange={(e) =>
                    updateDiscount("temizlikUcretiAlinsin", e.target.checked)
                  }
                  className="h-5 w-5 accent-blue-600"
                />
              </label>

              <div className="rounded-xl bg-blue-50 p-4">
                <div className="flex justify-between gap-2 text-sm text-blue-900">
                  <span>Toplam indirim</span>
                  <strong>
                    −{formatPrice(Math.max(0, toplamIndirim || 0))}
                  </strong>
                </div>
                <div className="mt-2 flex justify-between gap-2 text-sm text-blue-900">
                  <span>Temizlik</span>
                  <strong>{formatPrice(netTemizlik)}</strong>
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t border-blue-100 pt-3 font-bold text-blue-900">
                  <span>Müşteri toplamı</span>
                  <span className="text-xl">
                    {formatPrice(toplamRezervasyonTutari ?? 0)}
                  </span>
                </div>
              </div>
              {indirimHatasi && (
                <p
                  role="alert"
                  className="rounded-lg bg-red-50 p-3 text-sm text-red-700"
                >
                  {indirimHatasi}
                </p>
              )}
              <p className="text-xs text-slate-500">
                Tutarlar önizlemedir. Kesin indirim, komisyon ve ön ödeme
                backend'de yeniden hesaplanır.
              </p>
            </div>
            <div className="mt-5 flex flex-wrap justify-end gap-2">
              <button
                type="button"
                onClick={() => setDiscount({ ...initialDiscount })}
                className="h-11 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50"
              >
                Sıfırla
              </button>
              <button
                type="button"
                disabled={Boolean(indirimHatasi)}
                onClick={() => setDiscountOpen(false)}
                className="h-11 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
              >
                Tamam
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Minimum konaklama istisnası: yalnızca açık onayla kaydet. */}
      {showMinimumConfirm && minimumAltinda && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/60 p-4"
          role="presentation"
          onMouseDown={(event) => {
            if (event.target === event.currentTarget && !saving) {
              setShowMinimumConfirm(false);
            }
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="minimum-uyari-baslik"
            aria-describedby="minimum-uyari-aciklama"
            className="w-full max-w-md rounded-2xl border border-amber-200 bg-white p-5 shadow-2xl sm:p-6"
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-amber-100 text-amber-700">
                <AlertTriangle size={24} />
              </div>
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowMinimumConfirm(false)}
                aria-label="Uyarıyı kapat"
                className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 hover:text-slate-700 disabled:opacity-50"
              >
                <X size={19} />
              </button>
            </div>
            <h2
              id="minimum-uyari-baslik"
              className="mt-4 text-lg font-bold text-slate-900"
            >
              Minimum konaklama süresi altında
            </h2>
            <p
              id="minimum-uyari-aciklama"
              className="mt-2 text-sm leading-6 text-slate-600"
            >
              <strong>{getVillaName(currentVilla)}</strong> için minimum
              konaklama süresi <strong>{minimumKonaklama} gece</strong>,
              seçtiğiniz süre ise
              <strong> {nights} gece</strong>. Bu kuralı istisna olarak aşmak ve
              rezervasyonu yine de oluşturmak istiyor musunuz?
            </p>
            <div className="mt-4 rounded-xl bg-slate-50 p-4 text-sm text-slate-700">
              <div className="flex justify-between gap-3">
                <span className="text-slate-500">Giriş</span>
                <strong>{form.girisTarihi}</strong>
              </div>
              <div className="mt-2 flex justify-between gap-3">
                <span className="text-slate-500">Çıkış</span>
                <strong>{form.cikisTarihi}</strong>
              </div>
              <div className="mt-2 flex justify-between gap-3">
                <span className="text-slate-500">Eksik gece</span>
                <strong>{minimumKonaklama - nights}</strong>
              </div>
            </div>
            <p className="mt-3 text-xs leading-5 text-slate-500">
              Onay yalnızca minimum konaklama kuralını aşar. Takvim çakışması,
              kapasite ve fiyat kontrolleri devam eder.
            </p>
            <div className="mt-5 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
              <button
                type="button"
                disabled={saving}
                onClick={() => setShowMinimumConfirm(false)}
                className="h-11 rounded-xl border border-slate-200 px-5 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Vazgeç
              </button>
              <button
                type="button"
                disabled={saving || !canSave}
                onClick={() => void submitReservation(true)}
                className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-amber-600 px-5 text-sm font-semibold text-white hover:bg-amber-700 disabled:opacity-50"
              >
                {saving ? (
                  <Loader2 size={17} className="animate-spin" />
                ) : (
                  <CheckCircle2 size={17} />
                )}
                {saving ? "Kaydediliyor..." : "Yine de oluştur"}
              </button>
            </div>
          </div>
        </div>
      )}
    </form>
  );
}
