"use client";

import { useState } from "react";
import { CalendarDays, Percent, Lock, X } from "lucide-react";
import EmlakCalendar from "@/components/emlak/takvim/emlakCalendar";
import { inputClass, primaryClass } from "./topluFiyatForm";

export default function TopluTakvimForm({
  onPreview,
  busy,
  error,
  onClearError,
}) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [range, setRange] = useState(null);
  const [islem, setIslem] = useState("bloke");
  const [aciklama, setAciklama] = useState("");
  const [indirimYuzdesi, setIndirimYuzdesi] = useState("");

  function handleRangeSelect(selection) {
    if (!selection || busy) return;

    onClearError?.();
    setIslem("bloke");
    setAciklama("");
    setIndirimYuzdesi("");
    setRange(selection);
  }

  function closeModal() {
    if (busy) return;
    setRange(null);
    onClearError?.();
  }

  function handleSubmit(event) {
    event.preventDefault();
    if (!range || busy) return;

    const payload = {
      baslangicTarihi: range.start,
      bitisTarihi: range.end,
      islem,
      aciklama: islem === "bloke" ? aciklama.trim() : null,
      indirimYuzdesi: islem === "indirim" ? Number(indirimYuzdesi) : null,
      cakisanlariAtla: false,
    };

    onPreview(payload);
  }

  return (
    <div className="space-y-4">
      <p className="rounded-xl bg-blue-50 p-3 text-sm text-blue-700">
        Takvimden bir tarih aralığı seçin. Ardından bloke veya indirim işlemini
        belirleyin.
      </p>

      <EmlakCalendar
        year={year}
        month={month}
        events={[]}
        priceRanges={[]}
        discounts={[]}
        canSelect={!busy && !range}
        onMonthChange={(y, m) => {
          setYear(y);
          setMonth(m);
        }}
        onRangeSelect={handleRangeSelect}
      />

      {range && (
        <div className="fixed inset-0 z-[120] flex items-center justify-center bg-slate-950/50 p-4">
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="toplu-takvim-title"
            className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-white shadow-xl"
          >
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <h3
                id="toplu-takvim-title"
                className="flex items-center gap-2 text-lg font-bold text-slate-900"
              >
                <CalendarDays size={21} className="text-blue-600" />
                Seçili Tarihler
              </h3>
              <button
                type="button"
                aria-label="Kapat"
                disabled={busy}
                onClick={closeModal}
                className="rounded-lg p-2 hover:bg-slate-100 disabled:opacity-50"
              >
                <X size={20} />
              </button>
            </div>

            <form onSubmit={handleSubmit} className="space-y-5 p-5">
              <div className="rounded-xl border border-blue-200 bg-blue-50 p-4">
                <p className="text-xs font-medium text-blue-600">
                  Seçilen tarih aralığı
                </p>
                <p className="mt-1 font-semibold text-blue-900">
                  {range.start} – {range.lastDay}
                </p>
                <p className="mt-1 text-xs text-blue-700">
                  Son gece dahil · Bitiş (hariç): {range.end}
                </p>
              </div>

              <fieldset disabled={busy} className="space-y-4">
                <div className="grid grid-cols-2 gap-3">
                  {[
                    { id: "bloke", label: "Bloke Ekle", Icon: Lock },
                    { id: "indirim", label: "İndirim Ekle", Icon: Percent },
                  ].map(({ id, label, Icon }) => (
                    <button
                      key={id}
                      type="button"
                      aria-pressed={islem === id}
                      onClick={() => {
                        setIslem(id);
                        onClearError?.();
                      }}
                      className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-sm font-semibold ${islem === id ? "border-blue-500 bg-blue-50 text-blue-700" : "border-slate-200 text-slate-600 hover:bg-slate-50"}`}
                    >
                      <Icon size={18} />
                      {label}
                    </button>
                  ))}
                </div>

                {islem === "bloke" ? (
                  <label className="block space-y-2 text-sm font-medium">
                    Bloke açıklaması
                    <textarea
                      className="min-h-24 w-full rounded-xl border border-slate-200 p-3 text-sm outline-none focus:border-blue-500"
                      maxLength={1000}
                      value={aciklama}
                      onChange={(event) => setAciklama(event.target.value)}
                      placeholder="Örn. Ev sahibi kullanımı veya bakım"
                    />
                  </label>
                ) : (
                  <label className="block space-y-2 text-sm font-medium">
                    İndirim yüzdesi (%)
                    <input
                      type="number"
                      min="0.01"
                      max="99.99"
                      step="0.01"
                      required
                      className={inputClass}
                      value={indirimYuzdesi}
                      onChange={(event) =>
                        setIndirimYuzdesi(event.target.value)
                      }
                      placeholder="Örn. 15"
                    />
                    <span className="block text-xs font-normal text-slate-500">
                      Mevcut gecelik fiyatlar değiştirilmez. Çakışan takvim
                      indirimleri kontrol edilir.
                    </span>
                  </label>
                )}
              </fieldset>

              {error && (
                <p
                  role="alert"
                  className="rounded-xl bg-red-50 p-3 text-sm text-red-700"
                >
                  {error}
                </p>
              )}

              <div className="flex flex-wrap justify-end gap-3">
                <button
                  type="button"
                  disabled={busy}
                  onClick={closeModal}
                  className="rounded-xl border border-slate-200 px-4 py-3 text-sm disabled:opacity-50"
                >
                  Vazgeç
                </button>
                <button type="submit" disabled={busy} className={primaryClass}>
                  {busy ? "Kontrol ediliyor..." : "Çakışmaları Kontrol Et"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
