"use client";

import { useCallback, useEffect, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  CircleDollarSign,
  Loader2,
  Pencil,
  Plus,
  Receipt,
  RefreshCcw,
  Trash2,
  TrendingDown,
  TrendingUp,
  X,
} from "lucide-react";
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  CartesianGrid,
  XAxis,
  YAxis,
  Tooltip,
  Legend,
  ReferenceLine,
} from "recharts";
import {
  getKarZararAylik,
  getKarZararYillik,
  getGiderler,
  createGider,
  updateGider,
  deleteGider,
  getSabitGiderler,
  createSabitGider,
  updateSabitGider,
  updateSabitGiderTutar,
  stopSabitGider,
} from "@/app/services/muhasebe.service";

const tl = (value) =>
  new Intl.NumberFormat("tr-TR", { style: "currency", currency: "TRY" }).format(
    Number(value ?? 0),
  );
const compact = (v) =>
  new Intl.NumberFormat("tr-TR", {
    notation: "compact",
    maximumFractionDigits: 1,
  }).format(Number(v ?? 0));
const fmtDate = (s) =>
  s ? String(s).slice(0, 10).split("-").reverse().join(".") : "—";
const getTRToday = () => {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Europe/Istanbul",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(new Date());
  const lookup = Object.fromEntries(parts.map((p) => [p.type, p.value]));
  return `${lookup.year}-${lookup.month}-${lookup.day}`;
};
const currentMonth = () => getTRToday().slice(0, 7);
const defaultExpense = () => ({
  ad: "",
  tutar: "",
  tarih: getTRToday(),
  kategori: "Reklam",
  aciklama: "",
  emlakId: "",
});
const defaultFixed = () => ({
  ad: "",
  tutar: "",
  baslangicAyi: `${currentMonth()}-01`,
  kategori: "Kira",
  aciklama: "",
});
const expenseCategories = [
  "Reklam",
  "Personel",
  "Kira",
  "Ofis",
  "Ulaşım",
  "Bakım",
  "Yazılım",
  "Vergi",
  "Diğer",
];
const input =
  "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
const mutedButton =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50";
const blueButton =
  "inline-flex h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";

function ErrorBox({ message }) {
  return message ? (
    <div
      role="alert"
      className="flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
    >
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      {message}
    </div>
  ) : null;
}
function apiError(e) {
  const data = e?.response?.data;
  const validation =
    data?.errors && Object.values(data.errors).flat().join(" ");
  return (
    validation ||
    data?.error ||
    data?.message ||
    data?.title ||
    `İşlem başarısız (HTTP ${e?.response?.status ?? "bağlantı"}).`
  );
}
function Field({ label, children }) {
  return (
    <label className="block space-y-1.5">
      <span className="block text-xs font-semibold text-slate-600">
        {label}
      </span>
      {children}
    </label>
  );
}
function Metric({ title, value, icon: Icon, danger }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <p className="text-xs font-medium text-slate-500">{title}</p>
          <p
            className={`mt-3 break-words text-xl font-bold tracking-tight ${danger ? "text-rose-600" : "text-slate-900"}`}
          >
            {value}
          </p>
        </div>
        <div
          className={`rounded-xl p-3 ${danger ? "bg-rose-50 text-rose-600" : "bg-blue-50 text-blue-600"}`}
        >
          <Icon size={20} />
        </div>
      </div>
    </div>
  );
}

