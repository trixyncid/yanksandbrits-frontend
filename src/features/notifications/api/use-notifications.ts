import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import {
  deleteNotification,
  fetchNotifications,
  fetchUnreadCount,
  markAllNotificationsRead,
  markNotificationRead,
} from './notifications-api'

const notificationKeys = {
  all: ['notifications'] as const,
  inbox: ['notifications', 'inbox'] as const,
  unread: ['notifications', 'unread-count'] as const,
}

export function useNotificationsQuery() {
  return useQuery({
    queryKey: notificationKeys.inbox,
    queryFn: fetchNotifications,
    refetchInterval: 60_000,
  })
}

/** Topbar badge: polls so new hand-offs show up without a reload. */
export function useUnreadCountQuery() {
  return useQuery({
    queryKey: notificationKeys.unread,
    queryFn: fetchUnreadCount,
    refetchInterval: 60_000,
  })
}

function useInboxMutation<TArg>(fn: (arg: TArg) => Promise<void>) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: fn,
    onSettled: () => queryClient.invalidateQueries({ queryKey: notificationKeys.all }),
  })
}

export const useMarkReadMutation = () => useInboxMutation(markNotificationRead)
export const useMarkAllReadMutation = () => useInboxMutation(markAllNotificationsRead)
export const useDeleteNotificationMutation = () => useInboxMutation(deleteNotification)
