"use client";

import { useInfiniteQuery } from "@tanstack/react-query";

import {
  getWhatsAppConversationsPage,
  getConversationMessagesPage,
} from "@/app/lib/operationsMessaging";

export function useWhatsAppConversations() {
  return useInfiniteQuery({
    queryKey: ["operations", "whatsapp", "conversations"],
    initialPageParam: null,

    queryFn: ({ pageParam, signal }) =>
      getWhatsAppConversationsPage({
        pageParam,
        limit: 30,
        signal,
      }),

    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,
  });
}

export function useWhatsAppMessages(conversation) {
  return useInfiniteQuery({
    queryKey: ["operations", "whatsapp", "messages", conversation?.id ?? null],

    enabled:
      conversation?.platform === "whatsapp" &&
      conversation?.conversationId != null,

    initialPageParam: null,

    queryFn: ({ pageParam, signal }) =>
      getConversationMessagesPage({
        conversation,
        pageParam,
        limit: 30,
        signal,
      }),

    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? lastPage.nextCursor : undefined,
  });
}
