"use client";

import { useRef, useState } from "react";
import { Layers, Banknote, Pencil, CalendarDays, X } from "lucide-react";
import TopluEmlakListesi from "@/components/emlak/toplu-islemler/topluEmlakListesi";
import TopluFiyatForm from "@/components/emlak/toplu-islemler/topluFiyatForm";
import TopluDuzenlemeForm from "@/components/emlak/toplu-islemler/topluDuzenlemeForm";
import TopluTakvimForm from "@/components/emlak/toplu-islemler/topluTakvimForm";
import TopluIslemOnizleme from "@/components/emlak/toplu-islemler/topluIslemOnizleme";
import {
  previewTopluIslem,
  applyTopluIslem,
  getTopluIslemError,
} from "@/app/services/emlakTopluIslem.service";

const operations = [
  { id: "fiyat", title: "Toplu Fiyatlandırma", icon: Banknote },
  { id: "duzenle", title: "Toplu Emlak Düzenleme", icon: Pencil },
  { id: "takvim", title: "Toplu Takvim Yönetimi", icon: CalendarDays },
];

export default function TopluIslemlerPage() {
  const [selectedIds, setSelectedIds] = useState([]);
  const [tur, setTur] = useState(null);
  const [request, setRequest] = useState(null);
  const [preview, setPreview] = useState(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");
  const [refresh, setRefresh] = useState(0);
  const lock = useRef(false);
  const operation = operations.find((item) => item.id === tur);

  function changeSelection(ids) {
    if (ids.length > 500) {
      setError("En fazla 500 villa seçebilirsiniz.");
      return;
    }
    setSelectedIds(ids);
    setError("");
  }

  function openOperation(id) {
    setTur(id);
    setError("");
    setSuccess("");
    setPreview(null);
    setRequest(null);
  }

  function closeOperation() {
    if (lock.current) return;
    setTur(null);
    setPreview(null);
    setRequest(null);
    setError("");
  }

  async function handlePreview(values) {
    if (lock.current) return;
    lock.current = true;
    setBusy(true);
    setError("");
    setPreview(null);
    const payload = { ...values, emlakIds: [...selectedIds] };
    try {
      const result = await previewTopluIslem(tur, payload);
      if (!result.onizlemeToken) throw new Error("Önizleme tokenı bulunamadı.");
      setRequest(payload);
      setPreview(result);
    } catch (err) {
      setError(getTopluIslemError(err));
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  async function handleApply(skipConflicts) {
    if (lock.current || !preview || !request) return;
    lock.current = true;
    setBusy(true);
    setError("");
    const payload = { ...request, onizlemeToken: preview.onizlemeToken };
    if (tur === "takvim") payload.cakisanlariAtla = skipConflicts;
    try {
      const result = await applyTopluIslem(tur, payload);
      if (tur === "takvim") {
        const message =
          request.islem === "indirim"
            ? `${result.eklenen} villaya indirim eklendi, ${result.atlanan} villa atlandı.`
            : `${result.eklenen} villa bloke edildi, ${result.atlanan} villa atlandı.`;
        setSuccess(message);
      } else {
        setSuccess(`${result.guncellenen} villa güncellendi.`);
      }
      setTur(null);
      setPreview(null);
      setRequest(null);
      setRefresh((value) => value + 1);
    } catch (err) {
      setPreview(null);
      setError(
        err.response
          ? getTopluIslemError(err)
          : "İşlemin sonucu doğrulanamadı. Tekrar uygulamadan önce mevcut kayıtları kontrol edin.",
      );
    } finally {
      lock.current = false;
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      <header>
        <h1 className="flex items-center gap-3 text-2xl font-bold text-slate-900">
          <Layers className="text-blue-600" />
          Toplu İşlemler
        </h1>
        <p className="mt-2 text-sm text-slate-500">
          Villaları seçin ve toplu değişiklik uygulayın.
        </p>
      </header>
      {success && (
        <div
          role="status"
          className="rounded-xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-700"
        >
          {success}
        </div>
      )}
      {!tur && error && (
        <p
          role="alert"
          className="rounded-xl bg-red-50 p-4 text-sm text-red-700"
        >
          {error}
        </p>
      )}
      <TopluEmlakListesi
        selectedIds={selectedIds}
        onChange={changeSelection}
        disabled={Boolean(tur)}
        refresh={refresh}
      />
      <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
        <div className="mb-4 flex items-center justify-between">
          <strong>{selectedIds.length} villa seçildi</strong>
          <button
            type="button"
            disabled={Boolean(tur)}
            onClick={() => changeSelection([])}
            className="text-sm text-blue-600 disabled:opacity-40"
          >
            Seçimi temizle
          </button>
        </div>
        <div className="grid gap-3 sm:grid-cols-3">
          {operations.map(({ id, title, icon: Icon }) => (
            <button
              type="button"
              key={id}
              disabled={!selectedIds.length || Boolean(tur)}
              onClick={() => openOperation(id)}
              className="flex items-center gap-3 rounded-xl border border-slate-200 p-4 text-left font-semibold text-slate-700 hover:border-blue-400 hover:bg-blue-50 disabled:opacity-40"
            >
              <Icon size={22} className="text-blue-600" />
              {title}
            </button>
          ))}
        </div>
      </section>
      {operation && (
        <div
          className="fixed inset-0 z-[100] flex items-center justify-center bg-slate-950/50 p-3"
          role="dialog"
          aria-modal="true"
          aria-label={operation.title}
        >
          <div className="flex max-h-[92vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-100 p-5">
              <div>
                <h2 className="text-lg font-bold">{operation.title}</h2>
                <p className="text-sm text-slate-500">
                  {selectedIds.length} villa seçildi
                </p>
              </div>
              <button
                type="button"
                aria-label="Kapat"
                disabled={busy}
                onClick={closeOperation}
                className="rounded-lg p-2 hover:bg-slate-100 disabled:opacity-40"
              >
                <X />
              </button>
            </div>
            <div className="overflow-y-auto p-5">
              {error && tur !== "takvim" && (
                <p
                  role="alert"
                  className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-700"
                >
                  {error}
                </p>
              )}
              <div hidden={Boolean(preview)}>
                {tur === "fiyat" && (
                  <TopluFiyatForm onPreview={handlePreview} busy={busy} />
                )}
                {tur === "duzenle" && (
                  <TopluDuzenlemeForm onPreview={handlePreview} busy={busy} />
                )}
                {tur === "takvim" && (
                  <TopluTakvimForm
                    onPreview={handlePreview}
                    busy={busy}
                    error={error}
                    onClearError={() => setError("")}
                  />
                )}
              </div>
              {preview && (
                <TopluIslemOnizleme
                  tur={tur}
                  preview={preview}
                  busy={busy}
                  onBack={() => {
                    setPreview(null);
                    setError("");
                  }}
                  onApply={handleApply}
                />
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
