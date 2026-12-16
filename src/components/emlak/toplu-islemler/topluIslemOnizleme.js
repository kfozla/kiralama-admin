"use client";

import { primaryClass } from "./topluFiyatForm";

const labels = {
  EmlakSahibiId: "Emlak sahibi",
  BolgeId: "Bölge",
  EmlakTipi: "Emlak tipi",
  Açıklama: "Açıklama",
  GenelBilgiler: "Genel bilgiler",
  Kapasite: "Kapasite",
  YatakOdasıSayısı: "Yatak odası",
  BanyoSayısı: "Banyo",
  KomisyonOrani: "Komisyon",
  Latitude: "Latitude",
  Longitude: "Longitude",
  GirisSaati: "Giriş saati",
  CikisSaati: "Çıkış saati",
  HasarDepozitosu: "Hasar depozitosu",
  TemizlikUcreti: "Temizlik ücreti",
  MinimumKonaklamaSuresi: "Minimum konaklama",
  MinimumKonaklamaTemizlik: "Minimum konaklama temizlik",
  OtoparkSayisi: "Otopark",
  Yayinda: "Yayın durumu",
  OzellikIds: "Özellikler",
  OneCikanOzellikIds: "Öne çıkan özellikler",
  HavuzBilgileri: "Havuzlar",
};

function Periods({ periods }) {
  return periods?.length ? (
    periods.map((period, index) => (
      <p key={index} className="whitespace-nowrap text-xs">
        {period.baslangicTarihi} – {period.bitisTarihi}:{" "}
        {Number(period.gecelikFiyat).toLocaleString("tr-TR")} ₺
      </p>
    ))
  ) : (
    <span className="text-slate-400">Fiyat yok</span>
  );
}

function display(value) {
  if (value == null) return "—";
  if (typeof value === "boolean") return value ? "Evet" : "Hayır";
  if (Array.isArray(value)) return `${value.length} kayıt`;
  if (typeof value === "object") return JSON.stringify(value);
  return String(value);
}

export default function TopluIslemOnizleme({
  tur,
  preview,
  busy,
  onBack,
  onApply,
}) {
  const conflicts = preview.cakismalar ?? [];
  const suitable = preview.uygun ?? [];
  const isDiscount = tur === "takvim" && preview.islem === "indirim";
  const fields = Object.entries(preview.plan?.fields ?? {});
  return (
    <div className="space-y-4">
      <h3 className="text-lg font-bold text-slate-900">İşlem önizlemesi</h3>
      {tur === "fiyat" && (
        <div className="max-h-[60vh] overflow-auto rounded-xl border border-slate-200">
          <table className="w-full text-left text-sm">
            <thead className="bg-slate-50">
              <tr>
                <th className="p-3">Villa</th>
                <th className="p-3">Eski dönemler</th>
                <th className="p-3">Yeni dönemler</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {preview.villalar?.map((villa) => (
                <tr key={villa.emlakId}>
                  <td className="p-3 font-semibold">{villa.emlakAdi}</td>
                  <td className="p-3">
                    <Periods periods={villa.eski} />
                  </td>
                  <td className="p-3 text-blue-700">
                    <Periods periods={villa.yeni} />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {tur === "duzenle" && (
        <div className="space-y-3">
          <p className="text-sm text-slate-600">
            {preview.plan?.villalar?.length ?? 0} villa · {fields.length} alan
            güncellenecek.
          </p>
          <div className="max-h-60 overflow-auto rounded-xl border divide-y">
            {fields.map(([key, value]) => (
              <div key={key} className="grid grid-cols-2 gap-3 p-3 text-sm">
                <strong>{labels[key] || key}</strong>
                <span className="break-all">{display(value)}</span>
              </div>
            ))}
          </div>
          <div className="max-h-40 overflow-auto rounded-xl bg-slate-50 p-3 text-sm">
            {preview.plan?.villalar?.map((villa) => (
              <p key={villa.id}>
                {villa.emlakAdı ?? villa.emlakAdi ?? `#${villa.id}`}
              </p>
            ))}
          </div>
        </div>
      )}
      {tur === "takvim" && (
        <div className="space-y-3">
          <p className="rounded-xl bg-blue-50 p-3 text-sm font-semibold text-blue-700">
            {isDiscount
              ? `%${preview.indirimYuzdesi} takvim indirimi`
              : "Takvim blokesi"}
          </p>
          <div className="grid grid-cols-3 gap-3">
            {[
              ["Seçili", preview.villalar?.length ?? 0],
              ["Uygun", suitable.length],
              ["Çakışan", new Set(conflicts.map((x) => x.emlakId)).size],
            ].map(([label, count]) => (
              <div key={label} className="rounded-xl bg-slate-50 p-4">
                <p className="text-xs text-slate-500">{label}</p>
                <p className="text-2xl font-bold">{count}</p>
              </div>
            ))}
          </div>
          {conflicts.length > 0 && (
            <div className="max-h-64 overflow-auto rounded-xl border border-red-200 divide-y divide-red-100">
              {conflicts.map((x, i) => (
                <div key={i} className="p-3 text-sm">
                  <strong>{x.emlakAdi}</strong>
                  <p className="text-red-600">
                    {x.neden} · {x.baslangic} – {x.bitis} (hariç)
                  </p>
                </div>
              ))}
            </div>
          )}
          {!suitable.length && (
            <p className="text-sm text-red-600">Uygun villa bulunamadı.</p>
          )}
        </div>
      )}
      <p className="text-xs text-slate-500">
        Onaydan önce backend verileri yeniden kontrol eder. Değişiklik varsa
        yeniden önizleme gerekir.
      </p>
      <div className="flex flex-wrap justify-end gap-3">
        <button
          type="button"
          disabled={busy}
          onClick={onBack}
          className="rounded-xl border border-slate-200 px-4 py-3 text-sm"
        >
          {tur === "takvim" && conflicts.length ? "Vazgeç" : "Düzenlemeye dön"}
        </button>
        <button
          type="button"
          disabled={busy || (tur === "takvim" && !suitable.length)}
          className={primaryClass}
          onClick={() => onApply(tur === "takvim" && conflicts.length > 0)}
        >
          {busy
            ? "İşleniyor..."
            : tur === "takvim" && conflicts.length
              ? isDiscount
                ? `Atla ve ${suitable.length} villaya indirim ekle`
                : `Atla ve ${suitable.length} villayı bloke et`
              : "Onayla ve Uygula"}
        </button>
      </div>
    </div>
  );
}
