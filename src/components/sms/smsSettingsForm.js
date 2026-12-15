"use client";

import { useEffect, useRef, useState } from "react";
import {
  CheckCircle2,
  Clock3,
  Loader2,
  Save,
  ShieldAlert,
  Info,
} from "lucide-react";
import { updateSmsAyarlari, getSmsApiError } from "@/app/services/sms.service";
import SmsPreview, { SMS_DEFAULTS, SMS_TOKENS } from "./smsPreview";

const EMPTY = {
  aktif: false,
  onayOtomatikGonder: false,
  onayMesajSablonu: SMS_DEFAULTS.onayMesajSablonu,
  iptalOtomatikGonder: false,
  iptalMesajSablonu: SMS_DEFAULTS.iptalMesajSablonu,
  girisHatirlatmaAktif: false,
  girisHatirlatmaGunOnce: 1,
  girisHatirlatmaSaat: "10:00",
  girisMesajSablonu: SMS_DEFAULTS.girisMesajSablonu,
  cikisHatirlatmaAktif: false,
  cikisHatirlatmaGunOnce: 1,
  cikisHatirlatmaSaat: "10:00",
  cikisMesajSablonu: SMS_DEFAULTS.cikisMesajSablonu,
};
const cards = [
  {
    key: "onay",
    title: "Rezervasyon onayı",
    subtitle: "Rezervasyon ilk kez onaylandığında",
    enabled: "onayOtomatikGonder",
    template: "onayMesajSablonu",
  },
  {
    key: "iptal",
    title: "Rezervasyon iptali",
    subtitle: "Rezervasyon iptal edildiğinde",
    enabled: "iptalOtomatikGonder",
    template: "iptalMesajSablonu",
  },
  {
    key: "giris",
    title: "Giriş hatırlatması",
    subtitle: "Giriş tarihinden önce otomatik SMS",
    enabled: "girisHatirlatmaAktif",
    days: "girisHatirlatmaGunOnce",
    time: "girisHatirlatmaSaat",
    template: "girisMesajSablonu",
  },
  {
    key: "cikis",
    title: "Çıkış hatırlatması",
    subtitle: "Çıkış tarihinden önce otomatik SMS",
    enabled: "cikisHatirlatmaAktif",
    days: "cikisHatirlatmaGunOnce",
    time: "cikisHatirlatmaSaat",
    template: "cikisMesajSablonu",
  },
];
const validTime = (value) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

