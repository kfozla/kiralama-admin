"use client";

import { useCallback, useEffect, useState } from "react";
import {
  CalendarSync,
  Link2,
  Plus,
  RefreshCw,
  Trash2,
  Loader2,
  AlertCircle,
  CheckCircle2,
  Clock3,
} from "lucide-react";
import {
  getEmlakIcalBaglantilari,
  createEmlakIcalBaglanti,
  syncEmlakIcalBaglanti,
  deleteEmlakIcalBaglanti,
} from "@/app/services/emlakIcal.service";

function getErrorMessage(error) {
  const data = error?.response?.data;
  if (typeof data === "string") return data;
  return data?.message || data?.title || error?.message || "İşlem başarısız.";
}

function formatDate(value) {
  if (!value) return "Henüz senkronize edilmedi";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Tarih okunamadı";
  return date.toLocaleString("tr-TR", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "Europe/Istanbul",
  });
}

export default function EmlakIcalPanel({ emlakId, onCalendarChanged }) {
  const [connections, setConnections] = useState([]);
  const [loading, setLoading] = useState(true);
  const [workingId, setWorkingId] = useState(null);
  const [adding, setAdding] = useState(false);
  const [name, setName] = useState("");
  const [url, setUrl] = useState("");
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");

  const loadConnections = useCallback(async () => {
    if (!emlakId) return;
    try {
      const data = await getEmlakIcalBaglantilari(emlakId);
      setConnections(Array.isArray(data) ? data : []);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [emlakId]);

  useEffect(() => {
    setLoading(true);
    setError("");
    loadConnections();
  }, [loadConnections]);

  const handleAdd = async (event) => {
    event.preventDefault();
    if (!name.trim() || !url.trim() || adding || workingId !== null) return;
    setAdding(true);
    setError("");
    setNotice("");
    try {
      const connection = await createEmlakIcalBaglanti({
        emlakId: Number(emlakId),
        ad: name.trim(),
        icalUrl: url.trim(),
      });
      setName("");
      setUrl("");
      await loadConnections();
      try {
        const result = await syncEmlakIcalBaglanti(connection.id);
        setNotice(
          `Bağlantı eklendi. ${result.eklenen ?? 0} yeni, ${result.guncellenen ?? 0} güncellenen bloke.`,
        );
        onCalendarChanged?.();
      } catch (syncError) {
        setError(
          "Bağlantı kaydedildi fakat ilk senkronizasyon başarısız: " +
            getErrorMessage(syncError),
        );
      }
      await loadConnections();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setAdding(false);
    }
  };

  const handleSync = async (connection) => {
    if (workingId !== null || adding) return;
    setWorkingId(connection.id);
    setError("");
    setNotice("");
    try {
      const result = await syncEmlakIcalBaglanti(connection.id);
      setNotice(
        result.atlandi
          ? "Daha yeni bir senkronizasyon tamamlanmış."
          : `${connection.ad}: ${result.eklenen ?? 0} yeni, ${result.guncellenen ?? 0} güncellenen, ${result.silinen ?? 0} silinen bloke.${result.silmeDogrulamasiBekleniyor ? " Silme işlemi ikinci doğrulamayı bekliyor." : ""}`,
      );
      onCalendarChanged?.();
      await loadConnections();
    } catch (err) {
      setError(getErrorMessage(err));
      await loadConnections();
    } finally {
      setWorkingId(null);
    }
  };

  const handleDelete = async (connection) => {
    if (workingId !== null || adding) return;
    if (
      !window.confirm(
        `"${connection.ad}" bağlantısını kaldırmak istiyor musunuz?\n\nBu kaynağa ait iCal blokeleri de silinir. Manuel ve rezervasyon blokeleri korunur.`,
      )
    )
      return;
    setWorkingId(connection.id);
    setError("");
    setNotice("");
    try {
      await deleteEmlakIcalBaglanti(connection.id);
      await loadConnections();
      onCalendarChanged?.();
      setNotice("iCal bağlantısı ve ona ait blokeler kaldırıldı.");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setWorkingId(null);
    }
  };

  return (
    <div className="space-y-5">
      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <div className="mb-5 flex items-start gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-violet-50 text-violet-600">
            <CalendarSync size={22} />
          </div>
          <div>
            <h2 className="text-lg font-bold text-slate-900">
              iCal Entegrasyonları
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Villa sahibinin takvim bağlantısını ekleyerek dolu tarihleri
              otomatik senkronize edin.
            </p>
          </div>
        </div>

        {error && (
          <div
            role="alert"
            className="mb-4 flex items-start gap-2 rounded-xl border border-red-200 bg-red-50 p-3 text-sm text-red-700"
          >
            <AlertCircle size={17} className="mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}
        {notice && (
          <div
            role="status"
            className="mb-4 flex items-start gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-sm text-emerald-700"
          >
            <CheckCircle2 size={17} className="mt-0.5 shrink-0" />
            <span>{notice}</span>
          </div>
        )}

        <form onSubmit={handleAdd} className="space-y-4">
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label
                htmlFor="ical-name"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                Bağlantı adı
              </label>
              <input
                id="ical-name"
                type="text"
                value={name}
                maxLength={100}
                onChange={(event) => setName(event.target.value)}
                placeholder="Örn: Villa Sahibinin Takvimi"
                required
                className="h-11 w-full rounded-xl border border-slate-200 bg-white px-4 text-sm outline-none focus:border-blue-500"
              />
            </div>
            <div>
              <label
                htmlFor="ical-url"
                className="mb-1.5 block text-sm font-semibold text-slate-700"
              >
                iCal bağlantısı
              </label>
              <div className="relative">
                <Link2
                  size={17}
                  className="absolute left-3 top-3.5 text-slate-400"
                />
                <input
                  id="ical-url"
                  type="url"
                  value={url}
                  maxLength={2048}
                  onChange={(event) => setUrl(event.target.value)}
                  placeholder="https://.../calendar.ics"
                  required
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white pl-10 pr-4 text-sm outline-none focus:border-blue-500"
                />
              </div>
            </div>
          </div>
          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-xs text-slate-500">
              Bağlantılar sunucu tarafından belirlenen aralıklarla kontrol
              edilir.
            </p>
            <button
              type="submit"
              disabled={adding || workingId !== null}
              className="inline-flex h-11 items-center justify-center gap-2 rounded-xl bg-blue-600 px-5 text-sm font-semibold text-white hover:bg-blue-700 disabled:opacity-50"
            >
              {adding ? (
                <Loader2 size={17} className="animate-spin" />
              ) : (
                <Plus size={17} />
              )}
              Bağlantı Ekle
            </button>
          </div>
        </form>
      </div>

      <div className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
        <h3 className="mb-4 font-bold text-slate-900">
          Kayıtlı Takvim Bağlantıları
        </h3>
        {loading ? (
          <div className="flex items-center gap-2 py-5 text-sm text-slate-500">
            <Loader2 size={18} className="animate-spin" /> Bağlantılar
            yükleniyor...
          </div>
        ) : connections.length === 0 ? (
          <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
            Henüz iCal bağlantısı eklenmemiş.
          </div>
        ) : (
          <div className="space-y-3">
            {connections.map((connection) => {
              const working = workingId === connection.id;
              return (
                <div
                  key={connection.id}
                  className="rounded-xl border border-slate-200 p-4"
                >
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-slate-800">
                          {connection.ad}
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${connection.aktif ? "bg-emerald-50 text-emerald-700" : "bg-slate-100 text-slate-500"}`}
                        >
                          {connection.aktif ? "Aktif" : "Pasif"}
                        </span>
                      </div>
                      <p className="mt-2 flex items-center gap-1.5 text-xs text-slate-500">
                        <Clock3 size={13} /> Son başarılı senkronizasyon:{" "}
                        {formatDate(connection.sonBasariliSenkronizasyonUtc)}
                      </p>
                      {connection.sonHata && (
                        <p className="mt-2 text-xs text-red-600">
                          Son hata: {connection.sonHata}
                        </p>
                      )}
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSync(connection)}
                        disabled={workingId !== null || adding}
                        className="inline-flex h-9 items-center gap-2 rounded-lg border border-slate-200 px-3 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                      >
                        <RefreshCw
                          size={15}
                          className={working ? "animate-spin" : ""}
                        />
                        Senkronize Et
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDelete(connection)}
                        disabled={workingId !== null || adding}
                        title="Bağlantıyı kaldır"
                        className="flex h-9 w-9 items-center justify-center rounded-lg border border-red-100 text-red-600 hover:bg-red-50 disabled:opacity-50"
                      >
                        <Trash2 size={16} />
                      </button>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );
}
