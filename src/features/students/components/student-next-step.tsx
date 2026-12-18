import { Link } from '@tanstack/react-router'
import { ArrowUpRight, CheckCircle2, School } from 'lucide-react'

import { cn } from '../../../shared/lib/cn'
import { Can } from '../../auth/components/can'
import {
  ALLOCATION_STAGE_LABEL,
  ALLOCATION_STAGE_OWNER,
  ALLOCATION_STAGE_TONE,
} from '../../tutor-allocations/lib/allocation-status'
import type { StudentDetail } from '../types/student'

const button =
  'inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold whitespace-nowrap transition focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none'

/**
 * What happens after enrolling: place the student in a class, then the class
 * goes approve → tutors → hand over. One line and the one button that moves it on.
 */
export function StudentNextStep({ student }: { student: StudentDetail }) {
  const placement = student.classPlacement
  const running = placement?.stage === 'assigned'

  return (
    <section
      aria-label="Next step"
      className={cn(
        'flex flex-col gap-3 rounded-[1.75rem] p-4 sm:flex-row sm:items-center sm:p-5',
        running ? 'bg-emerald-50' : 'bg-white',
      )}
    >
      <span
        className={cn(
          'inline-flex size-10 shrink-0 items-center justify-center rounded-full',
          running ? 'bg-emerald-500 text-white' : 'bg-brand-50 text-brand-600',
        )}
        aria-hidden
      >
        {running ? <CheckCircle2 className="size-5" /> : <School className="size-5" />}
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">
          {running ? 'Course started' : 'Next step'}
        </p>
        {placement ? (
          <>
            <p className="flex flex-wrap items-center gap-2 text-base font-semibold text-ink">
              {running ? `${placement.program}: classes are running` : placement.program}
              {!running ? (
                <span
                  className={cn(
                    'inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold',
                    ALLOCATION_STAGE_TONE[placement.stage].pill,
                  )}
                >
                  {ALLOCATION_STAGE_LABEL[placement.stage]}
                </span>
              ) : null}
            </p>
            {!running ? (
              <p className="text-sm text-slate-500">{ALLOCATION_STAGE_OWNER[placement.stage]}.</p>
            ) : null}
          </>
        ) : (
          <>
            <p className="text-base font-semibold text-ink">Place {student.fullName} in a class</p>
            <p className="text-sm text-slate-500">
              {student.status === 'active'
                ? 'Choose private or group, sessions and weekly times. Tutors are picked after approval.'
                : 'You can set up the class now. They become active once Finance approves the first payment.'}
            </p>
          </>
        )}
      </div>
      {placement ? (
        <Can module="tutorAllocations" action="view">
          <Link
            to="/tutor-allocations/$allocationId/edit"
            params={{ allocationId: placement.id }}
            className={cn(button, 'bg-canvas text-ink hover:bg-ink hover:text-white')}
          >
            Open class
            <ArrowUpRight className="size-4" aria-hidden />
          </Link>
        </Can>
      ) : (
        <Can module="tutorAllocations" action="add">
          <Link
            to="/tutor-allocations/new"
            search={{ studentId: student.id }}
            className={cn(button, 'bg-brand-500 text-white hover:bg-brand-600')}
          >
            <School className="size-4" aria-hidden />
            Place in a class
          </Link>
        </Can>
      )}
    </section>
  )
}
