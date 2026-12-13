"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  BadgePercent,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CalendarRange,
  RefreshCw,
  Loader2,
  AlertCircle,
  Trash2,
  ExternalLink,
  Search,
  Clock3,
  CheckCircle2,
  X,
  House,
  Filter,
  Tags,
} from "lucide-react";
import {
  getFirsatIndirimleri,
  getKisaKonaklamaFirsatlari,
  removeFirsatIndirim,
  firsatApiError,
} from "@/app/services/firsatlar.service";

const MONTHS = [
  "Ocak",
  "Şubat",
  "Mart",
  "Nisan",
  "Mayıs",
  "Haziran",
  "Temmuz",
  "Ağustos",
  "Eylül",
  "Ekim",
  "Kasım",
  "Aralık",
];
const inputClass =
  "h-10 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const money = new Intl.NumberFormat("tr-TR", {
  style: "currency",
  currency: "TRY",
  maximumFractionDigits: 2,
});
function dateTR(date) {
  if (!date) return "—";
  const value = String(date).slice(0, 10);
  const [y, m, d] = value.split("-");
  return y && m && d ? `${d}.${m}.${y}` : value;
}
function isoDate(date) {
  return `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, "0")}-${String(date.getDate()).padStart(2, "0")}`;
}
function todayParts() {
  // Tarayıcının yerel tarihine göre; server API geçmiş tarihleri ayrıca filtreler.
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth() + 1 };
}
function normalizePaged(data) {
  const raw = data?.data ?? data;
  const items = Array.isArray(raw) ? raw : (raw?.items ?? raw?.Items ?? []);
  return {
    items: Array.isArray(items) ? items : [],
    totalCount: Number(raw?.totalCount ?? raw?.TotalCount ?? items.length ?? 0),
    page: Number(raw?.page ?? raw?.Page ?? 1),
    pageSize: Number(raw?.pageSize ?? raw?.PageSize ?? 20),
  };
}
function getName(item) {
  return (
    item?.emlakAdi ??
    item?.["emlakAdı"] ??
    item?.EmlakAdı ??
    item?.EmlakAdi ??
    `Villa #${item?.emlakId ?? item?.id}`
  );
}
function dateOnly(value) {
  return String(value ?? "").slice(0, 10);
}

