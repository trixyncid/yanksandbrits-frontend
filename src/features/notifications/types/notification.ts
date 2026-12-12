export type NotificationCategory =
  | 'payment'
  | 'class'
  | 'test'
  | 'leave'
  | 'salary'
  | 'system'

export type NotificationTarget = {
  target?: string
  id?: number
}

export type AppNotification = {
  id: string
  title: string
  body: string
  detail: string
  category: NotificationCategory
  kind: string
  data: NotificationTarget
  createdAt: string
  read: boolean
}
