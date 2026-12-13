"use client";

import { useEffect } from "react";
import { X, Trash2, Percent, AlertTriangle, Loader2 } from "lucide-react";
import { formatCalendarDate, addDays } from "@/utils/emlakCalendar";

export default function DeleteDiscountModal({
  discount,
  deleting,
  error,
  onClose,
  onConfirm,
}) {
  useEffect(() => {
    if (!discount) return;
    const onKey = (e) => {
      if (e.key === "Escape" && !deleting) onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [discount, deleting, onClose]);

  if (!discount) return null;

  return (
    <div className="fixed inset-0 z-[300] flex items-center justify-center p-4">
      <div
        className="absolute inset-0 bg-slate-950/50 backdrop-blur-[3px]"
        onClick={() => !deleting && onClose()}
      />
      <div
        role="alertdialog"
        aria-modal="true"
        aria-labelledby="discount-delete-title"
        className="relative z-10 w-full max-w-[440px] rounded-2xl border border-slate-100 bg-white p-6 shadow-2xl"
      >
        <div className="flex items-start justify-between">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl bg-red-50 text-red-600">
            <Trash2 size={25} />
          </div>
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            aria-label="Kapat"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-100 disabled:opacity-50"
          >
            <X size={20} />
          </button>
        </div>
        <h2
          id="discount-delete-title"
          className="mt-5 text-xl font-bold text-slate-900"
        >
          İndirim Kaydını Kaldır
        </h2>
        <p className="mt-2 text-sm leading-6 text-slate-500">
          Bu tarih aralığındaki indirimi kaldırmak istiyor musunuz?
        </p>
        <div className="mt-5 space-y-3 rounded-xl bg-slate-50 p-4 text-sm">
          <div className="flex items-center gap-2 font-semibold text-emerald-700">
            <Percent size={16} /> %{discount.indirimYuzdesi} indirim
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Başlangıç</span>
            <strong>{formatCalendarDate(discount.baslangicTarihi)}</strong>
          </div>
          <div className="flex justify-between gap-2">
            <span className="text-slate-500">Son indirimli gece</span>
            <strong>
              {formatCalendarDate(addDays(discount.bitisTarihi, -1))}
            </strong>
          </div>
        </div>
        <div className="mt-4 flex items-start gap-2 rounded-xl bg-amber-50 p-3 text-xs text-amber-800">
          <AlertTriangle size={17} className="shrink-0" />
          <span>
            İndirim kaldırıldığında takvimde normal gecelik fiyatlar yeniden
            gösterilir. Mevcut rezervasyonların kayıtlı tutarları değişmez.
          </span>
        </div>
        {error && (
          <p
            role="alert"
            className="mt-4 rounded-xl bg-red-50 p-3 text-sm text-red-700"
          >
            {error}
          </p>
        )}
        <div className="mt-6 grid grid-cols-2 gap-3">
          <button
            type="button"
            disabled={deleting}
            onClick={onClose}
            className="h-11 rounded-xl border border-slate-200 text-sm font-semibold text-slate-700"
          >
            Vazgeç
          </button>
          <button
            type="button"
            disabled={deleting}
            onClick={onConfirm}
            className="flex h-11 items-center justify-center gap-2 rounded-xl bg-red-600 px-4 text-sm font-semibold text-white disabled:opacity-50"
          >
            {deleting ? (
              <Loader2 size={17} className="animate-spin" />
            ) : (
              <Trash2 size={17} />
            )}{" "}
            {deleting ? "Siliniyor..." : "İndirimi Sil"}
          </button>
        </div>
      </div>
    </div>
  );
}
