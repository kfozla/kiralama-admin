"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Loader2,
  UploadCloud,
} from "lucide-react";
import {
  downloadPortfoyTemplate,
  previewPortfoyImport,
  confirmPortfoyImport,
  getPortfoyError,
} from "@/app/services/portfoy.service";

const MAX_FILE_BYTES = 6 * 1024 * 1024;

export default function PortfoyImport({ onImported }) {
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState(null);
  const [selectedRows, setSelectedRows] = useState([]);
  const [busy, setBusy] = useState("");
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [showErrorsOnly, setShowErrorsOnly] = useState(false);

  const allRows = preview?.satirlar ?? [];
  const validRowNumbers = useMemo(
    () => allRows.filter((row) => row.gecerli).map((row) => row.excelSatiri),
    [allRows],
  );
  const visibleRows = useMemo(
    () => (showErrorsOnly ? allRows.filter((row) => !row.gecerli) : allRows),
    [allRows, showErrorsOnly],
  );
  const allValidSelected =
    validRowNumbers.length > 0 &&
    validRowNumbers.every((n) => selectedRows.includes(n));

  function reset(nextFile = null) {
    setFile(nextFile);
    setPreview(null);
    setSelectedRows([]);
    setError("");
    setSuccess("");
    setShowErrorsOnly(false);
  }

  async function handleTemplate() {
    setError("");
    setBusy("template");
    try {
      await downloadPortfoyTemplate();
    } catch (e) {
      setError(await getPortfoyError(e, "Şablon indirilemedi."));
    } finally {
      setBusy("");
    }
  }

  async function handlePreview() {
    if (!file) {
      setError("Önce Excel dosyası seçmelisin.");
      return;
    }
    if (!/\.xlsx$/i.test(file.name)) {
      setError("Yalnızca .xlsx dosyası yüklenebilir.");
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setError("Excel dosyası en fazla 6 MB olabilir.");
      return;
    }
    setBusy("preview");
    setError("");
    setSuccess("");
    setPreview(null);
    setSelectedRows([]);
    try {
      const result = await previewPortfoyImport(file);
      setPreview(result);
      // Varsayılan olarak tüm geçerli villalar seçili gelir; kullanıcı seçimleri değiştirebilir.
      setSelectedRows(
        (result.satirlar ?? [])
          .filter((row) => row.gecerli)
          .map((row) => row.excelSatiri),
      );
    } catch (e) {
      setError(await getPortfoyError(e, "Önizleme oluşturulamadı."));
    } finally {
      setBusy("");
    }
  }

  function toggleRow(rowNumber, checked) {
    setSelectedRows((prev) =>
      checked
        ? [...new Set([...prev, rowNumber])]
        : prev.filter((n) => n !== rowNumber),
    );
  }

  function toggleAll(checked) {
    setSelectedRows(checked ? validRowNumbers : []);
  }

  async function handleConfirm() {
    if (!file || !preview || selectedRows.length === 0 || busy) return;
    setBusy("confirm");
    setError("");
    setSuccess("");
    try {
      const result = await confirmPortfoyImport(
        file,
        preview.sha256,
        selectedRows,
      );
      setSuccess(
        `${result.eklenenVilla ?? selectedRows.length} villa eklendi. Yeni villalar yayında değil.`,
      );
      setFile(null);
      setPreview(null);
      setSelectedRows([]);
      onImported?.();
    } catch (e) {
      setError(
        await getPortfoyError(
          e,
          "Seçili villalar içe aktarılamadı. Veriyi tekrar önizleyip deneyebilirsin.",
        ),
      );
      // Leave preview and selections for corrections, but backend revalidates on every confirmation.
    } finally {
      setBusy("");
    }
  }

  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Excel'den Villa İçe Aktar
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-slate-500">
            Yalnızca taşınabilir Emlak bilgileri eklenir. Fotoğraf, fiyat,
            takvim, ev sahibi ve yayın durumu aktarılmaz. Yeni villalar yayında
            değil olarak oluşturulur.
          </p>
        </div>
        <button
          type="button"
          onClick={handleTemplate}
          disabled={!!busy}
          className="inline-flex items-center gap-2 rounded-xl border border-blue-200 bg-blue-50 px-4 py-2.5 text-sm font-semibold text-blue-700 disabled:opacity-50"
        >
          <Download size={17} /> Excel Şablonunu İndir
        </button>
      </div>
      <div className="mt-5 rounded-xl border-2 border-dashed border-slate-200 bg-slate-50 p-6">
        <label className="flex cursor-pointer flex-col items-center gap-2 text-center">
          <UploadCloud className="text-blue-600" size={27} />
          <span className="text-sm font-semibold text-slate-800">
            {file?.name ?? "Excel (.xlsx) dosyası seç"}
          </span>
          <span className="text-xs text-slate-500">
            En fazla 6 MB · Önizleme yapılmadan hiçbir villa kaydedilmez.
          </span>
          <input
            type="file"
            accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
            disabled={!!busy}
            className="sr-only"
            onChange={(e) => reset(e.target.files?.[0] ?? null)}
          />
        </label>
      </div>
      <div className="mt-4 flex justify-end">
        <button
          type="button"
          disabled={!file || !!busy}
          onClick={handlePreview}
          className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-5 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
        >
          {busy === "preview" ? (
            <Loader2 size={16} className="animate-spin" />
          ) : (
            <FileSpreadsheet size={17} />
          )}{" "}
          Dosyayı Önizle
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-4 flex items-start gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} className="shrink-0" />
          {error}
        </p>
      )}
      {success && (
        <p
          role="status"
          className="mt-4 flex items-center gap-2 rounded-xl bg-emerald-50 p-4 text-sm text-emerald-800"
        >
          <CheckCircle2 size={18} />
          {success}
        </p>
      )}
      {preview && (
        <div className="mt-6 space-y-4 border-t border-slate-100 pt-5">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <h3 className="font-bold text-slate-900">İçe Aktarma Önizlemesi</h3>
            <label className="flex cursor-pointer items-center gap-2 text-xs text-slate-600">
              <input
                type="checkbox"
                checked={showErrorsOnly}
                onChange={(e) => setShowErrorsOnly(e.target.checked)}
              />
              Yalnızca hatalı satırları göster
            </label>
          </div>
          <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
            {[
              { label: "Toplam", value: preview.toplamSatir },
              { label: "Geçerli", value: preview.gecerliSatir },
              { label: "Hatalı", value: preview.hataliSatir },
              { label: "Seçili", value: selectedRows.length },
            ].map(({ label, value }) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="mt-1 text-2xl font-bold text-slate-900">
                  {value}
                </p>
              </div>
            ))}
          </div>
          <label className="flex cursor-pointer items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm font-semibold text-slate-800">
            <input
              type="checkbox"
              checked={allValidSelected}
              disabled={!!busy || validRowNumbers.length === 0}
              onChange={(e) => toggleAll(e.target.checked)}
              className="size-4 accent-blue-600"
            />
            Tüm geçerli villaları seç ({validRowNumbers.length})
          </label>
          <div className="max-h-[440px] overflow-auto rounded-xl border border-slate-200">
            <table className="w-full min-w-[630px] text-left text-sm">
              <thead className="sticky top-0 bg-slate-50 text-xs text-slate-600">
                <tr>
                  <th className="p-3">Seç</th>
                  <th className="p-3">Excel satırı</th>
                  <th className="p-3">Villa</th>
                  <th className="p-3">Bölge</th>
                  <th className="p-3">Sonuç</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {visibleRows.map((row) => (
                  <tr
                    key={row.excelSatiri}
                    className={!row.gecerli ? "bg-red-50/50" : ""}
                  >
                    <td className="p-3">
                      <input
                        type="checkbox"
                        checked={
                          row.gecerli && selectedRows.includes(row.excelSatiri)
                        }
                        disabled={!!busy || !row.gecerli}
                        onChange={(e) =>
                          toggleRow(row.excelSatiri, e.target.checked)
                        }
                        aria-label={`${row.villaAdi || `Satır ${row.excelSatiri}`} seç`}
                        className="size-4 accent-blue-600 disabled:opacity-40"
                      />
                    </td>
                    <td className="p-3">{row.excelSatiri}</td>
                    <td className="p-3 font-semibold">{row.villaAdi || "—"}</td>
                    <td className="p-3 text-slate-600">{row.bolge || "—"}</td>
                    <td className="p-3">
                      {row.gecerli ? (
                        <span className="text-emerald-700">Geçerli</span>
                      ) : (
                        <div className="text-red-700">
                          <strong>Hatalı — seçilemez</strong>
                          {(row.hatalar ?? []).map((msg, i) => (
                            <p key={i} className="mt-1 text-xs">
                              {msg}
                            </p>
                          ))}
                        </div>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
          {preview.hataliSatir > 0 && (
            <p className="rounded-lg bg-amber-50 p-3 text-sm text-amber-800">
              {preview.hataliSatir} hatalı satır atlanacak. Geçerli villalardan
              istediğini seçerek devam edebilirsin.
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-slate-600">
              {selectedRows.length} villa eklenecek. Seçilmemiş satırlar ve
              hatalı satırlar atlanır.
            </p>
            <button
              type="button"
              onClick={handleConfirm}
              disabled={!!busy || selectedRows.length === 0}
              className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-5 py-3 text-sm font-semibold text-white disabled:opacity-50"
            >
              {busy === "confirm" ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <CheckCircle2 size={17} />
              )}{" "}
              {selectedRows.length} Seçili Villayı İçe Aktar
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