export default function FirsatlarPage() {
  const [tab, setTab] = useState("gaps");
  const [period, setPeriod] = useState({ mode: "all", ...todayParts() });
  const [page, setPage] = useState(1);
  const [pageSize] = useState(20);
  const [emlakIdInput, setEmlakIdInput] = useState("");
  const [emlakId, setEmlakId] = useState("");
  const [villaAdiInput, setVillaAdiInput] = useState("");
  const [villaAdi, setVillaAdi] = useState("");
  const [nights, setNights] = useState([2, 3, 4]);
  const [result, setResult] = useState({
    items: [],
    totalCount: 0,
    page: 1,
    pageSize: 20,
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [toDelete, setToDelete] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState("");

  const filters = useMemo(() => {
    const obj = { page, pageSize };
    if (period.mode === "month") {
      obj.yil = period.year;
      obj.ay = period.month;
    }
    if (tab === "discounts") {
      if (emlakId) obj.emlakId = Number(emlakId);
    } else {
      if (villaAdi) obj.villaAdi = villaAdi;
      obj.geceSayilari = nights;
    }
    return obj;
  }, [page, pageSize, period, tab, emlakId, villaAdi, nights]);

  const load = useCallback(() => setRefreshKey((v) => v + 1), []);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    const get =
      tab === "discounts" ? getFirsatIndirimleri : getKisaKonaklamaFirsatlari;
    get(filters)
      .then((data) => {
        if (active) setResult(normalizePaged(data));
      })
      .catch((err) => {
        if (!active) return;
        setResult({ items: [], totalCount: 0, page, pageSize });
        setError(firsatApiError(err));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, refreshKey, tab, page, pageSize]);

  const totalPages = Math.max(1, Math.ceil(result.totalCount / pageSize));
  const gapCount = useMemo(
    () =>
      result.items.reduce(
        (count, villa) =>
          count + (villa.bosluklar ?? villa.Bosluklar ?? []).length,
        0,
      ),
    [result.items],
  );
  const headerCount =
    tab === "discounts"
      ? `${result.totalCount} indirim kaydı`
      : `${result.totalCount} villa, bu sayfada ${gapCount} boşluk`;
  const changeTab = (next) => {
    setTab(next);
    setPage(1);
    setError("");
    setNotice("");
  };
  const changePeriodMode = (mode) => {
    setPeriod((p) => ({ ...p, mode }));
    setPage(1);
  };
  const moveMonth = (difference) => {
    const d = new Date(period.year, period.month - 1 + difference, 1);
    setPeriod({
      mode: "month",
      year: d.getFullYear(),
      month: d.getMonth() + 1,
    });
    setPage(1);
  };
  const updateNight = (value) => {
    setNights((current) => {
      const updated = current.includes(value)
        ? current.filter((n) => n !== value)
        : [...current, value].sort();
      return updated.length ? updated : current;
    });
    setPage(1);
  };
  async function handleDelete() {
    if (!toDelete || deleting) return;
    setDeleting(true);
    setDeleteError("");
    try {
      await removeFirsatIndirim(toDelete.id);
      setToDelete(null);
      setNotice(
        "İndirim kaldırıldı. Takvimdeki gecelik fiyatlar normal fiyatına döndü.",
      );
      setPage((p) => (result.items.length === 1 && p > 1 ? p - 1 : p));
      load();
    } catch (err) {
      setDeleteError(firsatApiError(err));
    } finally {
      setDeleting(false);
    }
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <div className="mb-2 flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-blue-600">
            <BadgePercent size={15} /> Villa Yönetimi
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
            Fırsat Yönetimi
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Kısa konaklama boşlukları ve yaklaşan takvim indirimleri.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading || deleting}
          className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
        >
          <RefreshCw size={16} className={loading ? "animate-spin" : ""} />{" "}
          Yenile
        </button>
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <button
          type="button"
          onClick={() => changeTab("gaps")}
          className={`flex items-center justify-between rounded-2xl border p-5 text-left transition ${tab === "gaps" ? "border-blue-300 bg-blue-50 shadow-sm" : "border-slate-200 bg-white hover:border-blue-200"}`}
        >
          <span className="flex items-center gap-3">
            <span className="rounded-xl bg-white p-2.5 text-blue-600">
              <CalendarRange size={22} />
            </span>
            <span>
              <span className="block text-sm font-bold text-slate-900">
                Kısa Konaklama
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                2–4 gecelik boşluklar
              </span>
            </span>
          </span>
          <ChevronRight size={18} className="text-slate-400" />
        </button>
        <button
          type="button"
          onClick={() => changeTab("discounts")}
          className={`flex items-center justify-between rounded-2xl border p-5 text-left transition ${tab === "discounts" ? "border-blue-300 bg-blue-50 shadow-sm" : "border-slate-200 bg-white hover:border-blue-200"}`}
        >
          <span className="flex items-center gap-3">
            <span className="rounded-xl bg-white p-2.5 text-emerald-600">
              <Tags size={22} />
            </span>
            <span>
              <span className="block text-sm font-bold text-slate-900">
                Aktif İndirimler
              </span>
              <span className="mt-0.5 block text-xs text-slate-500">
                Bugün ve gelecekteki kampanyalar
              </span>
            </span>
          </span>
          <ChevronRight size={18} className="text-slate-400" />
        </button>
      </div>

      <section className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
        <div className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-800">
          <Filter size={17} className="text-blue-600" /> Filtreler
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => changePeriodMode("all")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${period.mode === "all" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            Gelecek 366 gün
          </button>
          <button
            type="button"
            onClick={() => changePeriodMode("month")}
            className={`rounded-xl px-4 py-2 text-sm font-semibold ${period.mode === "month" ? "bg-blue-600 text-white" : "bg-slate-100 text-slate-600 hover:bg-slate-200"}`}
          >
            Ay seç
          </button>
        </div>
        {period.mode === "month" && (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <div className="flex items-center rounded-xl border border-slate-200">
              <button
                type="button"
                onClick={() => moveMonth(-1)}
                aria-label="Önceki ay"
                className="p-2.5 hover:bg-slate-50"
              >
                <ChevronLeft size={18} />
              </button>
              <span className="min-w-36 text-center text-sm font-bold text-slate-800">
                {MONTHS[period.month - 1]} {period.year}
              </span>
              <button
                type="button"
                onClick={() => moveMonth(1)}
                aria-label="Sonraki ay"
                className="p-2.5 hover:bg-slate-50"
              >
                <ChevronRight size={18} />
              </button>
            </div>
            <button
              type="button"
              className="rounded-xl border border-slate-200 px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50"
              onClick={() => {
                setPeriod({ mode: "month", ...todayParts() });
                setPage(1);
              }}
            >
              Bu ay
            </button>
          </div>
        )}
        <div className="mt-4 flex flex-wrap items-end gap-4">
          {tab === "discounts" ? (
            <form
              className="min-w-48 flex-1 sm:max-w-xs"
              onSubmit={(e) => {
                e.preventDefault();
                setEmlakId(emlakIdInput.trim());
                setPage(1);
              }}
            >
              <label
                htmlFor="discount-villa"
                className="mb-1.5 block text-xs font-semibold text-slate-600"
              >
                Villa ID (isteğe bağlı)
              </label>
              <div className="flex gap-2">
                <input
                  id="discount-villa"
                  type="number"
                  min="1"
                  step="1"
                  className={inputClass}
                  value={emlakIdInput}
                  placeholder="Örn. 12"
                  onChange={(e) => setEmlakIdInput(e.target.value)}
                />
                <button
                  type="submit"
                  aria-label="Villa filtresini uygula"
                  className="rounded-xl bg-blue-600 px-3 text-white hover:bg-blue-700"
                >
                  <Search size={17} />
                </button>
              </div>
            </form>
          ) : (
            <>
              <form
                className="min-w-48 flex-1 sm:max-w-sm"
                onSubmit={(e) => {
                  e.preventDefault();
                  setVillaAdi(villaAdiInput.trim());
                  setPage(1);
                }}
              >
                <label
                  htmlFor="gap-villa-adi"
                  className="mb-1.5 block text-xs font-semibold text-slate-600"
                >
                  Villa adına göre ara
                </label>
                <div className="flex gap-2">
                  <input
                    id="gap-villa-adi"
                    type="search"
                    className={inputClass}
                    value={villaAdiInput}
                    placeholder="Örn. Villa Romantik"
                    onChange={(e) => setVillaAdiInput(e.target.value)}
                  />
                  <button
                    type="submit"
                    aria-label="Villa adına göre ara"
                    className="rounded-xl bg-blue-600 px-3 text-white hover:bg-blue-700"
                  >
                    <Search size={17} />
                  </button>
                  {villaAdi && (
                    <button
                      type="button"
                      title="Aramayı temizle"
                      aria-label="Aramayı temizle"
                      onClick={() => {
                        setVillaAdiInput("");
                        setVillaAdi("");
                        setPage(1);
                      }}
                      className="rounded-xl border border-slate-200 px-3 text-slate-600 hover:bg-slate-50"
                    >
                      <X size={17} />
                    </button>
                  )}
                </div>
              </form>
              <div>
                <p className="mb-1.5 text-xs font-semibold text-slate-600">
                  Gece sayısı
                </p>
                <div className="flex gap-2">
                  {[2, 3, 4].map((n) => (
                    <label
                      key={n}
                      className={`cursor-pointer rounded-xl border px-3 py-2 text-sm font-semibold ${nights.includes(n) ? "border-blue-300 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-500"}`}
                    >
                      <input
                        type="checkbox"
                        checked={nights.includes(n)}
                        onChange={() => updateNight(n)}
                        className="sr-only"
                      />
                      {n} gece
                    </label>
                  ))}
                </div>
              </div>
            </>
          )}
        </div>
      </section>

      {notice && (
        <div
          role="status"
          className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <span className="flex items-center gap-2">
            <CheckCircle2 size={18} />
            {notice}
          </span>
          <button
            type="button"
            onClick={() => setNotice("")}
            aria-label="Mesajı kapat"
          >
            <X size={16} />
          </button>
        </div>
      )}
      {error && (
        <div
          role="alert"
          className="flex items-start justify-between gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-700"
        >
          <span className="flex items-start gap-2">
            <AlertCircle size={18} className="mt-0.5 shrink-0" />
            {error}
          </span>
          <button
            type="button"
            onClick={load}
            className="shrink-0 font-bold underline"
          >
            Tekrar dene
          </button>
        </div>
      )}

      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              {tab === "gaps"
                ? "Kısa Konaklama Fırsatları"
                : "Aktif Takvim İndirimleri"}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              {loading ? "Yükleniyor..." : headerCount}
            </p>
          </div>
          {tab === "discounts" && (
            <Link
              href="/emlaklar"
              className="inline-flex items-center gap-1.5 text-sm font-semibold text-blue-600 hover:underline"
            >
              Villa takviminden indirim ekle <ExternalLink size={15} />
            </Link>
          )}
        </div>
        {loading ? (
          <div className="flex min-h-64 flex-col items-center justify-center gap-3 rounded-2xl border border-slate-200 bg-white text-slate-500">
            <Loader2 size={28} className="animate-spin text-blue-600" />
            <span className="text-sm">Fırsatlar yükleniyor...</span>
          </div>
        ) : error ? null : result.items.length === 0 ? (
          <div className="flex min-h-64 flex-col items-center justify-center rounded-2xl border border-dashed border-slate-300 bg-white p-6 text-center">
            <CalendarDays size={30} className="text-slate-400" />
            <h3 className="mt-3 font-semibold text-slate-800">
              Bu filtrelerde sonuç bulunamadı
            </h3>
            <p className="mt-1 max-w-md text-sm text-slate-500">
              {tab === "gaps"
                ? "İki dolu dönem arasında tam 2–4 gecelik ve fiyatı tanımlı boşluk bulunamadı."
                : "Bu tarih aralığında devam eden veya başlayacak takvim indirimi bulunamadı."}
            </p>
          </div>
        ) : tab === "discounts" ? (
          <div className="grid gap-3 lg:grid-cols-2">
            {result.items.map((item) => {
              const activeNow = Boolean(item.suAnAktif ?? item.SuAnAktif);
              const discount = item.indirimYuzdesi ?? item.IndirimYuzdesi;
              const villaId = item.emlakId ?? item.EmlakId;
              return (
                <article
                  key={item.id ?? item.Id}
                  className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-bold text-slate-900">
                        {getName(item)}
                      </p>
                      <p className="mt-1 text-xs text-slate-500">
                        Villa #{villaId} · Bölge #
                        {item.bolgeId ?? item.BolgeId ?? "—"}
                      </p>
                    </div>
                    <div className="shrink-0 rounded-xl bg-emerald-50 px-3 py-2 text-lg font-extrabold text-emerald-700">
                      %{discount}
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`rounded-full px-2.5 py-1 font-semibold ${activeNow ? "bg-emerald-100 text-emerald-700" : "bg-blue-100 text-blue-700"}`}
                    >
                      {activeNow ? "Şu an aktif" : "Yaklaşan"}
                    </span>
                    <span className="text-slate-500">
                      {item.kalanGun ?? item.KalanGun ?? "—"} gece kaldı
                    </span>
                  </div>
                  <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 text-sm">
                    <div>
                      <p className="text-xs text-slate-500">Başlangıç</p>
                      <p className="mt-1 font-semibold">
                        {dateTR(item.baslangicTarihi ?? item.BaslangicTarihi)}
                      </p>
                    </div>
                    <div>
                      <p className="text-xs text-slate-500">Bitiş (hariç)</p>
                      <p className="mt-1 font-semibold">
                        {dateTR(item.bitisTarihi ?? item.BitisTarihi)}
                      </p>
                    </div>
                  </div>
                  <div className="mt-4 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                    <Link
                      href={`/emlaklar/${villaId}/takvim`}
                      className="inline-flex h-10 flex-1 items-center justify-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-3 text-sm font-semibold text-blue-700 hover:bg-blue-100"
                    >
                      <CalendarDays size={16} /> Takvimde Gör
                    </Link>
                    <button
                      type="button"
                      onClick={() => {
                        setDeleteError("");
                        setToDelete({
                          id: item.id ?? item.Id,
                          name: getName(item),
                          discount,
                        });
                      }}
                      className="inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-red-200 px-3 text-sm font-semibold text-red-600 hover:bg-red-50"
                    >
                      <Trash2 size={16} /> İndirimi Kaldır
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        ) : (
          <div className="grid gap-3 lg:grid-cols-2">
            {result.items.map((villa) => {
              const villaId = villa.id ?? villa.Id;
              const gaps = villa.bosluklar ?? villa.Bosluklar ?? [];
              return (
                <article
                  key={villaId}
                  className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm"
                >
                  <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-4 sm:p-5">
                    <div className="flex min-w-0 items-center gap-3">
                      <div className="flex h-12 w-16 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-slate-100 text-slate-400 sm:h-16 sm:w-22">
                        {(villa.kapakFotografUrl ?? villa.KapakFotografUrl) ? (
                          <img
                            src={
                              villa.kapakFotografUrl ?? villa.KapakFotografUrl
                            }
                            alt={`${getName(villa)} kapak fotoğrafı`}
                            loading="lazy"
                            referrerPolicy="no-referrer"
                            className="h-full w-full object-cover"
                            onError={(event) => {
                              event.currentTarget.style.display = "none";
                            }}
                          />
                        ) : (
                          <House size={23} aria-hidden="true" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="truncate font-bold text-slate-900">
                          {getName(villa)}
                        </p>
                        <p className="text-xs text-slate-500">
                          Villa #{villaId} · {gaps.length} boşluk
                        </p>
                      </div>
                    </div>
                    <Link
                      href={`/emlaklar/${villaId}/takvim`}
                      className="shrink-0 text-xs font-semibold text-blue-600 hover:underline"
                    >
                      Takvim <ExternalLink size={12} className="inline" />
                    </Link>
                  </div>
                  <div className="space-y-2 p-4 sm:p-5">
                    {gaps.map((gap, index) => {
                      const start = gap.giris ?? gap.Giris;
                      const end = gap.cikis ?? gap.Cikis;
                      const count = gap.geceSayisi ?? gap.GeceSayisi;
                      const belowMinimum = Boolean(
                        gap.minimumSureAltinda ?? gap.MinimumSureAltinda,
                      );
                      return (
                        <div
                          key={`${start}-${end}-${index}`}
                          className="rounded-xl border border-slate-100 bg-slate-50 p-3"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="flex items-center gap-1.5 text-sm font-semibold text-slate-800">
                              <Clock3 size={15} className="text-blue-600" />
                              {dateTR(start)} – {dateTR(end)}
                            </span>
                            <span className="rounded-lg bg-white px-2.5 py-1 text-xs font-bold text-blue-700">
                              {count} gece
                            </span>
                          </div>
                          <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
                            <p className="text-xs text-slate-500">
                              {belowMinimum
                                ? `Normal minimum ${gap.normalMinimumGece ?? gap.NormalMinimumGece} gece; istisna onayı gerekebilir.`
                                : "Minimum konaklama kuralına uygun."}
                            </p>
                            <Link
                              href={`/emlaklar/${villaId}/takvim`}
                              className="text-xs font-bold text-blue-600 hover:underline"
                            >
                              İndirim tanımla
                            </Link>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>

      {!loading && !error && result.totalCount > 0 && (
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white p-4">
          <p className="text-xs text-slate-500">
            Sayfa {page} / {totalPages} · Toplam {result.totalCount}{" "}
            {tab === "gaps" ? "villa" : "indirim"}
          </p>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((n) => n - 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40"
            >
              <ChevronLeft size={16} /> Önceki
            </button>
            <button
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((n) => n + 1)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-sm font-semibold disabled:opacity-40"
            >
              Sonraki <ChevronRight size={16} />
            </button>
          </div>
        </div>
      )}

      {toDelete && (
        <div
          className="fixed inset-0 z-[200] flex items-center justify-center bg-slate-950/60 p-4"
          onMouseDown={(e) => {
            if (e.currentTarget === e.target && !deleting) setToDelete(null);
          }}
        >
          <div
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="delete-discount-title"
            className="w-full max-w-md rounded-2xl bg-white p-6 shadow-2xl"
          >
            <div className="flex items-start justify-between">
              <span className="rounded-xl bg-red-50 p-3 text-red-600">
                <Trash2 size={22} />
              </span>
              <button
                type="button"
                onClick={() => setToDelete(null)}
                disabled={deleting}
                aria-label="Kapat"
                className="text-slate-500"
              >
                <X size={19} />
              </button>
            </div>
            <h2
              id="delete-discount-title"
              className="mt-4 text-lg font-bold text-slate-900"
            >
              İndirimi kaldır
            </h2>
            <p className="mt-2 text-sm leading-6 text-slate-600">
              <strong>{toDelete.name}</strong> için tanımlı{" "}
              <strong>%{toDelete.discount}</strong> indirimi silmek istiyor
              musun? Normal gecelik fiyat kayıtları değişmeyecek.
            </p>
            {deleteError && (
              <p
                role="alert"
                className="mt-3 rounded-xl bg-red-50 p-3 text-sm text-red-700"
              >
                {deleteError}
              </p>
            )}
            <div className="mt-6 flex justify-end gap-3">
              <button
                type="button"
                onClick={() => setToDelete(null)}
                disabled={deleting}
                className="h-10 rounded-xl border border-slate-200 px-4 text-sm font-semibold text-slate-600"
              >
                Vazgeç
              </button>
              <button
                type="button"
                onClick={handleDelete}
                disabled={deleting}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
              >
                {deleting && <Loader2 size={16} className="animate-spin" />}{" "}
                İndirimi Sil
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
