import { Fragment } from 'react'

import { cn } from '../../../shared/lib/cn'
import { JOURNEY_STEPS, journeySteps } from '../lib/lead-journey'
import type { ProspectiveStudentListItem } from '../types/prospective-student'
import { LeadStatusPill } from './lead-status-pill'

const DOT: Record<string, string> = {
  done: 'bg-emerald-500',
  current: 'bg-brand-500 ring-4 ring-brand-100',
  skipped: 'border border-dashed border-slate-300 bg-white',
  todo: 'bg-slate-200',
}

/** Compact Consult → Prediction Test → Payment → Enrolled → Class track for list rows. */
export function LeadJourneyProgress({
  lead,
}: {
  lead: Pick<ProspectiveStudentListItem, 'status' | 'canEnroll' | 'isStudent'> & {
    journey?: ProspectiveStudentListItem['journey']
  }
}) {
  const steps = journeySteps(lead)
  if (!steps) return <LeadStatusPill status="cancelled" />

  const current = steps.indexOf('current')
  const currentIndex = current >= 0 ? current : steps.lastIndexOf('done')
  const label = JOURNEY_STEPS[currentIndex]

  return (
    <div className="inline-flex flex-col items-center gap-1.5">
      <div
        className="flex items-center"
        role="img"
        aria-label={`Step ${currentIndex + 1} of ${steps.length}: ${label}`}
      >
        {steps.map((state, index) => (
          <Fragment key={JOURNEY_STEPS[index]}>
            {index > 0 ? (
              <span
                aria-hidden
                className={cn(
                  'h-0.5 w-4',
                  state === 'todo' ? 'bg-slate-200' : 'bg-emerald-300',
                )}
              />
            ) : null}
            <span
              aria-hidden
              title={JOURNEY_STEPS[index]}
              className={cn('size-2.5 shrink-0 rounded-full', DOT[state])}
            />
          </Fragment>
        ))}
      </div>
      <span className="text-xs font-semibold text-ink">{label}</span>
    </div>
  )
}
