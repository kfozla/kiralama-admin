"use client";

import { useState } from "react";

export const inputClass = "h-11 w-full rounded-xl border border-slate-200 bg-white px-3 text-sm outline-none focus:border-blue-500";
export const primaryClass = "rounded-xl bg-blue-600 px-5 py-3 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50";

export default function TopluFiyatForm({ onPreview, busy }) {
  const [start, setStart] = useState("");
  const [end, setEnd] = useState("");
  const [mod, setMod] = useState("sabit");
  const [deger, setDeger] = useState("");

  function submit(event) {
    event.preventDefault();
    onPreview({ baslangicTarihi: start, bitisTarihi: end, mod, deger: Number(deger) });
  }

  return (
    <form onSubmit={submit} className="space-y-5">
      <fieldset disabled={busy} className="grid gap-4 sm:grid-cols-2">
        <label className="space-y-2 text-sm font-medium">Başlangıç tarihi
          <input type="date" required value={start} onChange={(e) => setStart(e.target.value)} className={inputClass}/>
        </label>
        <label className="space-y-2 text-sm font-medium">Bitiş tarihi (hariç)
          <input type="date" required value={end} onChange={(e) => setEnd(e.target.value)} className={inputClass}/>
        </label>
        <label className="space-y-2 text-sm font-medium">Fiyatlandırma yöntemi
          <select value={mod} onChange={(e) => setMod(e.target.value)} className={inputClass}>
            <option value="sabit">Sabit gecelik fiyat</option><option value="yuzde">Yüzdelik değişim</option><option value="tutar">Tutarsal değişim</option>
          </select>
        </label>
        <label className="space-y-2 text-sm font-medium">{mod === "yuzde" ? "Değişim (%)" : "Tutar (TL)"}
          <input type="number" step="0.01" required value={deger} onChange={(e) => setDeger(e.target.value)} className={inputClass}/>
        </label>
      </fieldset>
      <p className="text-xs text-slate-500">Bitiş günü fiyatlandırmaya dahil değildir. Yüzde ve tutar modunda negatif değer indirim uygular.</p>
      <button className={primaryClass} disabled={busy || !start || !end || end <= start || deger === "" || (mod === "sabit" && Number(deger) <= 0)}>Önizle</button>
    </form>
  );
}
