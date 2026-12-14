"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import {
  Archive,
  BarChart3,
  CalendarDays,
  Download,
  FilePlus2,
  FileSpreadsheet,
  Loader2,
  RefreshCcw,
  Trash2,
  ArrowLeft,
  AlertCircle,
  Filter,
} from "lucide-react";
import RaporDetay from "@/components/raporlar/raporDetay";
import {
  inputClass,
  primaryButton,
  secondaryButton,
  Section,
} from "@/components/raporlar/reportUI";
import {
  getTRToday,
  addDays,
  dateTR,
  dateTimeTR,
  months,
} from "@/components/raporlar/reportUtils";
import {
  createRapor,
  getGecmisRaporlar,
  getRapor,
  deleteRapor,
  downloadRaporExcel,
  raporError,
} from "@/app/services/rapor.service";

function defaultYear() {
  return Number(getTRToday().slice(0, 4));
}
function rangeFor(preset, year, month) {
  if (preset === "year")
    return { start: `${year}-01-01`, end: `${year}-12-31` };
  if (preset === "season")
    return { start: `${year}-05-01`, end: `${year}-10-31` };
  if (preset === "month") {
    const last = new Date(Date.UTC(year, Number(month), 0)).getUTCDate();
    return {
      start: `${year}-${String(month).padStart(2, "0")}-01`,
      end: `${year}-${String(month).padStart(2, "0")}-${last}`,
    };
  }
  return { start: `${year}-01-01`, end: `${year}-12-31` };
}

function Feedback({ message, type = "error" }) {
  return message ? (
    <div
      role="alert"
      className={`flex items-start gap-2 rounded-xl border p-3 text-sm ${type === "error" ? "border-rose-200 bg-rose-50 text-rose-700" : "border-emerald-200 bg-emerald-50 text-emerald-800"}`}
    >
      <AlertCircle size={17} className="mt-0.5 shrink-0" />
      <span>{message}</span>
    </div>
  ) : null;
}

