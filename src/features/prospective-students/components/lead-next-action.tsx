import { useNavigate } from '@tanstack/react-router'
import { UserPlus, WalletCards } from 'lucide-react'

import { cn } from '../../../shared/lib/cn'
import { Can } from '../../auth/components/can'
import { leadNextStep } from '../lib/lead-next-step'
import type { ProspectiveStudentListItem } from '../types/prospective-student'

/** The one button that moves this lead forward, shown only to people allowed to press it. */
export function LeadNextAction({
  lead,
  className,
}: {
  lead: Pick<ProspectiveStudentListItem, 'id' | 'fullName' | 'status' | 'canEnroll' | 'isStudent'>
  className?: string
}) {
  const navigate = useNavigate()
  const { action } = leadNextStep(lead)
  const base =
    'inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none'

  if (action === 'enroll') {
    return (
      <Can module="students" action="add">
        <button
          type="button"
          aria-label={`Enroll ${lead.fullName} as a student`}
          onClick={() =>
            void navigate({ to: '/students/new', search: { prospectiveStudentId: lead.id } })
          }
          className={cn(base, 'bg-brand-500 text-white hover:bg-brand-600', className)}
        >
          <UserPlus className="size-4" aria-hidden />
          Enroll
        </button>
      </Can>
    )
  }
  if (action === 'payment') {
    return (
      <Can module="studentPayments" action="add">
        <button
          type="button"
          aria-label={`Add a course payment for ${lead.fullName}`}
          onClick={() =>
            void navigate({
              to: '/student-payments/new',
              search: { prospectiveStudentId: lead.id },
            })
          }
          className={cn(base, 'bg-canvas text-ink hover:bg-ink hover:text-white', className)}
        >
          <WalletCards className="size-4" aria-hidden />
          Add payment
        </button>
      </Can>
    )
  }
  return null
}
