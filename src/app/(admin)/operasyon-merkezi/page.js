"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Headset, MessageSquareMore, Wifi } from "lucide-react";
import { createOperationsConnection } from "@/app/lib/operationsSignalR";

import ConversationList from "@/components/operasyon-merkezi/conversationList";
import ChatWindow from "@/components/operasyon-merkezi/chatWindow";
import CustomerDetails from "@/components/operasyon-merkezi/customerDetails";

import {
  getUnifiedConversations,
  getConversationMessages,
  sendConversationMessage,
} from "@/app/lib/operationsMessaging";

export default function OperationCenterPage() {
  const [conversations, setConversations] = useState([]);
  const [selected, setSelected] = useState(null);
  const [messages, setMessages] = useState([]);
  const [realtimeStatus, setRealtimeStatus] = useState("connecting");

  const [loading, setLoading] = useState(true);
  const [messagesLoading, setMessagesLoading] = useState(false);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  // Aktif konuşmayı polling callback'lerinde güncel tutuyoruz.
  const selectedRef = useRef(null);
  const messagesRequestRef = useRef(0);

  const loadConversations = useCallback(async (silent = false) => {
    if (!silent) setLoading(true);

    try {
      const data = await getUnifiedConversations();
      setConversations(data);

      setSelected((current) => {
        if (!current) return null;

        const updated = data.find((item) => item.id === current.id);
        return updated || null;
      });

      setError("");
    } catch (err) {
      if (!silent) {
        setError(err.message || "Konuşmalar yüklenemedi.");
      }
    } finally {
      if (!silent) setLoading(false);
    }
  }, []);

  const loadMessages = useCallback(async (conversation, silent = false) => {
    if (!conversation) return;

    const requestId = ++messagesRequestRef.current;

    if (!silent) setMessagesLoading(true);

    try {
      const data = await getConversationMessages(conversation);

      // Kullanıcı başka konuşmaya geçmişse eski yanıtı gösterme.
      if (
        requestId === messagesRequestRef.current &&
        selectedRef.current?.id === conversation.id
      ) {
        setMessages(data);
      }
    } catch (err) {
      if (!silent) {
        setError(err.message || "Mesajlar yüklenemedi.");
      }
    } finally {
      if (requestId === messagesRequestRef.current && !silent) {
        setMessagesLoading(false);
      }
    }
  }, []);

  function selectConversation(conversation) {
    selectedRef.current = conversation;
    messagesRequestRef.current++;

    setSelected(conversation);
    setMessages([]);
    setError("");

    loadMessages(conversation);
  }

  function closeConversation() {
    selectedRef.current = null;
    messagesRequestRef.current++;

    setSelected(null);
    setMessages([]);
  }

  async function handleSend(text) {
    const conversation = selectedRef.current;

    if (!conversation) {
      throw new Error("Önce bir konuşma seçin.");
    }

    setSending(true);

    try {
      const result = await sendConversationMessage(conversation, text);

      await loadMessages(conversation, true);
      await loadConversations(true);

      return result;
    } finally {
      setSending(false);
    }
  }

  // İlk yükleme
  useEffect(() => {
    loadConversations();
  }, [loadConversations]);

  useEffect(() => {
    let disposed = false;
    let retryTimer = null;
    let startPromise = null;

    function refreshInbox() {
      if (disposed) return;

      loadConversations(true);

      const active = selectedRef.current;

      if (active) {
        loadMessages(active, true);
      }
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
        // Başlatma işleminin tamamlanmasını takip ediyoruz.
        startPromise = connection.start();

        await startPromise;

        if (disposed) return;

        setRealtimeStatus("connected");
        console.log("SignalR bağlantısı başarılı");

        refreshInbox();
      } catch (error) {
        if (disposed) return;

        console.error("SignalR bağlantı hatası:", error);
        setRealtimeStatus("disconnected");

        // İlk bağlantı başarısızsa yeniden dene.
        retryTimer = setTimeout(connect, 10000);
      } finally {
        startPromise = null;
      }
    }

    // Geliştirme ortamında effect cleanup'a
    // başlamadan hemen önce fırsat tanır.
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

      // Negotiation sürerken stop çağırmak yerine
      // start işleminin sonuçlanmasını bekle.
      const pendingStart = startPromise;

      async function cleanup() {
        if (pendingStart) {
          try {
            await pendingStart;
          } catch {
            // Başlatma zaten başarısız olmuş olabilir.
          }
        }

        await connection.stop();
      }

      cleanup().catch(console.error);
    };
  }, [loadConversations, loadMessages]);

  return (
    <div className="flex h-[calc(100dvh-100px)] min-h-[480px] flex-col overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
      {/* Üst başlık */}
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

        <div className="hidden items-center gap-2 rounded-full bg-slate-50 px-3 py-2 text-xs text-slate-500 sm:flex">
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
      </div>

      {/* API hata alanı */}
      {error && (
        <div
          role="alert"
          className="shrink-0 border-b border-red-100 bg-red-50 px-5 py-2 text-xs text-red-700"
        >
          {error}
        </div>
      )}

      {/* Üç sütun */}
      <div className="flex min-h-0 flex-1">
        {/* Sol: Konuşma listesi */}
        <div
          className={`w-full shrink-0 border-r border-slate-200 lg:w-[320px] xl:w-[350px] ${
            selected ? "hidden lg:block" : "block"
          }`}
        >
          <ConversationList
            conversations={conversations}
            selectedId={selected?.id}
            onSelect={selectConversation}
            onRefresh={() => loadConversations()}
            loading={loading}
          />
        </div>

        {/* Orta: Mesajlar */}
        <main
          className={`min-w-0 flex-1 ${selected ? "block" : "hidden lg:block"}`}
        >
          <ChatWindow
            conversation={selected}
            messages={messages}
            loading={messagesLoading}
            sending={sending}
            onSend={handleSend}
            onBack={closeConversation}
          />
        </main>

        {/* Sağ: Müşteri detayları */}
        <div className="hidden w-[270px] shrink-0 border-l border-slate-200 2xl:block">
          <CustomerDetails conversation={selected} />
        </div>
      </div>
    </div>
  );
}
