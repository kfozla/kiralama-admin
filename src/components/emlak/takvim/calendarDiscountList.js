"use client";

import { useState } from "react";
import { Trash2 } from "lucide-react";
import { addDays, formatCalendarDate } from "@/utils/emlakCalendar";

export default function CalendarDiscountList({
  discounts,
  deleting,
  onDelete,
}) {
  const [expanded, setExpanded] = useState(false);
  return (
    <section className="rounded-xl border border-emerald-100 bg-white p-4">
      <button
        type="button"
        onClick={() => setExpanded((v) => !v)}
        className="flex w-full justify-between gap-2 text-left text-sm font-semibold text-emerald-800"
      >
        Takvim indirimleri ({discounts.length}){" "}
        <span>{expanded ? "Gizle" : "Göster"}</span>
      </button>
      {expanded && (
        <div className="mt-4 space-y-2">
          {discounts.length === 0 ? (
            <p className="text-sm text-slate-500">Henüz indirim yok.</p>
          ) : (
            discounts.map((d) => (
              <div
                key={d.id}
                className="flex items-center justify-between gap-3 rounded-lg bg-emerald-50 p-3"
              >
                <span className="text-sm text-slate-700">
                  {formatCalendarDate(d.baslangicTarihi)} –{" "}
                  {formatCalendarDate(addDays(d.bitisTarihi, -1))}{" "}
                  <strong>%{d.indirimYuzdesi}</strong>
                </span>
                <button
                  type="button"
                  disabled={deleting}
                  onClick={() => onDelete(d)}
                  className="rounded-lg p-2 text-red-600 hover:bg-red-100 disabled:opacity-50"
                  aria-label="İndirimi sil"
                >
                  <Trash2 size={17} />
                </button>
              </div>
            ))
          )}
        </div>
      )}
    </section>
  );
}
