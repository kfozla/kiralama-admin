"use client";

import { useEffect, useState } from "react";
import { CalendarOff, Percent, X, Loader2 } from "lucide-react";
import { formatCalendarDate } from "@/utils/emlakCalendar";

export default function CalendarSelectionChoice({
  selection,
  saving,
  error,
  onBlock,
  onDiscount,
  onClose,
}) {
  const [mode, setMode] = useState("choose");
  const [percentage, setPercentage] = useState("15");
  useEffect(() => {
    setMode("choose");
    setPercentage("15");
  }, [selection]);
  if (!selection) return null;

  const pct = Number(percentage);
  return (
    <div
      className="fixed inset-0 z-[90] flex items-center justify-center bg-slate-950/60 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !saving) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Takvim aralığı işlemi"
        className="w-full max-w-md space-y-5 rounded-2xl bg-white p-6 shadow-2xl"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="text-lg font-bold text-slate-900">Seçilen Tarihler</h2>
          <button
            type="button"
            onClick={onClose}
            disabled={saving}
            aria-label="Kapat"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100"
          >
            <X size={19} />
          </button>
        </div>
        <p className="rounded-xl bg-slate-50 p-3 text-sm text-slate-700">
          {formatCalendarDate(selection.start)} –{" "}
          {formatCalendarDate(selection.lastDay)}{" "}
          <span className="block pt-1 text-xs text-slate-500">
            Bitiş tarihi çıkış günüdür (hariç).
          </span>
        </p>
        {mode === "choose" ? (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <button
              type="button"
              disabled={saving}
              onClick={onBlock}
              className="flex items-center justify-center gap-2 rounded-xl border border-red-200 bg-red-50 px-4 py-5 font-semibold text-red-700 hover:bg-red-100"
            >
              <CalendarOff size={20} /> Bloke Et
            </button>
            <button
              type="button"
              disabled={saving}
              onClick={() => setMode("discount")}
              className="flex items-center justify-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-5 font-semibold text-emerald-700 hover:bg-emerald-100"
            >
              <Percent size={20} /> İndirim Ekle
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            <div>
              <label
                htmlFor="discount-pct"
                className="mb-2 block text-sm font-semibold text-slate-700"
              >
                İndirim yüzdesi (%)
              </label>
              <input
                id="discount-pct"
                type="number"
                min="0.01"
                max="99.99"
                step="0.01"
                value={percentage}
                onChange={(e) => setPercentage(e.target.value)}
                className="h-11 w-full rounded-xl border border-slate-200 px-4 outline-none focus:border-emerald-500"
              />
            </div>
            <p className="text-xs leading-5 text-slate-500">
              İndirim her gece için ayrı uygulanır; normal fiyat kayıtları
              değişmez. Komisyon indirimli bedelden hesaplanır.
            </p>
            <div className="flex justify-end gap-2">
              <button
                type="button"
                disabled={saving}
                onClick={() => setMode("choose")}
                className="rounded-xl border border-slate-200 px-4 py-2 text-sm font-medium"
              >
                Geri
              </button>
              <button
                type="button"
                disabled={
                  saving || !Number.isFinite(pct) || pct <= 0 || pct >= 100
                }
                onClick={() => onDiscount(pct)}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-sm font-semibold text-white disabled:opacity-50"
              >
                {saving && <Loader2 className="animate-spin" size={17} />}{" "}
                İndirimi Kaydet
              </button>
            </div>
          </div>
        )}
        {error && (
          <p
            role="alert"
            className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
      </div>
    </div>
  );
}
