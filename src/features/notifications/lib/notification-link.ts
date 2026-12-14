import type { AppNotification } from '../types/notification'

/** Where "Open" takes the reader: the record the notification is about. */
export function notificationLink(
  item: AppNotification,
  isStudent = false,
): { to: string; label: string } | null {
  const id = item.data.id
  if (isStudent) {
    // Students have one page; classes and payments both live on it.
    return item.data.target === 'class' || item.data.target === 'payment'
      ? { to: '/student', label: 'Open my dashboard' }
      : null
  }
  switch (item.data.target) {
    case 'payment':
      return id ? { to: `/student-payments/${id}/edit`, label: 'Open payment' } : null
    case 'prediction_test':
      return id ? { to: `/prediction-tests/${id}/edit`, label: 'Open prediction test' } : null
    case 'paid_leave':
      return id ? { to: `/paid-leaves/${id}/edit`, label: 'Review leave' } : null
    case 'my_leave':
      return { to: '/profile', label: 'See my leave' }
    case 'tutor_allocation':
      return id ? { to: `/tutor-allocations/${id}/edit`, label: 'Open class' } : null
    case 'class':
      return { to: '/full-schedule', label: 'Open schedule' }
    default:
      return null
  }
}
