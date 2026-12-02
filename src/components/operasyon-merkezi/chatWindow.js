"use client";

import { useEffect, useLayoutEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Send,
  MessageSquareText,
  Check,
  CheckCheck,
  Clock3,
  AlertCircle,
  Loader2,
  ChevronUp,
} from "lucide-react";

import { CustomerAvatar, PlatformIcon } from "./conversationList";

function formatTime(date) {
  if (!date) return "";

  const value = new Date(date);

  if (Number.isNaN(value.getTime())) return "";

  return value.toLocaleTimeString("tr-TR", {
    hour: "2-digit",
    minute: "2-digit",
  });
}

function MessageStatus({ status }) {
  switch (status?.toLowerCase()) {
    case "read":
      return <CheckCheck size={15} className="text-sky-600" />;

    case "delivered":
      return <CheckCheck size={15} className="text-slate-400" />;

    case "sent":
    case "accepted":
      return <Check size={15} className="text-slate-400" />;

    case "failed":
      return <AlertCircle size={15} className="text-red-500" />;

    default:
      return <Clock3 size={13} className="text-slate-400" />;
  }
}

function MessageBubble({ message }) {
  const outbound = message.direction === "outbound";

  return (
    <div className={`flex ${outbound ? "justify-end" : "justify-start"}`}>
      <div
        className={`max-w-[85%] rounded-2xl px-4 py-2.5 shadow-sm sm:max-w-[75%] ${
          outbound
            ? "rounded-br-sm bg-emerald-100 text-slate-800"
            : "rounded-bl-sm bg-white text-slate-800"
        }`}
      >
        <p className="whitespace-pre-wrap break-words text-sm leading-relaxed">
          {message.text ||
            (message.type === "text"
              ? "Boş mesaj"
              : `[${message.type || "Medya"} mesajı]`)}
        </p>

        <div className="mt-1 flex items-center justify-end gap-1.5">
          <span className="text-[10px] text-slate-500">
            {formatTime(message.createdAt)}
          </span>

          {outbound && <MessageStatus status={message.status} />}
        </div>
      </div>
    </div>
  );
}

