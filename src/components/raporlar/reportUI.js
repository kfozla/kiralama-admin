"use client";

import { useMemo, useState } from "react";
import {
  ChevronDown,
  ChevronUp,
  Search,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import { money, number, percent, dateTR } from "./reportUtils";

export const inputClass =
  "w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-blue-500 focus:ring-2 focus:ring-blue-100";
export const primaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl bg-blue-600 px-4 py-2 text-sm font-semibold text-white hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50";
export const secondaryButton =
  "inline-flex min-h-10 items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-semibold text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50";
export const panelClass =
  "rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5";

export function Section({ title, description, children, right }) {
  return (
    <section className={panelClass}>
      <div className="mb-4 flex flex-wrap items-start justify-between gap-3">
        <div>
          <h3 className="font-bold text-slate-900">{title}</h3>
          {description && (
            <p className="mt-1 text-xs leading-5 text-slate-500">
              {description}
            </p>
          )}
        </div>
        {right}
      </div>
      {children}
    </section>
  );
}

export function Stat({ title, value, hint, icon: Icon, danger, color }) {
  return (
    <div className="rounded-2xl border border-slate-200 bg-white p-4 shadow-sm sm:p-5">
      <div className="flex items-start justify-between gap-2">
        <p className="text-xs font-medium text-slate-500">{title}</p>
        {Icon && (
          <Icon
            size={19}
            className={danger ? "text-rose-600" : color || "text-blue-600"}
          />
        )}
      </div>
      <p
        className={`mt-3 break-words text-xl font-bold tracking-tight sm:text-2xl ${danger ? "text-rose-600" : "text-slate-900"}`}
      >
        {value}
      </p>
      {hint && <p className="mt-2 text-xs text-slate-500">{hint}</p>}
    </div>
  );
}

export function DataTable({
  columns,
  rows = [],
  empty = "Bu rapor için kayıt bulunamadı.",
  pageSize = 12,
}) {
  const [query, setQuery] = useState("");
  const [sort, setSort] = useState(null);
  const [desc, setDesc] = useState(true);
  const [page, setPage] = useState(1);
  const visible = useMemo(() => {
    const filtered = rows.filter(
      (row) =>
        !query ||
        columns.some((col) =>
          String(row[col.key] ?? "")
            .toLocaleLowerCase("tr")
            .includes(query.toLocaleLowerCase("tr")),
        ),
    );
    if (!sort) return filtered;
    const column = columns.find((c) => c.key === sort);
    return [...filtered].sort((a, b) => {
      const av = a[sort],
        bv = b[sort];
      const comparison =
        column?.type === "money" ||
        column?.type === "number" ||
        column?.type === "percent"
          ? Number(av ?? 0) - Number(bv ?? 0)
          : String(av ?? "").localeCompare(String(bv ?? ""), "tr");
      return desc ? -comparison : comparison;
    });
  }, [rows, query, sort, desc, columns]);
  const maxPage = Math.max(1, Math.ceil(visible.length / pageSize));
  const actualPage = Math.min(page, maxPage);
  function format(value, type) {
    if (type === "money") return money(value);
    if (type === "number") return number(value, 2);
    if (type === "percent") return percent(value);
    if (type === "date") return dateTR(value);
    return value == null || value === "" ? "—" : String(value);
  }
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="relative w-full sm:w-72">
          <Search
            className="absolute left-3 top-2.5 text-slate-400"
            size={17}
          />
          <input
            aria-label="Tabloda ara"
            className={`${inputClass} pl-10`}
            placeholder="Tabloda ara..."
            value={query}
            onChange={(e) => {
              setQuery(e.target.value);
              setPage(1);
            }}
          />
        </div>
        <span className="text-xs text-slate-500">{visible.length} kayıt</span>
      </div>
      <div className="overflow-x-auto rounded-xl border border-slate-200">
        <table className="min-w-full whitespace-nowrap text-left text-xs sm:text-sm">
          <thead className="bg-slate-50 text-slate-600">
            <tr>
              {columns.map((c) => (
                <th
                  key={c.key}
                  className={`px-3 py-3 font-semibold ${c.align === "right" ? "text-right" : ""}`}
                >
                  <button
                    className="inline-flex items-center gap-1 hover:text-blue-700"
                    onClick={() => {
                      if (sort === c.key) setDesc(!desc);
                      else {
                        setSort(c.key);
                        setDesc(true);
                      }
                      setPage(1);
                    }}
                  >
                    {c.label}
                    {sort === c.key ? (
                      desc ? (
                        <ChevronDown size={13} />
                      ) : (
                        <ChevronUp size={13} />
                      )
                    ) : null}
                  </button>
                </th>
              ))}
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100 text-slate-700">
            {visible
              .slice((actualPage - 1) * pageSize, actualPage * pageSize)
              .map((row, i) => (
                <tr
                  className="hover:bg-slate-50"
                  key={`${row.id ?? row.emlakId ?? row.rezervasyonId ?? "r"}-${i}`}
                >
                  {columns.map((c) => (
                    <td
                      className={`px-3 py-3 ${c.align === "right" ? "text-right tabular-nums" : ""}`}
                      key={c.key}
                    >
                      {c.render ? c.render(row) : format(row[c.key], c.type)}
                    </td>
                  ))}
                </tr>
              ))}
            {visible.length === 0 && (
              <tr>
                <td
                  colSpan={columns.length}
                  className="px-4 py-10 text-center text-slate-400"
                >
                  {empty}
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
      {maxPage > 1 && (
        <div className="flex items-center justify-end gap-3 text-xs text-slate-500">
          <span>
            {actualPage} / {maxPage}
          </span>
          <button
            aria-label="Önceki sayfa"
            className={secondaryButton}
            disabled={actualPage === 1}
            onClick={() => setPage((x) => x - 1)}
          >
            <ChevronLeft size={16} />
          </button>
          <button
            aria-label="Sonraki sayfa"
            className={secondaryButton}
            disabled={actualPage === maxPage}
            onClick={() => setPage((x) => x + 1)}
          >
            <ChevronRight size={16} />
          </button>
        </div>
      )}
    </div>
  );
}
