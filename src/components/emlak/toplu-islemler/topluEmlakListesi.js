"use client";

import { useEffect, useState } from "react";
import { Search, ChevronLeft, ChevronRight, Loader2 } from "lucide-react";
import { getTopluEmlaklar, getTopluIslemError } from "@/app/services/emlakTopluIslem.service";

export default function TopluEmlakListesi({ selectedIds, onChange, disabled, refresh }) {
  const [ara, setAra] = useState("");
  const [query, setQuery] = useState("");
  const [sayfa, setSayfa] = useState(1);
  const [sayfaBoyutu, setSayfaBoyutu] = useState(20);
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    const timer = setTimeout(() => {
      setSayfa(1);
      setQuery(ara.trim());
    }, 350);
    return () => clearTimeout(timer);
  }, [ara]);

  useEffect(() => {
    const controller = new AbortController();
    setLoading(true);
    setError("");
    getTopluEmlaklar({ ara: query, sayfa, sayfaBoyutu }, controller.signal)
      .then((result) => {
        if (!controller.signal.aborted) setData(result);
      })
      .catch((err) => {
        if (!controller.signal.aborted) setError(getTopluIslemError(err));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });
    return () => controller.abort();
  }, [query, sayfa, sayfaBoyutu, refresh]);

  const rows = data?.kayitlar ?? [];
  const total = data?.toplam ?? 0;
  const pageCount = Math.max(1, Math.ceil(total / sayfaBoyutu));
  const allChecked = rows.length > 0 && rows.every((row) => selectedIds.includes(row.id));

  function togglePage() {
    const visibleIds = rows.map((row) => row.id);
    if (allChecked) {
      onChange(selectedIds.filter((id) => !visibleIds.includes(id)));
    } else {
      onChange([...new Set([...selectedIds, ...visibleIds])]);
    }
  }

  function toggleVilla(id) {
    onChange(selectedIds.includes(id)
      ? selectedIds.filter((item) => item !== id)
      : [...selectedIds, id]);
  }

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div className="flex items-center gap-2 rounded-xl border border-slate-200 px-3">
          <Search size={18} className="text-slate-400" />
          <input value={ara} onChange={(event) => setAra(event.target.value)}
            placeholder="Emlak adı ara..." className="h-11 min-w-0 outline-none text-sm" />
        </div>
        <div className="text-sm text-slate-500">{total} emlak · {selectedIds.length}/500 seçili</div>
      </div>
      {error && <p className="p-4 text-sm text-red-600">{error}</p>}
      {loading ? (
        <div className="flex justify-center p-12"><Loader2 className="animate-spin text-blue-600" /></div>
      ) : !error && (
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="p-4"><input type="checkbox" aria-label="Bu sayfadaki villaları seç"
                  checked={allChecked} disabled={disabled || !rows.length} onChange={togglePage} /></th>
                {['Emlak adı', 'Tip', 'Bölge', 'Kapasite', 'Yayın'].map((title) => <th key={title} className="p-4">{title}</th>)}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {rows.map((row) => (
                <tr key={row.id} className={selectedIds.includes(row.id) ? "bg-blue-50/60" : "hover:bg-slate-50"}>
                  <td className="p-4"><input type="checkbox" aria-label={row.ad} disabled={disabled}
                    checked={selectedIds.includes(row.id)} onChange={() => toggleVilla(row.id)} /></td>
                  <td className="p-4 font-semibold text-slate-800">{row.ad}</td>
                  <td className="p-4">{row.tip}</td><td className="p-4">{row.bolge}</td>
                  <td className="p-4">{row.kapasite}</td>
                  <td className="p-4">{row.yayinda ? "Yayında" : "Kapalı"}</td>
                </tr>
              ))}
              {!rows.length && <tr><td colSpan={6} className="p-8 text-center text-slate-400">Emlak bulunamadı.</td></tr>}
            </tbody>
          </table>
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 p-4 text-sm">
        <select aria-label="Sayfa boyutu" value={sayfaBoyutu} onChange={(e) => { setSayfaBoyutu(Number(e.target.value)); setSayfa(1); }} className="rounded-lg border border-slate-200 p-2">
          {[10,20,50,100].map((n) => <option key={n} value={n}>{n} / sayfa</option>)}
        </select>
        <div className="flex items-center gap-3">
          <button type="button" aria-label="Önceki sayfa" disabled={loading || sayfa <= 1} onClick={() => setSayfa(sayfa - 1)} className="rounded-lg border p-2 disabled:opacity-40"><ChevronLeft size={18}/></button>
          <span>{sayfa} / {pageCount}</span>
          <button type="button" aria-label="Sonraki sayfa" disabled={loading || sayfa >= pageCount} onClick={() => setSayfa(sayfa + 1)} className="rounded-lg border p-2 disabled:opacity-40"><ChevronRight size={18}/></button>
        </div>
      </div>
    </section>
  );
}