export default function SmsSettingsForm({ settings, onSaved }) {
  const [form, setForm] = useState(EMPTY);
  const [activeTab, setActiveTab] = useState("onay");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const textarea = useRef(null);

  useEffect(() => {
    if (!settings) return;
    setForm(
      Object.fromEntries(
        Object.entries(EMPTY).map(([key, fallback]) => [
          key,
          settings[key] ?? fallback,
        ]),
      ),
    );
  }, [settings]);

  const set = (name, value) => {
    setNotice("");
    setError("");
    setForm((prev) => ({ ...prev, [name]: value }));
  };
  const current = cards.find((card) => card.key === activeTab) ?? cards[0];
  const currentText = form[current.template] ?? "";
  const insertToken = (token) => {
    const el = textarea.current;
    const start = el?.selectionStart ?? currentText.length;
    const end = el?.selectionEnd ?? start;
    set(
      current.template,
      currentText.slice(0, start) + token + currentText.slice(end),
    );
    requestAnimationFrame(() => {
      if (el) {
        el.focus();
        el.setSelectionRange(start + token.length, start + token.length);
      }
    });
  };

  const save = async (event) => {
    event.preventDefault();
    setError("");
    setNotice("");
    if (
      cards.some(
        (card) =>
          !form[card.template]?.trim() || form[card.template].length > 1800,
      )
    ) {
      setError("Dört SMS şablonunun her biri 1–1800 karakter olmalıdır.");
      return;
    }
    if (
      ["girisHatirlatmaGunOnce", "cikisHatirlatmaGunOnce"].some(
        (key) =>
          !Number.isInteger(Number(form[key])) ||
          Number(form[key]) < 0 ||
          Number(form[key]) > 30,
      )
    ) {
      setError("Hatırlatma günleri 0–30 arasında tam sayı olmalıdır.");
      return;
    }
    if (
      !validTime(form.girisHatirlatmaSaat) ||
      !validTime(form.cikisHatirlatmaSaat)
    ) {
      setError(
        "Hatırlatma saatleri 00:00–23:59 arasında HH:mm biçiminde olmalıdır.",
      );
      return;
    }
    setSaving(true);
    try {
      const result = await updateSmsAyarlari(form);
      onSaved?.(result);
      setNotice("SMS ayarları kaydedildi.");
    } catch (err) {
      setError(getSmsApiError(err, "SMS ayarları kaydedilemedi."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={save} className="space-y-5">
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h2 className="text-base font-bold text-slate-900">
          Genel gönderim ayarı
        </h2>
        <p className="mt-1 text-sm text-slate-500">
          SMS genel anahtarı kapalıyken manuel ve otomatik SMS gönderilmez.
        </p>
        <label className="mt-5 flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
          <input
            type="checkbox"
            checked={form.aktif}
            onChange={(e) => set("aktif", e.target.checked)}
            className="mt-1 size-4 accent-blue-600"
          />
          <span>
            <span className="block text-sm font-semibold text-slate-900">
              SMS sistemi aktif
            </span>
            <span className="mt-1 block text-xs text-slate-500">
              Tüm SMS türlerinin ana kontrolü.
            </span>
          </span>
        </label>
      </section>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
        <div className="border-b border-slate-100 p-5 sm:p-6">
          <h2 className="text-base font-bold text-slate-900">
            Otomasyonlar ve mesaj şablonları
          </h2>
          <p className="mt-1 text-sm text-slate-500">
            Her bildirim türünün ayarını ve şablonunu ayrı düzenle. Kaydet tüm
            sekmelerin verilerini kaydeder.
          </p>
        </div>
        <div className="flex flex-wrap gap-2 border-b border-slate-100 px-5 py-3">
          {cards.map((card) => (
            <button
              key={card.key}
              type="button"
              onClick={() => setActiveTab(card.key)}
              className={`rounded-xl px-3 py-2 text-sm font-semibold ${activeTab === card.key ? "bg-blue-600 text-white" : "bg-slate-50 text-slate-600 hover:bg-slate-100"}`}
            >
              {card.title}
            </button>
          ))}
        </div>
        <div className="space-y-5 p-5 sm:p-6">
          <div>
            <h3 className="font-bold text-slate-900">{current.title}</h3>
            <p className="mt-1 text-sm text-slate-500">{current.subtitle}</p>
          </div>
          <label className="flex cursor-pointer items-start gap-3 rounded-xl border border-slate-200 p-4">
            <input
              type="checkbox"
              checked={Boolean(form[current.enabled])}
              onChange={(e) => set(current.enabled, e.target.checked)}
              className="mt-1 size-4 accent-blue-600"
            />
            <span>
              <span className="block text-sm font-semibold text-slate-900">
                {current.days
                  ? "Otomatik hatırlatma aktif"
                  : "Varsayılan olarak SMS gönder"}
              </span>
              <span className="mt-1 block text-xs leading-5 text-slate-500">
                {current.days
                  ? "Yalnızca onaylı rezervasyonlara seçilen gün ve saatte gönderilir."
                  : "Onay/iptal modalında SMS tercihi ayrıca değiştirilebilir."}
              </span>
            </span>
          </label>
          {current.days && (
            <div className="grid gap-4 sm:grid-cols-2">
              <label className="block text-sm font-semibold text-slate-700">
                Kaç gün önce?
                <input
                  type="number"
                  min={0}
                  max={30}
                  step={1}
                  value={form[current.days]}
                  onChange={(e) => set(current.days, e.target.value)}
                  className="mt-2 block h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-blue-500"
                />
                <span className="mt-1 block text-xs font-normal text-slate-500">
                  0 = giriş/çıkış günü, 1 = bir gün önce
                </span>
              </label>
              <label className="block text-sm font-semibold text-slate-700">
                Gönderim saati (Türkiye)
                <input
                  type="time"
                  step={60}
                  value={form[current.time]}
                  onChange={(e) => set(current.time, e.target.value)}
                  className="mt-2 block h-11 w-full rounded-xl border border-slate-200 px-3 outline-none focus:border-blue-500"
                />
                <span className="mt-1 flex items-center gap-1 text-xs font-normal text-slate-500">
                  <Clock3 size={12} /> Yerel saat, Europe/Istanbul
                </span>
              </label>
            </div>
          )}
          <div>
            <label
              htmlFor="sms-template"
              className="text-sm font-bold text-slate-900"
            >
              Mesaj şablonu
            </label>
            <p className="mt-1 text-xs text-slate-500">
              Değişken eklemek için butona tıkla. Mesajlar backend tarafından
              gerçek rezervasyon verileriyle doldurulur.
            </p>
            <div className="mt-3 flex flex-wrap gap-2">
              {SMS_TOKENS.map((token) => (
                <button
                  type="button"
                  key={token}
                  onClick={() => insertToken(token)}
                  className="rounded-lg border border-blue-100 bg-blue-50 px-2.5 py-1.5 text-xs font-semibold text-blue-700 hover:bg-blue-100"
                >
                  {token}
                </button>
              ))}
            </div>
            <textarea
              id="sms-template"
              key={current.template}
              ref={textarea}
              rows={5}
              maxLength={1800}
              value={currentText}
              onChange={(e) => set(current.template, e.target.value)}
              className="mt-4 w-full rounded-xl border border-slate-200 p-4 text-sm text-slate-800 outline-none focus:border-blue-500"
            />
            <p className="mt-1 text-right text-xs text-slate-500">
              {currentText.length} / 1800 karakter
            </p>
          </div>
          <SmsPreview
            template={currentText}
            title={`${current.title} — SMS önizlemesi`}
          />
        </div>
      </section>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <p className="flex max-w-xl items-start gap-2 text-xs leading-5 text-slate-500">
          <Info size={16} className="mt-0.5 shrink-0" />
          Hatırlatmalar canlı rezervasyon tarihlerini kullanır. İptal edilen
          rezervasyona hatırlatma gönderilmemesi backend worker tarafından
          kontrol edilir. "API kabul etti" gerçek teslimat anlamına gelmez.
        </p>
        <div className="flex flex-col items-end gap-2">
          {error && (
            <p
              role="alert"
              className="flex items-center gap-2 text-sm text-red-700"
            >
              <ShieldAlert size={16} />
              {error}
            </p>
          )}
          {notice && (
            <p
              role="status"
              className="flex items-center gap-2 text-sm text-emerald-700"
            >
              <CheckCircle2 size={16} />
              {notice}
            </p>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex h-11 items-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
          >
            {saving ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Save size={17} />
            )}{" "}
            Kaydet
          </button>
        </div>
      </div>
    </form>
  );
}