// OnayTarihiUtc bazlı yeni kâr/zarar raporu. Eski giriş tarihli muhasebe raporundan bağımsızdır.
export function KarZararPanel() {
  const [mode, setMode] = useState("month");
  const [year, setYear] = useState(Number(currentMonth().slice(0, 4)));
  const [month, setMonth] = useState(Number(currentMonth().slice(5, 7)));
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refresh, setRefresh] = useState(0);

  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    setResult(null);
    const request =
      mode === "month"
        ? getKarZararAylik({ yil: year, ay: month })
        : getKarZararYillik(year);
    request
      .then((data) => {
        if (active) setResult(data?.data ?? data);
      })
      .catch((e) => {
        if (active) setError(apiError(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [mode, year, month, refresh]);

  const monthly = mode === "year" ? (result?.aylar ?? result?.Aylar ?? []) : [];
  const series = monthly.map((r) => ({
    name: [
      "Oca",
      "Şub",
      "Mar",
      "Nis",
      "May",
      "Haz",
      "Tem",
      "Ağu",
      "Eyl",
      "Eki",
      "Kas",
      "Ara",
    ][Number(r.ay ?? r.Ay) - 1],
    komisyon: Number(r.toplamKomisyon ?? r.ToplamKomisyon ?? 0),
    gider: Number(r.toplamGider ?? r.ToplamGider ?? 0),
    net: Number(r.netKarZarar ?? r.NetKarZarar ?? 0),
  }));
  const val = (key) =>
    Number(result?.[key] ?? result?.[key[0].toUpperCase() + key.slice(1)] ?? 0);
  const profit = val("netKarZarar");
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Kâr / Zarar Analizi
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Komisyon onaylandığı ay, giderler ait oldukları ay hesaplanır.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <div className="flex rounded-xl border border-slate-200 bg-white p-1">
            {[
              { id: "month", label: "Aylık" },
              { id: "year", label: "Yıllık" },
            ].map((o) => (
              <button
                key={o.id}
                type="button"
                onClick={() => setMode(o.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold ${mode === o.id ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-50"}`}
              >
                {o.label}
              </button>
            ))}
          </div>
          <select
            aria-label="Kâr zarar yılı"
            className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm"
            value={year}
            onChange={(e) => setYear(Number(e.target.value))}
          >
            {Array.from(
              { length: 9 },
              (_, i) => Number(currentMonth().slice(0, 4)) + 2 - i,
            ).map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>
          {mode === "month" && (
            <select
              aria-label="Kâr zarar ayı"
              className="h-9 rounded-lg border border-slate-200 bg-white px-2 text-sm"
              value={month}
              onChange={(e) => setMonth(Number(e.target.value))}
            >
              {[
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
              ].map((m, i) => (
                <option value={i + 1} key={m}>
                  {m}
                </option>
              ))}
            </select>
          )}
          <button
            type="button"
            title="Yenile"
            aria-label="Kâr zarar verilerini yenile"
            className={mutedButton}
            onClick={() => setRefresh((n) => n + 1)}
          >
            <RefreshCcw size={15} />
          </button>
        </div>
      </div>
      <ErrorBox message={error} />
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <Metric
          title="Komisyon Geliri"
          value={loading ? "…" : result ? tl(val("toplamKomisyon")) : "—"}
          icon={CircleDollarSign}
        />
        <Metric
          title="Tek Seferlik Giderler"
          value={loading ? "…" : result ? tl(val("tekSeferlikGider")) : "—"}
          icon={Receipt}
        />
        <Metric
          title="Sabit Giderler"
          value={loading ? "…" : result ? tl(val("sabitGider")) : "—"}
          icon={CalendarDays}
        />
        <Metric
          title="Net Kâr / Zarar"
          value={loading ? "…" : result ? tl(profit) : "—"}
          icon={profit < 0 ? TrendingDown : TrendingUp}
          danger={profit < 0}
        />
      </div>
      {mode === "year" && !loading && !error && (
        <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="mb-4 flex items-center gap-2">
            <BarChart3 size={18} className="text-blue-600" />
            <h3 className="text-sm font-bold text-slate-900">
              Aylara Göre Kâr / Zarar · {year}
            </h3>
          </div>
          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={series}
                margin={{ top: 8, right: 4, bottom: 4, left: 4 }}
              >
                <CartesianGrid vertical={false} strokeDasharray="3 3" />
                <XAxis dataKey="name" tick={{ fontSize: 11 }} />
                <YAxis
                  tickFormatter={compact}
                  width={65}
                  tick={{ fontSize: 11 }}
                />
                <ReferenceLine y={0} stroke="#64748b" />
                <Tooltip formatter={(v, name) => [tl(v), name]} />
                <Legend wrapperStyle={{ fontSize: 12 }} />
                <Bar
                  name="Komisyon"
                  dataKey="komisyon"
                  fill="#10b981"
                  maxBarSize={16}
                />
                <Bar
                  name="Gider"
                  dataKey="gider"
                  fill="#f59e0b"
                  maxBarSize={16}
                />
                <Bar name="Net" dataKey="net" fill="#2563eb" maxBarSize={16} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        </div>
      )}
      <p className="text-xs leading-5 text-slate-400">
        Onaylanıp sonradan iptal edilen rezervasyon mevcut backend kuralına göre
        eski ayın gelirinden çıkarılır. Net kâr/zarar vergi ve tahsilat
        mutabakatı içermez. Yıllık toplam gelecek ayların sabit giderlerini
        içermez.
      </p>
    </section>
  );
}

function ExpenseModal({ edit, onClose, onSaved }) {
  const [values, setValues] = useState(
    edit
      ? { ...edit, tutar: String(edit.tutar), emlakId: edit.emlakId ?? "" }
      : defaultExpense,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  async function submit(e) {
    e.preventDefault();
    setError("");
    if (
      !values.ad.trim() ||
      !values.kategori.trim() ||
      !values.tarih ||
      !(Number(values.tutar) > 0)
    ) {
      setError("Zorunlu alanları doldurun.");
      return;
    }
    const emlakId = values.emlakId === "" ? null : Number(values.emlakId);
    if (emlakId !== null && (!Number.isInteger(emlakId) || emlakId <= 0)) {
      setError("Emlak ID pozitif tam sayı olmalı.");
      return;
    }
    const payload = {
      ad: values.ad.trim(),
      tutar: Number(values.tutar),
      tarih: values.tarih,
      kategori: values.kategori.trim(),
      aciklama: values.aciklama?.trim() || null,
      emlakId,
    };
    setSaving(true);
    try {
      if (edit) await updateGider(edit.id, payload);
      else await createGider(payload);
      onSaved();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={edit ? "Gider düzenle" : "Gider ekle"}
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">
            {edit ? "Gideri Düzenle" : "Yeni Gider Ekle"}
          </h3>
          <button
            type="button"
            aria-label="Kapat"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Gider adı *">
            <input
              className={input}
              maxLength={200}
              required
              value={values.ad}
              onChange={(e) => set("ad", e.target.value)}
              placeholder="Örn. Instagram reklamı"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Tutar (TL) *">
              <input
                className={input}
                type="number"
                min="0.01"
                step="0.01"
                required
                value={values.tutar}
                onChange={(e) => set("tutar", e.target.value)}
              />
            </Field>
            <Field label="Gider tarihi *">
              <input
                className={input}
                type="date"
                required
                value={String(values.tarih).slice(0, 10)}
                onChange={(e) => set("tarih", e.target.value)}
              />
            </Field>
          </div>
          <div className="grid gap-4 sm:grid-cols-2">
            <Field label="Kategori *">
              <select
                className={input}
                value={values.kategori}
                onChange={(e) => set("kategori", e.target.value)}
              >
                {expenseCategories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
            <Field label="Emlak ID (opsiyonel)">
              <input
                className={input}
                min="1"
                step="1"
                type="number"
                value={values.emlakId}
                onChange={(e) => set("emlakId", e.target.value)}
                placeholder="Genel gider için boş"
              />
            </Field>
          </div>
          <Field label="Açıklama">
            <textarea
              rows={3}
              maxLength={1000}
              className={`${input} h-auto py-3`}
              value={values.aciklama ?? ""}
              onChange={(e) => set("aciklama", e.target.value)}
            />
          </Field>
          <ErrorBox message={error} />
          <div className="flex justify-end gap-2">
            <button type="button" className={mutedButton} onClick={onClose}>
              Vazgeç
            </button>
            <button disabled={saving} className={blueButton}>
              {saving && <Loader2 size={15} className="animate-spin" />}
              {edit ? "Kaydet" : "Gider Ekle"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

export function GiderlerPanel({ onDataChanged }) {
  const [filters, setFilters] = useState({
    yil: Number(currentMonth().slice(0, 4)),
    ay: Number(currentMonth().slice(5, 7)),
  });
  const [page, setPage] = useState(1);
  const [items, setItems] = useState([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(undefined);
  const [refresh, setRefresh] = useState(0);
  const size = 20;
  const reload = () => {
    setRefresh((v) => v + 1);
    onDataChanged?.();
  };
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getGiderler({ ...filters, page, pageSize: size })
      .then((d) => {
        if (active) {
          setItems(d.items ?? d.Items ?? []);
          setTotal(d.totalCount ?? d.TotalCount ?? 0);
        }
      })
      .catch((e) => {
        if (active) setError(apiError(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [filters, page, refresh]);
  const totalPages = Math.max(1, Math.ceil(total / size));
  async function remove(item) {
    if (
      !window.confirm(
        `“${item.ad}” giderini silmek istediğine emin misin? Geçmiş kâr-zarar raporu değişecektir.`,
      )
    )
      return;
    try {
      await deleteGider(item.id);
      setPage(1);
      reload();
    } catch (e) {
      setError(apiError(e));
    }
  }
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Tek Seferlik Giderler
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Reklam, bakım, ulaşım ve diğer harcamaları yönetin.
          </p>
        </div>
        <button
          type="button"
          className={blueButton}
          onClick={() => setModal(null)}
        >
          <Plus size={17} /> Gider Ekle
        </button>
      </div>
      <div className="flex flex-wrap gap-2 rounded-2xl border border-slate-200 bg-white p-4 shadow-sm">
        <select
          aria-label="Gider yılı"
          className={input + " max-w-40"}
          value={filters.yil}
          onChange={(e) => {
            setPage(1);
            setFilters((f) => ({ ...f, yil: Number(e.target.value) }));
          }}
        >
          {Array.from(
            { length: 9 },
            (_, i) => Number(currentMonth().slice(0, 4)) + 2 - i,
          ).map((y) => (
            <option value={y} key={y}>
              {y}
            </option>
          ))}
        </select>
        <select
          aria-label="Gider ayı"
          className={input + " max-w-48"}
          value={filters.ay || ""}
          onChange={(e) => {
            setPage(1);
            setFilters((f) => ({
              ...f,
              ay: e.target.value ? Number(e.target.value) : undefined,
            }));
          }}
        >
          <option value="">Tüm yıl</option>
          {[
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
          ].map((m, i) => (
            <option value={i + 1} key={m}>
              {m}
            </option>
          ))}
        </select>
        <button
          title="Yenile"
          type="button"
          onClick={reload}
          className={mutedButton}
        >
          <RefreshCcw size={16} />
        </button>
      </div>
      <ErrorBox message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[760px] text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-4">Gider</th>
                <th className="px-4 py-4">Kategori</th>
                <th className="px-4 py-4">Tarih</th>
                <th className="px-4 py-4">Emlak</th>
                <th className="px-4 py-4 text-right">Tutar</th>
                <th className="px-5 py-4 text-right">İşlem</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="text-sm font-semibold text-slate-900">
                      {r.ad}
                    </p>
                    <p className="mt-1 max-w-sm truncate text-xs text-slate-400">
                      {r.aciklama || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {r.kategori}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {fmtDate(r.tarih)}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {r.emlakId ? `#${r.emlakId}` : "Genel"}
                  </td>
                  <td className="px-4 py-4 text-right text-sm font-semibold text-slate-900">
                    {tl(r.tutar)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        title="Düzenle"
                        aria-label="Gideri düzenle"
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                        onClick={() => setModal(r)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        title="Sil"
                        aria-label="Gideri sil"
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50"
                        onClick={() => remove(r)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {!loading && items.length === 0 && (
            <div className="py-16 text-center text-sm text-slate-500">
              Bu dönemde gider bulunamadı.
            </div>
          )}
          {loading && (
            <div className="flex items-center justify-center gap-2 py-14 text-sm text-slate-500">
              <Loader2 size={17} className="animate-spin" /> Giderler
              yükleniyor...
            </div>
          )}
        </div>
        <div className="flex items-center justify-between border-t border-slate-100 px-5 py-4 text-xs text-slate-500">
          <span>Toplam {total} gider</span>
          <div className="flex items-center gap-3">
            <button
              aria-label="Önceki sayfa"
              type="button"
              disabled={page <= 1}
              onClick={() => setPage((p) => p - 1)}
              className="rounded-lg border p-2 disabled:opacity-40"
            >
              <ChevronLeft size={16} />
            </button>
            <span>
              {page} / {totalPages}
            </span>
            <button
              aria-label="Sonraki sayfa"
              type="button"
              disabled={page >= totalPages}
              onClick={() => setPage((p) => p + 1)}
              className="rounded-lg border p-2 disabled:opacity-40"
            >
              <ChevronRight size={16} />
            </button>
          </div>
        </div>
      </div>
      {modal !== undefined && (
        <ExpenseModal
          edit={modal}
          onClose={() => setModal(undefined)}
          onSaved={() => {
            setModal(undefined);
            setPage(1);
            reload();
          }}
        />
      )}
    </section>
  );
}

function FixedModal({ edit, onClose, onSaved }) {
  const [values, setValues] = useState(
    edit
      ? { ad: edit.ad, kategori: edit.kategori, aciklama: edit.aciklama ?? "" }
      : defaultFixed,
  );
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const set = (k, v) => setValues((s) => ({ ...s, [k]: v }));
  async function submit(e) {
    e.preventDefault();
    setError("");
    if (
      !values.ad.trim() ||
      !values.kategori.trim() ||
      (!edit && (!(Number(values.tutar) > 0) || !values.baslangicAyi))
    ) {
      setError("Zorunlu alanları doldurun.");
      return;
    }
    const payload = {
      ad: values.ad.trim(),
      kategori: values.kategori.trim(),
      aciklama: values.aciklama?.trim() || null,
    };
    if (!edit) {
      payload.tutar = Number(values.tutar);
      payload.baslangicAyi = `${values.baslangicAyi.slice(0, 7)}-01`;
    }
    setSaving(true);
    try {
      if (edit) await updateSabitGider(edit.id, payload);
      else await createSabitGider(payload);
      onSaved();
    } catch (e) {
      setError(apiError(e));
    } finally {
      setSaving(false);
    }
  }
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Sabit gider"
        className="max-h-[90vh] w-full max-w-xl overflow-y-auto rounded-2xl bg-white p-5 shadow-xl sm:p-6"
      >
        <div className="mb-5 flex items-center justify-between">
          <h3 className="text-lg font-bold text-slate-900">
            {edit ? "Sabit Gideri Düzenle" : "Sabit Gider Ekle"}
          </h3>
          <button
            type="button"
            aria-label="Kapat"
            onClick={onClose}
            className="p-2 text-slate-500"
          >
            <X size={19} />
          </button>
        </div>
        <form onSubmit={submit} className="space-y-4">
          <Field label="Gider adı *">
            <input
              required
              maxLength={200}
              className={input}
              value={values.ad}
              onChange={(e) => set("ad", e.target.value)}
              placeholder="Örn. Ofis kirası"
            />
          </Field>
          <div className="grid gap-4 sm:grid-cols-2">
            {!edit && (
              <Field label="Aylık tutar (TL) *">
                <input
                  required
                  type="number"
                  min="0.01"
                  step="0.01"
                  className={input}
                  value={values.tutar}
                  onChange={(e) => set("tutar", e.target.value)}
                />
              </Field>
            )}
            {!edit && (
              <Field label="Başlangıç ayı *">
                <input
                  required
                  type="month"
                  className={input}
                  value={String(values.baslangicAyi).slice(0, 7)}
                  onChange={(e) => set("baslangicAyi", `${e.target.value}-01`)}
                />
              </Field>
            )}
            <Field label="Kategori *">
              <select
                className={input}
                value={values.kategori}
                onChange={(e) => set("kategori", e.target.value)}
              >
                {expenseCategories.map((c) => (
                  <option key={c}>{c}</option>
                ))}
              </select>
            </Field>
          </div>
          <Field label="Açıklama">
            <textarea
              maxLength={1000}
              rows={3}
              className={`${input} h-auto py-3`}
              value={values.aciklama}
              onChange={(e) => set("aciklama", e.target.value)}
            />
          </Field>
          <ErrorBox message={error} />
          <div className="flex justify-end gap-2">
            <button type="button" className={mutedButton} onClick={onClose}>
              Vazgeç
            </button>
            <button className={blueButton} disabled={saving}>
              {saving && <Loader2 size={16} className="animate-spin" />}Kaydet
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
export function SabitGiderlerPanel({ onDataChanged }) {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [modal, setModal] = useState(undefined);
  const [refresh, setRefresh] = useState(0);
  const [showStopped, setShowStopped] = useState(false);
  const reload = () => {
    setRefresh((v) => v + 1);
    onDataChanged?.();
  };
  useEffect(() => {
    let active = true;
    setLoading(true);
    setError("");
    getSabitGiderler()
      .then((d) => {
        if (active) setItems(Array.isArray(d) ? d : (d?.items ?? []));
      })
      .catch((e) => {
        if (active) setError(apiError(e));
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [refresh]);
  async function changeAmount(item) {
    const value = window.prompt(
      `${item.ad} için gelecek aydan itibaren geçerli yeni aylık tutar (TL):`,
      String(item.guncelTutar ?? ""),
    );
    if (value === null) return;
    const amount = Number(value.trim().replace(",", "."));
    if (!(amount > 0) || !Number.isFinite(amount)) {
      setError("Geçerli, sıfırdan büyük bir tutar girin.");
      return;
    }
    try {
      await updateSabitGiderTutar(item.id, amount);
      reload();
    } catch (e) {
      setError(apiError(e));
    }
  }
  const visibleItems = showStopped ? items : items.filter((r) => !r.bitisAyi);
  async function stop(item) {
    if (
      !window.confirm(
        `“${item.ad}” sabit gideri gelecek aydan itibaren durdurulsun mu?`,
      )
    )
      return;
    try {
      await stopSabitGider(item.id);
      reload();
    } catch (e) {
      setError(apiError(e));
    }
  }
  return (
    <section className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">Sabit Giderler</h2>
          <p className="mt-1 text-xs text-slate-500">
            Aylık kira, personel ve abonelik giderleri. Durdurulan giderler
            sonraki aydan itibaren hesaplanmaz.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex items-center gap-2 text-xs font-medium text-slate-600">
            <input
              type="checkbox"
              checked={showStopped}
              onChange={(e) => setShowStopped(e.target.checked)}
            />{" "}
            Durdurulanları göster
          </label>
          <button
            type="button"
            className={blueButton}
            onClick={() => setModal(null)}
          >
            <Plus size={17} /> Sabit Gider Ekle
          </button>
        </div>
      </div>
      <ErrorBox message={error} />
      <div className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full min-w-[740px] text-left">
            <thead className="bg-slate-50 text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-4">Gider</th>
                <th className="px-4 py-4">Kategori</th>
                <th className="px-4 py-4">Başlangıç</th>
                <th className="px-4 py-4">Durum</th>
                <th className="px-4 py-4 text-right">Bu Ayki Tutar</th>
                <th className="px-5 py-4 text-right">İşlemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {visibleItems.map((r) => (
                <tr key={r.id} className="hover:bg-slate-50">
                  <td className="px-5 py-4">
                    <p className="text-sm font-semibold text-slate-900">
                      {r.ad}
                    </p>
                    <p className="mt-1 text-xs text-slate-400">
                      {r.aciklama || "—"}
                    </p>
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {r.kategori}
                  </td>
                  <td className="px-4 py-4 text-sm text-slate-600">
                    {fmtDate(r.baslangicAyi)}
                  </td>
                  <td className="px-4 py-4">
                    <span
                      className={`rounded-full px-2.5 py-1 text-xs font-semibold ${r.isActive ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
                    >
                      {r.isActive
                        ? "Aktif"
                        : r.bitisAyi
                          ? "Durduruldu"
                          : "Başlamadı"}
                    </span>
                  </td>
                  <td className="px-4 py-4 text-right text-sm font-semibold text-slate-900">
                    {r.guncelTutar == null ? "—" : tl(r.guncelTutar)}
                  </td>
                  <td className="px-5 py-4">
                    <div className="flex justify-end gap-1">
                      <button
                        type="button"
                        aria-label="Düzenle"
                        title="Düzenle"
                        className="rounded-lg p-2 text-blue-600 hover:bg-blue-50"
                        onClick={() => setModal(r)}
                      >
                        <Pencil size={16} />
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(r.bitisAyi)}
                        title="Gelecek ayın tutarını değiştir"
                        aria-label="Tutar değiştir"
                        className="rounded-lg p-2 text-emerald-600 hover:bg-emerald-50 disabled:opacity-40"
                        onClick={() => changeAmount(r)}
                      >
                        <CircleDollarSign size={17} />
                      </button>
                      <button
                        type="button"
                        disabled={Boolean(r.bitisAyi)}
                        title="Gelecek aydan itibaren durdur (kalıcı silme değildir)"
                        aria-label="Gideri durdur"
                        className="rounded-lg p-2 text-rose-600 hover:bg-rose-50 disabled:opacity-40"
                        onClick={() => stop(r)}
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          {loading && (
            <div className="flex justify-center gap-2 py-14 text-sm text-slate-500">
              <Loader2 size={17} className="animate-spin" /> Yükleniyor...
            </div>
          )}
          {!loading && visibleItems.length === 0 && (
            <div className="py-16 text-center text-sm text-slate-500">
              {showStopped
                ? "Henüz sabit gider eklenmemiş."
                : "Aktif veya planlanmış sabit gider bulunamadı."}
            </div>
          )}
        </div>
      </div>
      <p className="text-xs text-slate-400">
        “Durdur” geçmiş giderleri silmez, sonraki aydan itibaren hesaba katmaz.
        Tutar düzenleme geçmiş ayların tutarını değiştirmez.
      </p>
      {modal !== undefined && (
        <FixedModal
          edit={modal}
          onClose={() => setModal(undefined)}
          onSaved={() => {
            setModal(undefined);
            reload();
          }}
        />
      )}
    </section>
  );
}