export default function ChatWindow({
  conversation,
  messages,
  loading,
  sending,
  onSend,
  onBack,
  hasMore,
  loadingMore,
  onLoadMore,
}) {
  const [draft, setDraft] = useState("");
  const [error, setError] = useState("");

  const scrollRef = useRef(null);

  // Eski mesaj yüklerken mevcut konumu koruyacağız.
  const pendingRestoreRef = useRef(null);
  const loadingOlderRef = useRef(false);

  // Otomatik kaydırma için takip alanları.
  const previousConversationRef = useRef(null);
  const previousLastMessageIdRef = useRef(null);
  const nearBottomRef = useRef(true);

  const draftConversationRef = useRef(null);

  useEffect(() => {
    if (draftConversationRef.current !== conversation?.id) {
      setDraft("");
      setError("");
      pendingRestoreRef.current = null;
      loadingOlderRef.current = false;
      nearBottomRef.current = true;
      draftConversationRef.current = conversation?.id;
    }
  }, [conversation?.id]);

  // DOM güncellendikten hemen sonra scroll'u düzelt.
  useLayoutEffect(() => {
    const element = scrollRef.current;
    const conversationId = conversation?.id;

    if (!conversationId) {
      previousConversationRef.current = null;
      previousLastMessageIdRef.current = null;
      return;
    }

    if (!element || loading || messages.length === 0) return;

    const lastMessageId = messages[messages.length - 1]?.id;
    const pending = pendingRestoreRef.current;

    if (pending && pending.conversationId === conversationId) {
      const heightDifference = element.scrollHeight - pending.scrollHeight;

      element.scrollTop = pending.scrollTop + Math.max(0, heightDifference);

      pendingRestoreRef.current = null;
      previousConversationRef.current = conversationId;
      previousLastMessageIdRef.current = lastMessageId;
      return;
    }

    // Yeni konuşma açıldığında son mesaja git.
    if (previousConversationRef.current !== conversationId) {
      element.scrollTop = element.scrollHeight;
      previousConversationRef.current = conversationId;
      previousLastMessageIdRef.current = lastMessageId;
      nearBottomRef.current = true;
      return;
    }

    // Yeni mesaj geldiğinde sadece kullanıcı alttaysa kaydır.
    if (
      previousLastMessageIdRef.current !== lastMessageId &&
      nearBottomRef.current
    ) {
      element.scrollTop = element.scrollHeight;
    }

    previousLastMessageIdRef.current = lastMessageId;
  }, [messages, conversation?.id, loading]);

  async function loadOlderMessages() {
    const element = scrollRef.current;

    if (
      !element ||
      !conversation ||
      !hasMore ||
      loadingMore ||
      loadingOlderRef.current
    ) {
      return;
    }

    loadingOlderRef.current = true;

    pendingRestoreRef.current = {
      conversationId: conversation.id,
      scrollHeight: element.scrollHeight,
      scrollTop: element.scrollTop,
    };

    try {
      await onLoadMore?.();
    } catch (err) {
      pendingRestoreRef.current = null;
      setError(err.message || "Eski mesajlar yüklenemedi.");
    } finally {
      loadingOlderRef.current = false;
    }
  }

  function handleScroll(event) {
    const element = event.currentTarget;

    const distanceToBottom =
      element.scrollHeight - element.scrollTop - element.clientHeight;

    nearBottomRef.current = distanceToBottom < 120;

    // İçerik kaydırılabiliyorsa ve üst sınıra yaklaşıldıysa
    // otomatik olarak eski mesajları getir.
    if (
      element.scrollTop < 100 &&
      element.scrollHeight > element.clientHeight + 20 &&
      hasMore &&
      !loadingMore
    ) {
      loadOlderMessages();
    }
  }

  async function handleSubmit(event) {
    event.preventDefault();

    if (!draft.trim() || sending || !conversation) return;

    setError("");
    if (
      conversation.platform === "instagram" &&
      new TextEncoder().encode(draft.trim()).length > 1000
    ) {
      setError("Instagram mesajı en fazla 1000 UTF-8 byte olabilir.");
      return;
    }

    try {
      await onSend(draft.trim());
      setDraft("");

      // Kullanıcı mesaj gönderince en alta git.
      nearBottomRef.current = true;
      scrollRef.current?.scrollTo({
        top: scrollRef.current.scrollHeight,
        behavior: "smooth",
      });
    } catch (err) {
      setError(err.message || "Mesaj gönderilemedi.");
    }
  }

  if (!conversation) {
    return (
      <div className="flex h-full flex-col items-center justify-center bg-slate-50 text-center">
        <div className="rounded-2xl bg-white p-5 shadow-sm">
          <MessageSquareText size={36} className="text-emerald-500" />
        </div>

        <h2 className="mt-4 text-lg font-semibold text-slate-800">
          Mesajlaşmaya başlayın
        </h2>

        <p className="mt-2 max-w-xs text-sm text-slate-500">
          Soldaki listeden bir müşteri seçerek konuşmayı görüntüleyin.
        </p>
      </div>
    );
  }

  return (
    <div className="flex h-full min-h-0 flex-col">
      {/* Sohbet başlığı */}
      <header className="flex shrink-0 items-center gap-3 border-b border-slate-200 bg-white px-4 py-3">
        <button
          type="button"
          onClick={onBack}
          className="rounded-lg p-2 text-slate-500 hover:bg-slate-100 lg:hidden"
          aria-label="Konuşmalara dön"
        >
          <ArrowLeft size={20} />
        </button>

        <CustomerAvatar
          name={conversation.customerName}
          platform={conversation.platform}
          avatarUrl={conversation.avatarUrl}
        />

        <div className="min-w-0">
          <h3 className="truncate text-sm font-semibold text-slate-900">
            {conversation.customerName}
          </h3>

          <div className="mt-0.5 flex items-center gap-1 text-xs text-slate-500">
            <PlatformIcon platform={conversation.platform} size={13} />

            <span>
              {conversation.platform === "whatsapp" ? "WhatsApp" : "Instagram"}
            </span>
          </div>
        </div>
      </header>

      {/* Mesaj geçmişi */}
      <div
        ref={scrollRef}
        onScroll={handleScroll}
        className="min-h-0 flex-1 overflow-y-auto bg-[#f5f6f8] px-4 py-5"
      >
        {loading && messages.length === 0 ? (
          <div className="flex justify-center py-10">
            <Loader2 size={24} className="animate-spin text-emerald-500" />
          </div>
        ) : messages.length === 0 ? (
          <p className="text-center text-sm text-slate-400">
            Bu konuşmada henüz mesaj yok.
          </p>
        ) : (
          <div className="mx-auto max-w-4xl space-y-3">
            {hasMore && (
              <button
                type="button"
                onClick={loadOlderMessages}
                disabled={loadingMore}
                className="mx-auto flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-xs font-medium text-emerald-700 hover:bg-emerald-50 disabled:opacity-60"
              >
                {loadingMore ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : (
                  <ChevronUp size={15} />
                )}

                {loadingMore
                  ? "Eski mesajlar yükleniyor..."
                  : "Daha eski mesajları yükle"}
              </button>
            )}

            {messages.map((message) => (
              <MessageBubble key={message.id} message={message} />
            ))}
          </div>
        )}
      </div>

      {/* Mesaj yazma alanı */}
      <div className="shrink-0 border-t border-slate-200 bg-white p-3">
        {error && (
          <p role="alert" className="mb-2 text-xs text-red-600">
            {error}
          </p>
        )}

        <form
          onSubmit={handleSubmit}
          className="mx-auto flex max-w-4xl items-end gap-3"
        >
          <textarea
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if (
                e.key === "Enter" &&
                !e.shiftKey &&
                !e.nativeEvent.isComposing
              ) {
                e.preventDefault();
                e.currentTarget.form?.requestSubmit();
              }
            }}
            placeholder="Mesajınızı yazın..."
            rows={2}
            maxLength={conversation.platform === "instagram" ? 1000 : 4096}
            disabled={sending}
            className="max-h-36 min-h-12 flex-1 resize-none rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-800 outline-none focus:border-emerald-500 disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={sending || !draft.trim()}
            className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl bg-emerald-600 text-white hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
            title="Mesajı gönder"
          >
            <Send size={19} />
          </button>
        </form>

        <p className="mt-2 text-center text-[11px] text-slate-400">
          Enter: Gönder · Shift + Enter: Yeni satır
        </p>
      </div>
    </div>
  );
}
