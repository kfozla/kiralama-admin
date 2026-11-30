import apiClient from "./apiClient";

function normalizeUtc(value) {
  if (!value) return null;

  if (/Z$|[+-]\d{2}:\d{2}$/.test(value)) {
    return value;
  }

  return `${value}Z`;
}

function mapConversation(item) {
  return {
    id: `whatsapp:${item.id}`,
    conversationId: item.id,
    platform: "whatsapp",
    customerName:
      item.customerName || item.customerWaId || "Bilinmeyen müşteri",
    customerId: item.customerWaId,
    accountId: item.whatsAppAccountId,
    lastMessage: item.lastMessage || "",
    lastMessageAt: normalizeUtc(item.lastMessageAtUtc),
    unreadCount: 0,
    avatarUrl: null,
  };
}

function mapMessage(item) {
  return {
    id: item.id,
    metaMessageId: item.metaMessageId,
    direction: item.direction?.toLowerCase(),
    type: item.type,
    text: item.text,
    status: item.deliveryStatus,
    createdAt: normalizeUtc(item.sentAtUtc),
  };
}

function buildParams(pageParam, limit) {
  const params = { limit };

  if (pageParam) {
    params.beforeAt = pageParam.beforeAt;
    params.beforeId = pageParam.beforeId;
  }

  return params;
}

export async function getWhatsAppConversationsPage({
  pageParam = null,
  limit = 30,
  signal,
} = {}) {
  const response = await apiClient.get("/whatsapp/conversations", {
    params: buildParams(pageParam, limit),
    signal,
  });

  const page = response.data;

  return {
    items: page.items.map(mapConversation),
    hasMore: page.hasMore,
    nextCursor: page.nextCursor,
  };
}

export async function getConversationMessagesPage({
  conversation,
  pageParam = null,
  limit = 30,
  signal,
}) {
  if (!conversation || conversation.platform !== "whatsapp") {
    return {
      items: [],
      hasMore: false,
      nextCursor: null,
    };
  }

  const response = await apiClient.get(
    `/whatsapp/conversations/${conversation.conversationId}/messages`,
    {
      params: buildParams(pageParam, limit),
      signal,
    },
  );

  const page = response.data;

  return {
    items: page.items.map(mapMessage),
    hasMore: page.hasMore,
    nextCursor: page.nextCursor,
  };
}

export async function sendConversationMessage(conversation, text) {
  if (conversation.platform !== "whatsapp") {
    throw new Error("Instagram mesajlaşması henüz aktif değil.");
  }

  const response = await apiClient.post(
    `/whatsapp/conversations/${conversation.conversationId}/messages`,
    { text },
  );

  return response.data;
}
