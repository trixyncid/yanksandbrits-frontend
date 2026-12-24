import { Link } from '@tanstack/react-router'
import { ArrowUpRight, School } from 'lucide-react'

import { cn } from '../../../shared/lib/cn'
import { Can } from '../../auth/components/can'
import { programLabel } from '../../tutor-allocations/lib/programs'
import type { StudentPaymentListItem } from '../types/student-payment'

const button =
  'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none'

/** Paid means Finance approved a payment, or nothing is owed (a full discount). Mirrors the server. */
function isPlanPaid(payment: StudentPaymentListItem) {
  return (
    payment.terms.some((term) => term.status === 'approved') ||
    (payment.fullAmount > 0 && payment.amountDue === 0)
  )
}

/**
 * The payment says which program was bought; the class holds its detail
 * (Listening, Reading, … sessions and tutors). This opens that class from the plan.
 */
export function PaymentClassStep({ payment }: { payment: StudentPaymentListItem }) {
  const program = programLabel(payment.program)
  const blocker = !payment.program
    ? 'Choose the program this plan pays for, then save.'
    : !payment.studentId
      ? `Enroll ${payment.studentName} as a student first.`
      : !isPlanPaid(payment)
        ? 'Opens once Finance approves a payment on this plan.'
        : null

  return (
    <Can module="tutorAllocations" action="view">
      <section
        aria-label="Class"
        className="flex flex-col gap-3 rounded-[1.75rem] bg-white p-4 sm:flex-row sm:items-center sm:p-5"
      >
        <span
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-600"
          aria-hidden
        >
          <School className="size-5" />
        </span>
        <div className="min-w-0 flex-1 space-y-0.5">
          {payment.allocationId ? (
            <>
              <p className="text-base font-semibold text-ink">{program} class is open</p>
              <p className="text-sm text-slate-500">
                Its programs, sessions and tutors are set on the class.
              </p>
            </>
          ) : (
            <>
              <p className="text-base font-semibold text-ink">
                {payment.program ? `Open the ${program} class` : 'Open the class'}
              </p>
              <p className="text-sm text-slate-500">
                {blocker ??
                  `${payment.studentName} and ${program} are filled in. Choose private or group, then the programs and sessions.`}
              </p>
            </>
          )}
        </div>
        {payment.allocationId ? (
          <Link
            to="/tutor-allocations/$allocationId/edit"
            params={{ allocationId: payment.allocationId }}
            className={cn(button, 'bg-canvas text-ink hover:bg-ink hover:text-white')}
          >
            View class
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        ) : !blocker && payment.studentId ? (
          <Can module="tutorAllocations" action="add">
            <Link
              to="/tutor-allocations/new"
              search={{
                studentId: payment.studentId,
                paymentId: payment.id,
                program: payment.program,
              }}
              className={cn(button, 'bg-brand-500 text-white hover:bg-brand-600')}
            >
              <School className="size-4" aria-hidden />
              Open class
            </Link>
          </Can>
        ) : null}
      </section>
    </Can>
  )
}
