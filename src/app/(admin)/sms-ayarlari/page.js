"use client";

import { useEffect, useState } from "react";
import {
  AlertCircle,
  Loader2,
  MessageSquareText,
  ShieldCheck,
} from "lucide-react";
import { getSmsAyarlari, getSmsApiError } from "@/app/services/sms.service";
import SmsSettingsForm from "@/components/sms/smsSettingsForm";
import SmsHistory from "@/components/sms/smsHistory";

export default function SmsAyarlariPage() {
  const [settings, setSettings] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [tab, setTab] = useState("settings");
  useEffect(() => {
    const controller = new AbortController();
    let alive = true;
    (async () => {
      try {
        const data = await getSmsAyarlari(controller.signal);
        if (alive) setSettings(data);
      } catch (err) {
        if (alive && !controller.signal.aborted)
          setError(getSmsApiError(err, "SMS ayarları yüklenemedi."));
      } finally {
        if (alive) setLoading(false);
      }
    })();
    return () => {
      alive = false;
      controller.abort();
    };
  }, []);

  return (
    <div className="space-y-6">
      <header className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">
            Otomatik Bilgilendirme · SMS Ayarları
          </h1>
          <p className="mt-2 text-sm text-slate-500">
            Rezervasyon onay, iptal ve giriş/çıkış hatırlatma SMS'lerini
            yönetin.
          </p>
        </div>
        <div className="flex size-12 items-center justify-center rounded-2xl bg-blue-50 text-blue-600">
          <MessageSquareText size={25} />
        </div>
      </header>
      {settings && (
        <div className="flex flex-wrap items-center gap-2 rounded-2xl border border-slate-200 bg-white p-4 text-sm text-slate-600">
          <ShieldCheck size={17} className="text-blue-600" />
          <span>
            Ortam:{" "}
            <strong className="uppercase">
              {settings.ortam || "bilinmiyor"}
            </strong>
          </span>
          <span className="text-slate-300">·</span>
          <span>
            Başlık: <strong>{settings.sender || "Tanımsız"}</strong>
          </span>
          <span className="text-slate-300">·</span>
          <span>
            Sistem: <strong>{settings.aktif ? "Aktif" : "Kapalı"}</strong>
          </span>
        </div>
      )}
      <nav
        aria-label="SMS ayarları sekmeleri"
        className="flex gap-2 border-b border-slate-200"
      >
        <button
          type="button"
          onClick={() => setTab("settings")}
          className={`px-4 py-3 text-sm font-semibold ${tab === "settings" ? "border-b-2 border-blue-600 text-blue-700" : "text-slate-500"}`}
        >
          SMS Ayarları
        </button>
        <button
          type="button"
          onClick={() => setTab("history")}
          className={`px-4 py-3 text-sm font-semibold ${tab === "history" ? "border-b-2 border-blue-600 text-blue-700" : "text-slate-500"}`}
        >
          Gönderim Geçmişi
        </button>
      </nav>
      {loading && (
        <div className="flex items-center justify-center gap-2 rounded-xl bg-white p-10 text-slate-500">
          <Loader2 className="animate-spin" /> Yükleniyor...
        </div>
      )}
      {!loading && error && (
        <div
          role="alert"
          className="flex items-center gap-2 rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          <AlertCircle size={18} />
          {error}
        </div>
      )}
      {!loading && !error && tab === "settings" && (
        <SmsSettingsForm settings={settings} onSaved={setSettings} />
      )}
      {!loading && !error && tab === "history" && <SmsHistory />}
      <p className="text-xs leading-5 text-slate-500">
        İlk sürüm yalnızca rezervasyon onay SMS'lerini destekler. İptal, ödeme
        ve giriş/çıkış hatırlatmaları henüz backend'de bulunmuyor. Sandbox
        modunda gerçek SMS gönderilmez.
      </p>
    </div>
  );
}
