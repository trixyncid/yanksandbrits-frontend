import { Link } from '@tanstack/react-router'
import { ArrowUpRight, ClipboardCheck, School, UserPlus, WalletCards } from 'lucide-react'

import { cn } from '../../../shared/lib/cn'
import { Can } from '../../auth/components/can'
import { leadNextStep } from '../lib/lead-next-step'
import type { ProspectiveStudentListItem } from '../types/prospective-student'

const base =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none'
const primary = 'bg-brand-500 text-white hover:bg-brand-600'
const quiet = 'bg-canvas text-ink hover:bg-ink hover:text-white'

/** The one button that moves this lead forward, shown only to people allowed to press it. */
export function LeadNextAction({
  lead,
  className,
}: {
  lead: Pick<
    ProspectiveStudentListItem,
    'id' | 'fullName' | 'status' | 'canEnroll' | 'isStudent' | 'branchId' | 'course'
  > & { journey?: ProspectiveStudentListItem['journey'] }
  className?: string
}) {
  const { action } = leadNextStep(lead)
  const studentId = lead.journey?.studentId ?? null
  const placement = lead.journey?.classPlacement ?? null

  switch (action) {
    case 'test':
      return (
        <Can module="predictionTests" action="add">
          <Link
            to="/prediction-tests/new"
            search={{ studentId: lead.id, branchId: lead.branchId ?? undefined }}
            aria-label={`Add a prediction test for ${lead.fullName}`}
            className={cn(base, quiet, className)}
          >
            <ClipboardCheck className="size-4" aria-hidden />
            Add prediction test
          </Link>
        </Can>
      )
    case 'payment':
      return (
        <Can module="studentPayments" action="add">
          <Link
            to="/student-payments/new"
            search={{ prospectiveStudentId: lead.id }}
            aria-label={`Add a course payment for ${lead.fullName}`}
            className={cn(base, quiet, className)}
          >
            <WalletCards className="size-4" aria-hidden />
            Add payment
          </Link>
        </Can>
      )
    case 'enroll':
      return (
        <Can module="students" action="add">
          <Link
            to="/students/new"
            search={{ prospectiveStudentId: lead.id }}
            aria-label={`Enroll ${lead.fullName} as a student`}
            className={cn(base, primary, className)}
          >
            <UserPlus className="size-4" aria-hidden />
            Enroll
          </Link>
        </Can>
      )
    case 'place':
      return studentId ? (
        <Can module="tutorAllocations" action="add">
          <Link
            to="/tutor-allocations/new"
            search={{ studentId }}
            aria-label={`Place ${lead.fullName} in a class`}
            className={cn(base, primary, className)}
          >
            <School className="size-4" aria-hidden />
            Place in a class
          </Link>
        </Can>
      ) : null
    case 'open-class':
      return placement ? (
        <Can module="tutorAllocations" action="view">
          <Link
            to="/tutor-allocations/$allocationId/edit"
            params={{ allocationId: placement.id }}
            aria-label={`Open ${lead.fullName}'s class`}
            className={cn(base, quiet, className)}
          >
            Open class
            <ArrowUpRight className="size-3.5" aria-hidden />
          </Link>
        </Can>
      ) : null
    default:
      return null
  }
}