export default function RaporlarPage() {
  const [screen, setScreen] = useState("new"); // new, history, detail
  const [preset, setPreset] = useState("year");
  const [year, setYear] = useState(defaultYear);
  const [month, setMonth] = useState(Number(getTRToday().slice(5, 7)));
  const [range, setRange] = useState(() => rangeFor("year", defaultYear()));
  const [title, setTitle] = useState(`${defaultYear()} Yıllık İşletme Raporu`);
  const [emlakId, setEmlakId] = useState("");
  const [bolgeId, setBolgeId] = useState("");
  const [history, setHistory] = useState([]);
  const [historyLoading, setHistoryLoading] = useState(false);
  const [creating, setCreating] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [excelLoading, setExcelLoading] = useState(false);
  const [deleting, setDeleting] = useState(null);
  const [currentId, setCurrentId] = useState(null);
  const [report, setReport] = useState(null);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [historyQuery, setHistoryQuery] = useState("");

  const refreshHistory = useCallback(async () => {
    setHistoryLoading(true);
    try {
      setHistory(await getGecmisRaporlar());
    } catch (e) {
      setError(raporError(e));
    } finally {
      setHistoryLoading(false);
    }
  }, []);

  useEffect(() => {
    refreshHistory();
  }, [refreshHistory]);

  function choosePreset(next) {
    setPreset(next);
    if (next !== "custom") {
      setRange(rangeFor(next, year, month));
      setTitle(
        next === "year"
          ? `${year} Yıllık İşletme Raporu`
          : next === "season"
            ? `${year} Yaz Sezonu Raporu`
            : `${months[month - 1]} ${year} İşletme Raporu`,
      );
    }
  }
  function updateYear(next) {
    const y = Number(next);
    setYear(y);
    if (preset !== "custom") {
      setRange(rangeFor(preset, y, month));
      setTitle(
        preset === "year"
          ? `${y} Yıllık İşletme Raporu`
          : preset === "season"
            ? `${y} Yaz Sezonu Raporu`
            : `${months[month - 1]} ${y} İşletme Raporu`,
      );
    }
  }
  function updateMonth(next) {
    const m = Number(next);
    setMonth(m);
    if (preset === "month") {
      setRange(rangeFor(preset, year, m));
      setTitle(`${months[m - 1]} ${year} İşletme Raporu`);
    }
  }
  function validate() {
    if (!title.trim() || title.trim().length > 150)
      return "Rapor adı 1–150 karakter olmalı.";
    if (!range.start || !range.end || range.end < range.start)
      return "Bitiş tarihi başlangıçtan önce olamaz.";
    if (
      emlakId &&
      (!Number.isSafeInteger(Number(emlakId)) || Number(emlakId) <= 0)
    )
      return "Geçerli bir villa ID gir.";
    if (
      bolgeId &&
      (!Number.isSafeInteger(Number(bolgeId)) || Number(bolgeId) <= 0)
    )
      return "Geçerli bir bölge ID gir.";
    return "";
  }

  async function handleCreate(e) {
    e.preventDefault();
    setError("");
    setNotice("");
    const err = validate();
    if (err) return setError(err);
    setCreating(true);
    try {
      // Kullanıcı bitiş gününü dahil seçer; API bitişi hariç tutar.
      const result = await createRapor({
        raporAdi: title.trim(),
        baslangicTarihi: range.start,
        bitisTarihi: addDays(range.end, 1),
        emlakId: emlakId ? Number(emlakId) : null,
        bolgeId: bolgeId ? Number(bolgeId) : null,
      });
      setCurrentId(result.id);
      setReport(result.rapor);
      setScreen("detail");
      setNotice("Rapor oluşturuldu ve geçmiş raporlara kaydedildi.");
      await refreshHistory();
    } catch (err) {
      setError(raporError(err));
    } finally {
      setCreating(false);
    }
  }

  async function openReport(id) {
    setError("");
    setNotice("");
    setCurrentId(id);
    setReport(null);
    setScreen("detail");
    setDetailLoading(true);
    try {
      setReport(await getRapor(id));
    } catch (e) {
      setError(raporError(e));
    } finally {
      setDetailLoading(false);
    }
  }
  async function download(id, name) {
    setError("");
    setExcelLoading(true);
    try {
      await downloadRaporExcel(id, `${name || `Rapor_${id}`}.xlsx`);
    } catch (e) {
      setError(raporError(e));
    } finally {
      setExcelLoading(false);
    }
  }
  async function remove(id) {
    if (
      !window.confirm(
        "Bu raporun kayıtlı sürümü kalıcı olarak silinsin mi? Bu işlem geri alınamaz.",
      )
    )
      return;
    setDeleting(id);
    setError("");
    setNotice("");
    try {
      await deleteRapor(id);
      if (currentId === id) {
        setReport(null);
        setCurrentId(null);
        setScreen("history");
      }
      setHistory((old) => old.filter((r) => r.id !== id));
      setNotice("Rapor silindi.");
    } catch (e) {
      setError(raporError(e));
    } finally {
      setDeleting(null);
    }
  }

  const filteredHistory = useMemo(
    () =>
      history.filter((item) =>
        `${item.raporAdi} ${item.baslangicTarihi} ${item.bitisTarihi}`
          .toLocaleLowerCase("tr")
          .includes(historyQuery.toLocaleLowerCase("tr")),
      ),
    [history, historyQuery],
  );

  return (
    <main className="mx-auto w-full max-w-[1600px] space-y-5 p-4 sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <div className="mb-1 text-xs font-semibold uppercase tracking-widest text-slate-500">
            Muhasebe / Raporlar
          </div>
          <h1 className="text-2xl font-bold text-slate-900 sm:text-3xl">
            Finansal Raporlar
          </h1>
          <p className="mt-1 text-sm text-slate-500">
            Finans, komisyon, gider, villa performansı ve konaklama analizleri.
          </p>
        </div>
        <button
          className={secondaryButton}
          disabled={historyLoading}
          onClick={refreshHistory}
        >
          <RefreshCcw
            size={16}
            className={historyLoading ? "animate-spin" : ""}
          />{" "}
          Raporları Yenile
        </button>
      </div>
      <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-2">
        <button
          onClick={() => {
            setScreen("new");
            setError("");
            setNotice("");
          }}
          className={`${screen === "new" ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"} inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold`}
        >
          <FilePlus2 size={17} /> Rapor Oluştur
        </button>
        <button
          onClick={() => {
            setScreen("history");
            setError("");
            setNotice("");
          }}
          className={`${screen === "history" ? "bg-blue-600 text-white" : "text-slate-600 hover:bg-slate-100"} inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold`}
        >
          <Archive size={17} /> Geçmiş Raporlar{" "}
          <span
            className={`rounded-md px-1.5 ${screen === "history" ? "bg-blue-500" : "bg-slate-100"}`}
          >
            {history.length}
          </span>
        </button>
        {screen === "detail" && (
          <span className="rounded-xl bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700">
            Rapor Detayı
          </span>
        )}
      </div>
      <Feedback message={error} />
      <Feedback message={notice} type="success" />
      {screen === "new" && (
        <form onSubmit={handleCreate} className="space-y-4">
          <Section
            title="Yeni Rapor Oluştur"
            description="Bütün finansal ve operasyonel bölümler tek bir kapsamlı rapora eklenir. Rapor ayrıca geçmişe kaydedilir."
          >
            <div className="space-y-4">
              <div>
                <label className="mb-2 block text-sm font-semibold text-slate-700">
                  Rapor dönemi
                </label>
                <div className="flex flex-wrap gap-2">
                  {[
                    ["year", "Yıllık"],
                    ["season", "Yaz Sezonu (May–Eki)"],
                    ["month", "Aylık"],
                    ["custom", "Özel Aralık"],
                  ].map(([key, label]) => (
                    <button
                      type="button"
                      key={key}
                      onClick={() => choosePreset(key)}
                      className={`${preset === key ? "border-blue-600 bg-blue-50 text-blue-700" : "border-slate-200 bg-white text-slate-600 hover:bg-slate-50"} rounded-xl border px-3 py-2 text-sm font-semibold`}
                    >
                      {label}
                    </button>
                  ))}
                </div>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {preset !== "custom" && (
                  <label className="block text-xs font-semibold text-slate-600">
                    Yıl
                    <select
                      value={year}
                      onChange={(e) => updateYear(e.target.value)}
                      className={`${inputClass} mt-1.5`}
                    >
                      {Array.from(
                        { length: 11 },
                        (_, i) => defaultYear() + 1 - i,
                      ).map((y) => (
                        <option key={y} value={y}>
                          {y}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                {preset === "month" && (
                  <label className="block text-xs font-semibold text-slate-600">
                    Ay
                    <select
                      value={month}
                      onChange={(e) => updateMonth(e.target.value)}
                      className={`${inputClass} mt-1.5`}
                    >
                      {months.map((m, i) => (
                        <option key={m} value={i + 1}>
                          {m}
                        </option>
                      ))}
                    </select>
                  </label>
                )}
                <label className="block text-xs font-semibold text-slate-600">
                  Başlangıç tarihi
                  <input
                    type="date"
                    required
                    value={range.start}
                    onChange={(e) => {
                      setRange((old) => ({ ...old, start: e.target.value }));
                      setPreset("custom");
                    }}
                    className={`${inputClass} mt-1.5`}
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-600">
                  Bitiş tarihi (dahil)
                  <input
                    type="date"
                    required
                    value={range.end}
                    min={range.start}
                    onChange={(e) => {
                      setRange((old) => ({ ...old, end: e.target.value }));
                      setPreset("custom");
                    }}
                    className={`${inputClass} mt-1.5`}
                  />
                </label>
              </div>
              <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                <label className="block text-xs font-semibold text-slate-600">
                  Rapor Adı
                  <input
                    className={`${inputClass} mt-1.5`}
                    maxLength={150}
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="2026 Yıllık Rapor"
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-600">
                  Villa ID (isteğe bağlı)
                  <input
                    className={`${inputClass} mt-1.5`}
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Tüm villalar"
                    value={emlakId}
                    onChange={(e) => setEmlakId(e.target.value)}
                  />
                </label>
                <label className="block text-xs font-semibold text-slate-600">
                  Bölge ID (isteğe bağlı)
                  <input
                    className={`${inputClass} mt-1.5`}
                    type="number"
                    min="1"
                    step="1"
                    placeholder="Tüm bölgeler"
                    value={bolgeId}
                    onChange={(e) => setBolgeId(e.target.value)}
                  />
                </label>
              </div>
              {(emlakId || bolgeId) && (
                <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
                  Villa veya bölge filtresinde ortak ofis giderleri keyfi
                  dağıtılmadığından backend bu giderleri hariç tutar. Filtreli
                  faaliyet kârı tüm işletmenin net kârı değildir.
                </p>
              )}
              <p className="rounded-xl bg-slate-50 p-3 text-xs leading-5 text-slate-600">
                Kiralama hacmi yalnızca <strong>Onaylandi / Tamamlandi</strong>{" "}
                rezervasyonların rapor oluşturma anına kadar gerçekleşmiş
                gecelerini içerir. Gelecek rezervasyonlar ayrıca gösterilir.
                Başlangıç ve bitiş tarihleri ekranda dahildir.
              </p>
              <div className="flex flex-wrap justify-end gap-2">
                <button
                  type="reset"
                  onClick={() => {
                    const y = defaultYear();
                    setYear(y);
                    setPreset("year");
                    setRange(rangeFor("year", y));
                    setTitle(`${y} Yıllık İşletme Raporu`);
                    setEmlakId("");
                    setBolgeId("");
                  }}
                  className={secondaryButton}
                >
                  Sıfırla
                </button>
                <button
                  type="submit"
                  disabled={creating}
                  className={primaryButton}
                >
                  {creating ? (
                    <Loader2 size={17} className="animate-spin" />
                  ) : (
                    <BarChart3 size={17} />
                  )}{" "}
                  {creating
                    ? "Rapor hazırlanıyor..."
                    : "Rapor Oluştur ve Kaydet"}
                </button>
              </div>
            </div>
          </Section>
        </form>
      )}
      {screen === "history" && (
        <Section
          title="Geçmiş Raporlar"
          description="Kaydedilmiş snapshot raporları, oluşturuldukları tarihteki rakamları korur."
          right={
            <span className="rounded-lg bg-slate-100 px-2.5 py-1 text-xs text-slate-600">
              {history.length} rapor
            </span>
          }
        >
          <div className="mb-3">
            <input
              className={`${inputClass} max-w-sm`}
              value={historyQuery}
              onChange={(e) => setHistoryQuery(e.target.value)}
              placeholder="Rapor adı veya tarihe göre ara..."
              aria-label="Geçmiş raporlarda ara"
            />
          </div>
          {historyLoading && !history.length ? (
            <p className="py-10 text-center text-sm text-slate-500">
              <Loader2 size={20} className="mx-auto mb-2 animate-spin" />{" "}
              Raporlar yükleniyor...
            </p>
          ) : filteredHistory.length === 0 ? (
            <div className="rounded-xl bg-slate-50 p-10 text-center text-sm text-slate-500">
              <Archive size={28} className="mx-auto mb-2" /> Henüz kayıtlı rapor
              yok.
            </div>
          ) : (
            <div className="overflow-x-auto rounded-xl border border-slate-200">
              <table className="min-w-full whitespace-nowrap text-left text-sm">
                <thead className="bg-slate-50 text-xs text-slate-600">
                  <tr>
                    <th className="px-4 py-3">Rapor</th>
                    <th className="px-4 py-3">Başlangıç</th>
                    <th className="px-4 py-3">Bitiş (dahil)</th>
                    <th className="px-4 py-3">Oluşturulma</th>
                    <th className="px-4 py-3 text-right">İşlemler</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredHistory.map((item) => (
                    <tr key={item.id} className="hover:bg-slate-50">
                      <td className="px-4 py-3 font-medium">{item.raporAdi}</td>
                      <td className="px-4 py-3">
                        {dateTR(item.baslangicTarihi)}
                      </td>
                      <td className="px-4 py-3">
                        {dateTR(addDays(item.bitisTarihi, -1))}
                      </td>
                      <td className="px-4 py-3">
                        {dateTimeTR(item.olusturulmaTarihiUtc)}
                      </td>
                      <td className="px-4 py-3">
                        <div className="flex justify-end gap-2">
                          <button
                            onClick={() => openReport(item.id)}
                            className={secondaryButton}
                            title="Görüntüle"
                          >
                            <BarChart3 size={15} />
                            <span className="hidden xl:inline">Görüntüle</span>
                          </button>
                          <button
                            onClick={() => download(item.id, item.raporAdi)}
                            disabled={excelLoading}
                            className={secondaryButton}
                            title="Excel indir"
                          >
                            <Download size={15} />
                          </button>
                          <button
                            onClick={() => remove(item.id)}
                            disabled={deleting === item.id}
                            className="inline-flex min-h-10 items-center rounded-xl border border-rose-200 px-3 text-rose-600 hover:bg-rose-50 disabled:opacity-50"
                            title="Sil"
                          >
                            {deleting === item.id ? (
                              <Loader2 size={16} className="animate-spin" />
                            ) : (
                              <Trash2 size={16} />
                            )}
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </Section>
      )}
      {screen === "detail" && (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <button
              className={secondaryButton}
              onClick={() => {
                setScreen("history");
                setError("");
                setNotice("");
              }}
            >
              <ArrowLeft size={16} /> Geçmiş Raporlar
            </button>
            {currentId && (
              <button
                className={secondaryButton}
                onClick={() => openReport(currentId)}
                disabled={detailLoading}
              >
                <RefreshCcw
                  size={16}
                  className={detailLoading ? "animate-spin" : ""}
                />{" "}
                Kaydı Yeniden Aç
              </button>
            )}
          </div>
          {detailLoading ? (
            <div className="rounded-2xl border bg-white p-12 text-center text-slate-500">
              <Loader2 className="mx-auto mb-3 animate-spin" />
              Rapor yükleniyor...
            </div>
          ) : report ? (
            <RaporDetay
              rapor={report}
              id={currentId}
              excelLoading={excelLoading}
              onExcel={() => download(currentId, report.raporAdi)}
            />
          ) : (
            <div className="rounded-xl bg-slate-50 p-8 text-center text-sm text-slate-500">
              Rapor detayları görüntülenemiyor.
            </div>
          )}
        </div>
      )}
    </main>
  );
}
