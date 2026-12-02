import apiClient from "./apiClient";

function normalizeUtc(value) {
  if (!value) return null;
  if (/Z$|[+-]\d{2}:\d{2}$/.test(value)) return value;
  return `${value}Z`;
}

function mapConversation(item, platform) {
  const isInstagram = platform === "instagram";

  const customerId = isInstagram ? item.customerInstagramId : item.customerWaId;

  return {
    id: `${platform}:${item.id}`,
    conversationId: item.id,
    platform,

    customerName:
      item.customerName ||
      (isInstagram ? item.customerUsername : null) ||
      customerId ||
      "Bilinmeyen müşteri",

    // Instagram profil bilgileri
    customerUsername: isInstagram ? item.customerUsername || null : null,

    customerId,

    accountId: isInstagram ? item.instagramAccountId : item.whatsAppAccountId,

    lastMessage: item.lastMessage || "",
    lastMessageAt: normalizeUtc(item.lastMessageAtUtc),

    unreadCount: 0,

    avatarUrl: isInstagram ? item.customerProfilePictureUrl || null : null,
  };
}

function mapMessage(item) {
  return {
    id: item.id,
    metaMessageId: item.metaMessageId,
    echoMetaMessageId: item.echoMetaMessageId ?? null,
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

export async function getPlatformConversationsPage({
  platform,
  pageParam = null,
  limit = 30,
  signal,
}) {
  if (platform !== "whatsapp" && platform !== "instagram") {
    throw new Error("Desteklenmeyen mesajlaşma platformu.");
  }

  const response = await apiClient.get(`/${platform}/conversations`, {
    params: buildParams(pageParam, limit),
    signal,
  });

  const page = response.data;
  return {
    items: (page.items ?? []).map((item) => mapConversation(item, platform)),
    hasMore: !!page.hasMore,
    nextCursor: page.nextCursor ?? null,
  };
}

// Eski kullanım yerleri bozulmasın.
export async function getWhatsAppConversationsPage(args = {}) {
  return getPlatformConversationsPage({ ...args, platform: "whatsapp" });
}

export async function getInstagramConversationsPage(args = {}) {
  return getPlatformConversationsPage({ ...args, platform: "instagram" });
}

export async function getConversationMessagesPage({
  conversation,
  pageParam = null,
  limit = 30,
  signal,
}) {
  if (
    !conversation ||
    !["whatsapp", "instagram"].includes(conversation.platform)
  ) {
    return { items: [], hasMore: false, nextCursor: null };
  }

  const response = await apiClient.get(
    `/${conversation.platform}/conversations/${conversation.conversationId}/messages`,
    { params: buildParams(pageParam, limit), signal },
  );

  const page = response.data;
  return {
    items: (page.items ?? []).map(mapMessage),
    hasMore: !!page.hasMore,
    nextCursor: page.nextCursor ?? null,
  };
}

export async function sendConversationMessage(conversation, text) {
  if (
    !conversation ||
    !["whatsapp", "instagram"].includes(conversation.platform)
  ) {
    throw new Error("Geçersiz konuşma platformu.");
  }

  const response = await apiClient.post(
    `/${conversation.platform}/conversations/${conversation.conversationId}/messages`,
    { text },
  );
  return response.data;
}
