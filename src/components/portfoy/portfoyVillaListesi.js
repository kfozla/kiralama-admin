"use client";

import {
  Search,
  Download,
  CheckSquare,
  Loader2,
  AlertCircle,
} from "lucide-react";

export default function PortfoyVillaListesi({
  rows,
  total,
  page,
  pageSize,
  query,
  setQuery,
  setPage,
  setPageSize,
  loading,
  error,
  selectedIds,
  setSelectedIds,
  onExportAll,
  onExportSelected,
  exportLoading,
}) {
  const ids = rows.map((x) => x.id);
  const allOnPage =
    ids.length > 0 && ids.every((id) => selectedIds.includes(id));
  const totalPages = Math.max(1, Math.ceil(total / pageSize));
  const toggle = (id) =>
    setSelectedIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id],
    );
  const togglePage = (checked) =>
    setSelectedIds((prev) =>
      checked
        ? [...new Set([...prev, ...ids])]
        : prev.filter((id) => !ids.includes(id)),
    );
  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 p-5 sm:p-6">
        <div>
          <h2 className="text-lg font-bold text-slate-900">Villa Listesi</h2>
          <p className="mt-1 text-xs text-slate-500">
            {total} villa · {selectedIds.length} seçili
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={onExportSelected}
            disabled={exportLoading || selectedIds.length === 0}
            className="inline-flex items-center gap-2 rounded-xl bg-blue-600 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
          >
            <CheckSquare size={16} /> Seçilenleri Excel'e Aktar (
            {selectedIds.length})
          </button>
          <button
            type="button"
            onClick={onExportAll}
            disabled={exportLoading}
            className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-4 py-2.5 text-sm font-semibold text-slate-700 disabled:opacity-50"
          >
            <Download size={16} /> Tüm Portföyü Aktar
          </button>
        </div>
      </div>
      <div className="flex flex-wrap gap-3 border-b border-slate-100 p-4 sm:px-6">
        <div className="relative min-w-[220px] flex-1">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Villa adına göre ara..."
            className="w-full rounded-xl border border-slate-200 py-2.5 pl-10 pr-3 text-sm outline-none focus:border-blue-500"
          />
        </div>
        <select
          aria-label="Sayfa başına villa"
          value={pageSize}
          onChange={(e) => setPageSize(Number(e.target.value))}
          className="rounded-xl border border-slate-200 px-3 text-sm text-slate-700"
        >
          {[10, 20, 50, 100].map((n) => (
            <option key={n} value={n}>
              {n} kayıt
            </option>
          ))}
        </select>
        {selectedIds.length > 0 && (
          <button
            type="button"
            onClick={() => setSelectedIds([])}
            className="text-xs font-semibold text-blue-700"
          >
            Seçimi temizle
          </button>
        )}
      </div>
      {error && (
        <p
          role="alert"
          className="m-4 flex items-center gap-2 text-sm text-red-600"
        >
          <AlertCircle size={16} />
          {error}
        </p>
      )}
      <div className="overflow-x-auto">
        <table className="w-full min-w-[750px] text-left text-sm">
          <thead className="bg-slate-50 text-xs text-slate-500">
            <tr>
              <th className="w-12 p-4">
                <input
                  type="checkbox"
                  aria-label="Bu sayfadaki villaları seç"
                  checked={allOnPage}
                  onChange={(e) => togglePage(e.target.checked)}
                />
              </th>
              <th className="p-4">Villa</th>
              <th className="p-4">Bölge</th>
              <th className="p-4">Tip</th>
              <th className="p-4 text-center">Kapasite</th>
              <th className="p-4 text-center">Yatak / Banyo</th>
              <th className="p-4">Yayın</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {loading ? (
              <tr>
                <td colSpan={7} className="p-12 text-center text-slate-500">
                  <Loader2 size={20} className="mr-2 inline animate-spin" />
                  Villalar yükleniyor...
                </td>
              </tr>
            ) : rows.length === 0 ? (
              <tr>
                <td colSpan={7} className="p-12 text-center text-slate-500">
                  Villa bulunamadı.
                </td>
              </tr>
            ) : (
              rows.map((x) => (
                <tr key={x.id} className="hover:bg-slate-50">
                  <td className="p-4">
                    <input
                      type="checkbox"
                      aria-label={`${x.ad} seç`}
                      checked={selectedIds.includes(x.id)}
                      onChange={() => toggle(x.id)}
                    />
                  </td>
                  <td className="p-4 font-semibold text-slate-900">
                    {x.ad}
                    <div className="mt-1 text-xs font-normal text-slate-400">
                      #{x.id}
                    </div>
                  </td>
                  <td className="p-4 text-slate-600">{x.bolge || "—"}</td>
                  <td className="p-4 text-slate-600">{x.tip || "—"}</td>
                  <td className="p-4 text-center">{x.kapasite}</td>
                  <td className="p-4 text-center">
                    {x.yatakOdasi} / {x.banyo}
                  </td>
                  <td className="p-4">
                    <span
                      className={`rounded-full px-2 py-1 text-xs ${x.yayinda ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-600"}`}
                    >
                      {x.yayinda ? "Yayında" : "Yayında değil"}
                    </span>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-4 text-sm">
        <p className="text-slate-500">
          Sayfa {page} / {totalPages} · Toplam {total} villa
        </p>
        <div className="flex items-center gap-2">
          <button
            disabled={loading || page === 1}
            onClick={() => setPage(page - 1)}
            className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40"
          >
            Önceki
          </button>
          <button
            disabled={loading || page >= totalPages}
            onClick={() => setPage(page + 1)}
            className="rounded-lg border border-slate-200 px-3 py-2 disabled:opacity-40"
          >
            Sonraki
          </button>
        </div>
      </div>
      <p className="border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
        Seçimler sayfalar arasında korunur. “Tüm Portföyü Aktar” arama
        filtresinden bağımsız olarak tüm villaları kapsar.
      </p>
    </section>
  );
}
