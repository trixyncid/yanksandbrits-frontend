import { httpClient } from '../../../shared/api/http-client'
import type { ApiSuccessEnvelope } from '../../../shared/api/types'
import type { AppNotification, NotificationTarget } from '../types/notification'

type NotificationDto = {
  id: number
  category: AppNotification['category']
  kind: string
  title: string
  body: string
  detail: string
  data: NotificationTarget | null
  is_read: boolean
  created_at: string
}

function mapNotification(dto: NotificationDto): AppNotification {
  return {
    id: String(dto.id),
    title: dto.title,
    body: dto.body,
    detail: dto.detail,
    category: dto.category,
    kind: dto.kind,
    data: dto.data ?? {},
    createdAt: dto.created_at,
    read: dto.is_read,
  }
}

// shortcut: newest 100 only (the API's max page), add paging if inboxes outgrow it.
export async function fetchNotifications(): Promise<AppNotification[]> {
  const { data } = await httpClient.get<ApiSuccessEnvelope<NotificationDto[]>>(
    '/notifications',
    { params: { page: 1, page_size: 100 } },
  )
  return (data.data ?? []).map(mapNotification)
}

export async function fetchUnreadCount(): Promise<number> {
  const { data } = await httpClient.get<ApiSuccessEnvelope<{ count: number }>>(
    '/notifications/unread-count',
  )
  return data.data?.count ?? 0
}

export async function markNotificationRead(id: string): Promise<void> {
  await httpClient.post(`/notifications/${id}/read`)
}

export async function markAllNotificationsRead(): Promise<void> {
  await httpClient.post('/notifications/read-all')
}

export async function deleteNotification(id: string): Promise<void> {
  await httpClient.delete(`/notifications/${id}`)
}
