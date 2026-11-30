"use client";

import { useMemo, useState } from "react";
import { Search, Inbox, RefreshCw, Loader2 } from "lucide-react";
import { FaWhatsapp, FaInstagram } from "react-icons/fa6";

const FILTERS = [
  { id: "all", label: "Tümü" },
  { id: "whatsapp", label: "WhatsApp" },
  { id: "instagram", label: "Instagram" },
];

export function PlatformIcon({ platform, size = 15 }) {
  return platform === "instagram" ? (
    <FaInstagram size={size} />
  ) : (
    <FaWhatsapp size={size} />
  );
}

export function CustomerAvatar({ name, platform, avatarUrl, size = "md" }) {
  const dimensions = size === "lg" ? "h-14 w-14" : "h-11 w-11";

  const initials = (name || "?")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((word) => word[0]?.toUpperCase() || "")
    .join("");

  return (
    <div className="relative shrink-0">
      <div
        className={`${dimensions} flex items-center justify-center overflow-hidden rounded-full bg-slate-100 text-sm font-semibold text-slate-600`}
      >
        {avatarUrl ? (
          <img
            src={avatarUrl}
            alt={name || "Müşteri"}
            className="h-full w-full object-cover"
          />
        ) : (
          initials
        )}
      </div>

      <div
        className={`absolute -bottom-0.5 -right-0.5 flex h-5 w-5 items-center justify-center rounded-full border-2 border-white text-white ${
          platform === "instagram" ? "bg-pink-600" : "bg-emerald-500"
        }`}
      >
        <PlatformIcon platform={platform} size={12} />
      </div>
    </div>
  );
}

function formatListTime(date) {
  if (!date) return "";

  const value = new Date(date);
  if (Number.isNaN(value.getTime())) return "";

  return value.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

export default function ConversationList({
  conversations,
  selectedId,
  onSelect,
  onRefresh,
  loading,
  refreshing,
  hasMore,
  loadingMore,
  onLoadMore,
}) {
  const [filter, setFilter] = useState("all");
  const [search, setSearch] = useState("");

  const filtered = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr-TR");

    return conversations.filter((item) => {
      if (filter !== "all" && item.platform !== filter) {
        return false;
      }

      if (!query) return true;

      return [item.customerName, item.customerId, item.lastMessage].some(
        (value) =>
          String(value || "")
            .toLocaleLowerCase("tr-TR")
            .includes(query),
      );
    });
  }, [conversations, filter, search]);

  function handleScroll(event) {
    if (!hasMore || loadingMore || loading) return;

    const element = event.currentTarget;

    const distanceToBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight;

    if (distanceToBottom < 120) {
      onLoadMore?.();
    }
  }

  return (
    <div className="flex h-full min-h-0 flex-col bg-white">
      <div className="border-b border-slate-100 p-5">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-lg font-bold text-slate-900">Mesajlar</h2>

            <p className="mt-0.5 text-xs text-slate-500">
              {conversations.length} konuşma yüklendi
            </p>
          </div>

          <button
            type="button"
            onClick={onRefresh}
            disabled={refreshing}
            title="Konuşmaları yenile"
            className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 disabled:opacity-50"
          >
            <RefreshCw size={18} className={refreshing ? "animate-spin" : ""} />
          </button>
        </div>

        <div className="relative mt-4">
          <Search
            size={17}
            className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400"
          />

          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Yüklenen konuşmalarda ara..."
            className="w-full rounded-xl border border-slate-200 bg-slate-50 py-2.5 pl-10 pr-3 text-sm text-slate-800 outline-none focus:border-emerald-500"
          />
        </div>

        <div className="mt-4 flex gap-1 rounded-xl bg-slate-100 p-1">
          {FILTERS.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => setFilter(item.id)}
              className={`flex-1 rounded-lg px-2 py-2 text-xs font-medium transition ${
                filter === item.id
                  ? "bg-white text-slate-900 shadow-sm"
                  : "text-slate-500 hover:text-slate-900"
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      <div
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto p-2"
      >
        {loading ? (
          <div className="flex justify-center py-12">
            <Loader2 size={24} className="animate-spin text-emerald-500" />
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center px-5 py-14 text-center">
            <Inbox size={28} className="text-slate-300" />

            <p className="mt-3 text-sm font-medium text-slate-600">
              Konuşma bulunamadı
            </p>

            <p className="mt-1 text-xs text-slate-400">
              {filter === "instagram"
                ? "Instagram entegrasyonu henüz aktif değil."
                : "Yüklenen konuşmalarda eşleşme bulunamadı."}
            </p>
          </div>
        ) : (
          filtered.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onSelect(item)}
              className={`mb-1 flex w-full items-center gap-3 rounded-xl p-3 text-left transition ${
                selectedId === item.id ? "bg-emerald-50" : "hover:bg-slate-50"
              }`}
            >
              <CustomerAvatar
                name={item.customerName}
                platform={item.platform}
                avatarUrl={item.avatarUrl}
              />

              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-slate-800">
                    {item.customerName}
                  </span>

                  <span className="shrink-0 text-[10px] text-slate-400">
                    {formatListTime(item.lastMessageAt)}
                  </span>
                </div>

                <div className="mt-1 flex items-center justify-between gap-2">
                  <p className="truncate text-xs text-slate-500">
                    {item.lastMessage || "Henüz metin mesajı yok"}
                  </p>

                  {item.unreadCount > 0 && (
                    <span className="flex h-5 min-w-5 items-center justify-center rounded-full bg-emerald-500 px-1 text-[10px] font-bold text-white">
                      {item.unreadCount}
                    </span>
                  )}
                </div>
              </div>
            </button>
          ))
        )}

        {hasMore && !loading && (
          <button
            type="button"
            onClick={onLoadMore}
            disabled={loadingMore}
            className="my-3 flex w-full items-center justify-center gap-2 rounded-lg py-3 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
          >
            {loadingMore ? (
              <>
                <Loader2 size={15} className="animate-spin" />
                Yükleniyor...
              </>
            ) : (
              "Daha fazla konuşma yükle"
            )}
          </button>
        )}
      </div>
    </div>
  );
}
