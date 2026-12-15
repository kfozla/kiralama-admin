"use client";

const sample = {
  "{Musteri}": "Ahmet Yılmaz",
  "{Villa}": "Villa Akdeniz",
  "{Giris}": "10.07.2027",
  "{Cikis}": "17.07.2027",
  "{RezervasyonNo}": "1542",
};

export const SMS_TOKENS = Object.keys(sample);
export const SMS_DEFAULTS = {
  onayMesajSablonu:
    "Sayin {Musteri}, {Villa} rezervasyonunuz onaylanmistir. Giris: {Giris}, Cikis: {Cikis}. Rezervasyon: {RezervasyonNo}.",
  iptalMesajSablonu:
    "Sayin {Musteri}, {Villa} icin {Giris} - {Cikis} tarihli #{RezervasyonNo} rezervasyonunuz iptal edilmistir.",
  girisMesajSablonu:
    "Sayin {Musteri}, {Villa} giris tarihiniz {Giris}. Rezervasyon: {RezervasyonNo}.",
  cikisMesajSablonu:
    "Sayin {Musteri}, {Villa} cikis tarihiniz {Cikis}. Rezervasyon: {RezervasyonNo}.",
};

export function renderSmsPreview(template) {
  return String(template ?? "").replace(
    /\{(?:Musteri|Villa|Giris|Cikis|RezervasyonNo)\}/g,
    (token) => sample[token] ?? token,
  );
}

export default function SmsPreview({
  template,
  title = "Müşteriye gidecek örnek SMS",
}) {
  const preview = renderSmsPreview(template);
  return (
    <section className="rounded-2xl border border-slate-200 bg-slate-50 p-5">
      <h3 className="text-sm font-bold text-slate-800">{title}</h3>
      <div className="mt-4 max-w-[460px] whitespace-pre-wrap break-words rounded-2xl rounded-tl-sm border border-emerald-100 bg-white p-4 text-sm leading-6 text-slate-700 shadow-sm">
        {preview || "Mesaj metni girilmedi."}
      </div>
      <p className="mt-3 text-xs leading-5 text-slate-500">
        Önizleme örnek rezervasyon bilgileriyle hazırlanır. Türkçe karakterler
        ve uzun mesajlar SMS parça maliyetini artırabilir.
      </p>
    </section>
  );
}
