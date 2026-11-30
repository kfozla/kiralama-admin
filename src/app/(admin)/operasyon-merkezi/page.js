"use client";

import { useEffect, useMemo, useState } from "react";
import { Headset } from "lucide-react";
import { useQueryClient } from "@tanstack/react-query";

import { createOperationsConnection } from "@/app/lib/operationsSignalR";
import { sendConversationMessage } from "@/app/lib/operationsMessaging";

import {
  useWhatsAppConversations,
  useWhatsAppMessages,
} from "@/hooks/useOperationsWhatsApp";

import ConversationList from "@/components/operasyon-merkezi/conversationList";
import ChatWindow from "@/components/operasyon-merkezi/chatWindow";
import CustomerDetails from "@/components/operasyon-merkezi/customerDetails";

export default function OperationCenterPage() {
  const queryClient = useQueryClient();

  const [selected, setSelected] = useState(null);
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");
  const [sending, setSending] = useState(false);

  // Konuşma listesi
  const conversationsQuery = useWhatsAppConversations();

  const conversations = useMemo(() => {
    const pages = conversationsQuery.data?.pages ?? [];
    const unique = new Map();

    for (const page of pages) {
      for (const item of page.items) {
        unique.set(item.id, item);
      }
    }

    return [...unique.values()].sort((a, b) => {
      const timeA = new Date(a.lastMessageAt || 0).getTime();
      const timeB = new Date(b.lastMessageAt || 0).getTime();

      return (
        timeB - timeA || Number(b.conversationId) - Number(a.conversationId)
      );
    });
  }, [conversationsQuery.data]);

  // Seçili konuşmanın güncel bilgilerini kullan.
  // Liste refetch edilince müşteri detayları da güncellenir.
  const activeConversation =
    conversations.find((item) => item.id === selected?.id) ?? selected;

  // Seçili konuşmanın mesajları
  const messagesQuery = useWhatsAppMessages(activeConversation);

  const messages = useMemo(() => {
    const pages = messagesQuery.data?.pages ?? [];

    // API her sayfayı eski -> yeni sırada döndürür.
    // Önce eski sayfaları birleştiriyoruz.
    return [...pages].reverse().flatMap((page) => page.items);
  }, [messagesQuery.data]);

  function selectConversation(conversation) {
    setSelected(conversation);
  }

  function closeConversation() {
    setSelected(null);
  }

  async function refreshConversations() {
    await queryClient.invalidateQueries({
      queryKey: ["operations", "whatsapp", "conversations"],
    });
  }

  async function handleSend(text) {
    if (!activeConversation) {
      throw new Error("Önce bir konuşma seçin.");
    }

    if (sending) {
      throw new Error("Mesaj gönderimi devam ediyor.");
    }

    setSending(true);

    try {
      const result = await sendConversationMessage(activeConversation, text);

      await Promise.all([
        queryClient.invalidateQueries({
          queryKey: [
            "operations",
            "whatsapp",
            "messages",
            activeConversation.id,
          ],
        }),
        queryClient.invalidateQueries({
          queryKey: ["operations", "whatsapp", "conversations"],
        }),
      ]);

      return result;
    } finally {
      setSending(false);
    }
  }

  // SignalR bağlantısı
  useEffect(() => {
    let disposed = false;
    let retryTimer = null;
    let startPromise = null;

    function refreshInbox() {
      if (disposed) return;

      // Backend şimdilik sadece WhatsAppChanged
      // gönderiyor, conversationId göndermiyor.
      // Bu nedenle açık sorguları güncelliyoruz.
      queryClient.invalidateQueries({
        queryKey: ["operations", "whatsapp"],
      });
    }

    const connection = createOperationsConnection({
      onWhatsAppChanged: refreshInbox,
      onReconnected: refreshInbox,
      onStatusChanged: (status) => {
        if (!disposed) {
          setRealtimeStatus(status);
        }
      },
    });

    async function connect() {
      if (disposed) return;

      setRealtimeStatus("connecting");

      try {
        startPromise = connection.start();
        await startPromise;

        if (disposed) return;

        setRealtimeStatus("connected");
        refreshInbox();
      } catch (error) {
        if (disposed) return;

        console.error("SignalR bağlantı hatası:", error);
        setRealtimeStatus("disconnected");

        retryTimer = setTimeout(connect, 10000);
      } finally {
        startPromise = null;
      }
    }

    // React Strict Mode cleanup uyumluluğu
    const startupTimer = setTimeout(connect, 0);

    function onVisibilityChange() {
      if (document.visibilityState === "visible") {
        refreshInbox();
      }
    }

    document.addEventListener("visibilitychange", onVisibilityChange);

    return () => {
      disposed = true;

      clearTimeout(startupTimer);
      clearTimeout(retryTimer);

      document.removeEventListener("visibilitychange", onVisibilityChange);

      const pendingStart = startPromise;

      async function cleanup() {
        if (pendingStart) {
          try {
            await pendingStart;
          } catch {
            // Connection start başarısız olabilir.
          }
        }

        await connection.stop();
      }

      cleanup().catch(console.error);
    };
  }, [queryClient]);

  // API hata mesajları
  const apiError =
    conversationsQuery.error?.message ||
    (activeConversation && messagesQuery.error?.message) ||
    "";

  return (
    <div className="flex h-[calc(100dvh-100px)] min-h-[480px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Başlık */}
      <div className="flex shrink-0 items-center justify-between border-b border-slate-200 px-5 py-4">
        <div className="flex items-center gap-3">
          <div className="rounded-xl bg-emerald-50 p-2.5 text-emerald-600">
            <Headset size={22} />
          </div>

          <div>
            <h1 className="text-lg font-bold text-slate-900">
              Operasyon Merkezi
            </h1>

            <p className="text-xs text-slate-500">
              Müşteri mesajlarınızı tek yerden yönetin
            </p>
          </div>
        </div>

        <div className="hidden items-center gap-2 rounded-full bg-slate-50 px-3 py-2 text-xs text-slate-600 sm:flex">
          <span
            className={`h-2 w-2 rounded-full ${
              realtimeStatus === "connected"
                ? "bg-emerald-500"
                : realtimeStatus === "reconnecting"
                  ? "bg-amber-500"
                  : "bg-red-500"
            }`}
          />

          {realtimeStatus === "connected"
            ? "Canlı bağlantı"
            : realtimeStatus === "reconnecting"
              ? "Yeniden bağlanıyor..."
              : realtimeStatus === "connecting"
                ? "Bağlanıyor..."
                : "Bağlantı kesildi"}
        </div>
      </div>

      {/* Hata */}
      {apiError && (
        <div
          role="alert"
          className="shrink-0 border-b border-red-100 bg-red-50 px-5 py-2 text-xs text-red-700"
        >
          {apiError}
        </div>
      )}

      {/* Üç sütun */}
      <div className="flex min-h-0 flex-1">
        {/* Konuşmalar */}
        <div
          className={`w-full shrink-0 border-r border-slate-200 lg:w-[320px] xl:w-[350px] ${
            activeConversation ? "hidden lg:block" : "block"
          }`}
        >
          <ConversationList
            conversations={conversations}
            selectedId={activeConversation?.id}
            onSelect={selectConversation}
            onRefresh={refreshConversations}
            loading={conversationsQuery.isPending}
            refreshing={conversationsQuery.isFetching}
            hasMore={!!conversationsQuery.hasNextPage}
            loadingMore={conversationsQuery.isFetchingNextPage}
            onLoadMore={() => conversationsQuery.fetchNextPage()}
          />
        </div>

        {/* Sohbet */}
        <main
          className={`min-w-0 flex-1 ${
            activeConversation ? "block" : "hidden lg:block"
          }`}
        >
          <ChatWindow
            conversation={activeConversation}
            messages={messages}
            loading={!!activeConversation && messagesQuery.isPending}
            sending={sending}
            onSend={handleSend}
            onBack={closeConversation}
            hasMore={!!messagesQuery.hasNextPage}
            loadingMore={messagesQuery.isFetchingNextPage}
            onLoadMore={() => messagesQuery.fetchNextPage()}
          />
        </main>

        {/* Müşteri detayları */}
        <div className="hidden w-[270px] shrink-0 border-l border-slate-200 2xl:block">
          <CustomerDetails conversation={activeConversation} />
        </div>
      </div>
    </div>
  );
}
