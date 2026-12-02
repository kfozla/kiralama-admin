"use client";

import { useInfiniteQuery } from "@tanstack/react-query";
import {
  getPlatformConversationsPage,
  getConversationMessagesPage,
} from "@/app/lib/operationsMessaging";

export function usePlatformConversations(platform) {
  return useInfiniteQuery({
    queryKey: ["operations", platform, "conversations"],
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) =>
      getPlatformConversationsPage({ platform, pageParam, signal, limit: 30 }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? (lastPage.nextCursor ?? undefined) : undefined,
    staleTime: 10_000,
    retry: 1,
  });
}

export function useOperationsMessages(conversation) {
  return useInfiniteQuery({
    queryKey: [
      "operations",
      conversation?.platform ?? "none",
      "messages",
      conversation?.id ?? "none",
    ],
    enabled: !!conversation?.id,
    initialPageParam: null,
    queryFn: ({ pageParam, signal }) =>
      getConversationMessagesPage({
        conversation,
        pageParam,
        signal,
        limit: 30,
      }),
    getNextPageParam: (lastPage) =>
      lastPage.hasMore ? (lastPage.nextCursor ?? undefined) : undefined,
    staleTime: 10_000,
    retry: 1,
  });
}
