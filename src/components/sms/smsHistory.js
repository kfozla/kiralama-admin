"use client";

import { useCallback, useEffect, useState } from "react";
import { AlertCircle, Loader2, RefreshCw } from "lucide-react";
import { getSmsGonderimler, getSmsApiError } from "@/app/services/sms.service";

const STATUS = {
  Pending: ["Bekliyor", "bg-amber-50 text-amber-700"],
  Processing: ["İşleniyor", "bg-blue-50 text-blue-700"],
  Accepted: ["API kabul etti", "bg-emerald-50 text-emerald-700"],
  Failed: ["Başarısız", "bg-red-50 text-red-700"],
  Uncertain: ["Belirsiz", "bg-orange-50 text-orange-700"],
};
const formatDate = (value) => {
  if (!value) return "—";

  const raw = String(value).trim();

  // Saat dilimi belirtilmemişse UTC kabul ediyoruz.
  const utcValue = /(?:Z|[+-]\d{2}:\d{2})$/i.test(raw) ? raw : `${raw}Z`;

  const date = new Date(utcValue);

  if (Number.isNaN(date.getTime())) return "—";

  return new Intl.DateTimeFormat("tr-TR", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
    timeZone: "Europe/Istanbul",
  }).format(date);
};

export default function SmsHistory() {
  const [items, setItems] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const load = useCallback(() => setRefreshKey((x) => x + 1), []);
  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    (async () => {
      setLoading(true);
      setError("");
      try {
        const rows = await getSmsGonderimler(50, controller.signal);
        if (alive) setItems(rows);
      } catch (err) {
        if (alive && !controller.signal.aborted)
          setError(getSmsApiError(err, "Gönderimler alınamadı."));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
      controller.abort();
    };
  }, [refreshKey]);

  return (
    <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      <div className="flex items-center justify-between gap-3 border-b border-slate-100 p-5">
        <div>
          <h2 className="font-bold text-slate-900">SMS gönderim geçmişi</h2>
          <p className="mt-1 text-xs text-slate-500">
            Son 50 kayıt · Onay, iptal ve hatırlatma mesajları · API kabulü
            teslimat değildir.
          </p>
        </div>
        <button
          type="button"
          onClick={load}
          disabled={loading}
          className="inline-flex items-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-sm text-slate-700 disabled:opacity-50"
        >
          <RefreshCw size={16} /> Yenile
        </button>
      </div>
      {error && (
        <div
          role="alert"
          className="m-5 flex items-center gap-2 rounded-lg bg-red-50 p-3 text-sm text-red-700"
        >
          <AlertCircle size={17} />
          {error}
        </div>
      )}
      {loading && (
        <div className="flex items-center justify-center gap-2 p-12 text-sm text-slate-500">
          <Loader2 className="animate-spin" size={19} /> Yükleniyor...
        </div>
      )}
      {!loading && !items.length && (
        <p className="p-12 text-center text-sm text-slate-500">
          Henüz SMS gönderim kaydı bulunmuyor.
        </p>
      )}
      {!loading && items.length > 0 && (
        <div className="overflow-x-auto">
          <table className="min-w-[850px] w-full text-left text-sm">
            <thead className="bg-slate-50 text-xs text-slate-500">
              <tr>
                <th className="p-4">Rezervasyon</th>
                <th className="p-4">Telefon</th>
                <th className="p-4">Durum</th>
                <th className="p-4">Oluşturulma</th>
                <th className="p-4">Netgsm Job ID</th>
                <th className="p-4">Hata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {items.map((i) => {
                const status = STATUS[i.durum] || [
                  i.durum || "Bilinmiyor",
                  "bg-slate-100 text-slate-600",
                ];
                return (
                  <tr key={i.id}>
                    <td className="p-4 font-semibold">#{i.rezervasyonId}</td>
                    <td className="p-4">•••• {i.telefonSon4 || "—"}</td>
                    <td className="p-4">
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${status[1]}`}
                      >
                        {status[0]}
                      </span>
                    </td>
                    <td className="p-4">{formatDate(i.olusturulmaUtc)}</td>
                    <td className="p-4 text-xs">{i.jobId || "—"}</td>
                    <td className="max-w-[250px] break-words p-4 text-xs text-red-600">
                      {i.hata || "—"}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}
