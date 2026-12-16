"use client";

import {
  AlertCircle,
  Building2,
  ImageOff,
  MapPinOff,
  UserRoundX,
  Wallet,
  FileText,
  Users,
} from "lucide-react";

const checks = [
  { key: "sahibiEksik", label: "Ev sahibi eksik", Icon: UserRoundX },
  { key: "bolgesiEksik", label: "Bölge eksik", Icon: MapPinOff },
  { key: "konumuEksik", label: "Koordinat eksik", Icon: MapPinOff },
  { key: "aciklamasiEksik", label: "Açıklama eksik", Icon: FileText },
  { key: "kapasitesiEksik", label: "Kapasite/oda eksik", Icon: Users },
  { key: "fotografEksik", label: "Fotoğraf eksik", Icon: ImageOff },
  { key: "fiyatEksik", label: "Fiyat eksik", Icon: Wallet },
];

export default function PortfoySaglik({ data, loading, error, onRefresh }) {
  const percent = Math.max(
    0,
    Math.min(100, Number(data?.genelSaglikYuzdesi ?? 0)),
  );
  return (
    <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">
            Genel Portföy Sağlığı
          </h2>
          <p className="mt-1 text-xs text-slate-500">
            Tüm villaların birleşik değerlendirmesi; villa başına sağlık puanı
            hesaplanmaz.
          </p>
        </div>
        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 disabled:opacity-50"
        >
          Yenile
        </button>
      </div>
      {error && (
        <p
          role="alert"
          className="mt-4 flex items-center gap-2 text-sm text-red-600"
        >
          <AlertCircle size={16} />
          {error}
        </p>
      )}
      {loading && !data ? (
        <p className="mt-5 text-sm text-slate-500">
          Portföy sağlığı yükleniyor...
        </p>
      ) : data ? (
        <>
          <div className="mt-6 flex flex-wrap items-end gap-5">
            <div>
              <span className="text-4xl font-extrabold tracking-tight text-slate-900">
                %{percent.toLocaleString("tr-TR")}
              </span>
              <p className="mt-1 text-xs text-slate-500">Genel sağlık oranı</p>
            </div>
            <div className="flex items-center gap-2 rounded-xl bg-blue-50 px-4 py-3 text-sm text-blue-800">
              <Building2 size={18} />
              <strong>{data.toplamVilla ?? 0}</strong> villa
            </div>
            <div className="rounded-xl bg-emerald-50 px-4 py-3 text-sm text-emerald-800">
              <strong>{data.eksiksizTemelBilgiliVilla ?? 0}</strong> temel
              bilgisi tam
            </div>
          </div>
          <div
            role="progressbar"
            aria-label="Portföy sağlığı"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={percent}
            className="mt-4 h-2.5 overflow-hidden rounded-full bg-slate-100"
          >
            <div
              className="h-full rounded-full bg-blue-600 transition-all"
              style={{ width: `${percent}%` }}
            />
          </div>
          <div className="mt-5 grid grid-cols-2 gap-3 md:grid-cols-4 xl:grid-cols-7">
            {checks.map(({ key, label, Icon }) => (
              <div
                key={key}
                className="rounded-xl border border-slate-100 bg-slate-50 p-3"
              >
                <Icon size={17} className="text-slate-400" />
                <p className="mt-3 text-xl font-bold text-slate-900">
                  {data[key] ?? 0}
                </p>
                <p className="mt-1 text-xs text-slate-500">{label}</p>
              </div>
            ))}
          </div>
        </>
      ) : null}
    </section>
  );
}
