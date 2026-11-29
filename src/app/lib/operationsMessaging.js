import apiClient from "./apiClient";

// Backend tarihleri UTC döndürüyor.
// Saat dilimi bilgisi yoksa Z ekleyerek doğru yorumlanmasını sağlıyoruz.
function normalizeUtc(value) {
  if (!value) return null;

  if (/Z$|[+-]\d{2}:\d{2}$/.test(value)) {
    return value;
  }

  return `${value}Z`;
}

// ----------------------------------------------------
// WHATSAPP - CONVERSATIONS
// ----------------------------------------------------

export async function getWhatsAppConversations() {
  const response = await apiClient.get("/whatsapp/conversations");

  return response.data.map((item) => ({
    id: `whatsapp:${item.id}`,
    conversationId: item.id,
    platform: "whatsapp",

    customerName:
      item.customerName || item.customerWaId || "Bilinmeyen müşteri",

    customerId: item.customerWaId,
    accountId: item.whatsAppAccountId,

    lastMessage: item.lastMessage || "",
    lastMessageAt: normalizeUtc(item.lastMessageAtUtc),

    // Backend'de henüz okunmamış mesaj takibi yok.
    unreadCount: 0,

    avatarUrl: null,
  }));
}

// ----------------------------------------------------
// MESSAGES - GET
// ----------------------------------------------------

export async function getConversationMessages(conversation) {
  if (conversation.platform === "whatsapp") {
    const response = await apiClient.get(
      `/whatsapp/conversations/${conversation.conversationId}/messages`,
    );

    return response.data.map((item) => ({
      id: item.id,
      metaMessageId: item.metaMessageId,

      direction: item.direction?.toLowerCase(),
      type: item.type,
      text: item.text,

      status: item.deliveryStatus,
      createdAt: normalizeUtc(item.sentAtUtc),
    }));
  }

  // Instagram henüz entegre edilmedi.
  return [];
}

// ----------------------------------------------------
// MESSAGES - SEND
// ----------------------------------------------------

export async function sendConversationMessage(conversation, text) {
  if (conversation.platform !== "whatsapp") {
    throw new Error("Instagram mesajlaşması henüz aktif değil.");
  }

  const response = await apiClient.post(
    `/whatsapp/conversations/${conversation.conversationId}/messages`,
    {
      text,
    },
  );

  return response.data;
}

// ----------------------------------------------------
// UNIFIED INBOX
// ----------------------------------------------------

export async function getUnifiedConversations() {
  const whatsapp = await getWhatsAppConversations();

  // Instagram API hazır olduğunda buraya eklenecek.
  const instagram = [];

  return [...whatsapp, ...instagram].sort(
    (a, b) => new Date(b.lastMessageAt || 0) - new Date(a.lastMessageAt || 0),
  );
}
