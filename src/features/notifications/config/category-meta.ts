import {
  CalendarDays,
  ClipboardCheck,
  CreditCard,
  Plane,
  Settings2,
  Wallet,
  type LucideIcon,
} from 'lucide-react'

import type { NotificationCategory } from '../types/notification'

type CategoryMeta = {
  label: string
  icon: LucideIcon
  tone: string
}

export const notificationCategoryMeta: Record<NotificationCategory, CategoryMeta> = {
  payment: {
    label: 'Payment',
    icon: CreditCard,
    tone: 'bg-emerald-50 text-emerald-700',
  },
  class: {
    label: 'Class',
    icon: CalendarDays,
    tone: 'bg-brand-100 text-brand-700',
  },
  test: {
    label: 'Prediction Test',
    icon: ClipboardCheck,
    tone: 'bg-amber-50 text-amber-700',
  },
  leave: {
    label: 'Leave',
    icon: Plane,
    tone: 'bg-brand-gray-soft text-ink',
  },
  salary: {
    label: 'Salary',
    icon: Wallet,
    tone: 'bg-emerald-50 text-emerald-700',
  },
  system: {
    label: 'System',
    icon: Settings2,
    tone: 'bg-canvas text-slate-600',
  },
}

export function categoryMeta(category: string): CategoryMeta {
  return notificationCategoryMeta[category as NotificationCategory] ?? notificationCategoryMeta.system
}
