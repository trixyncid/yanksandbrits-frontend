import { Compass } from 'lucide-react'

import { leadNextStep } from '../lib/lead-next-step'
import type { ProspectiveStudentListItem } from '../types/prospective-student'
import { LeadNextAction } from './lead-next-action'

/** Top of a lead: what happens next, and the button to do it. */
export function LeadNextStepCard({ lead }: { lead: ProspectiveStudentListItem }) {
  const step = leadNextStep(lead)
  return (
    <section
      aria-label="Next step for this lead"
      className="flex flex-col gap-3 rounded-[1.75rem] bg-white px-5 py-4 sm:flex-row sm:items-center sm:px-6"
    >
      <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <Compass className="size-5" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Next step</p>
        <p className="text-base font-semibold text-ink">{step.text}</p>
      </div>
      <LeadNextAction lead={lead} className="h-11 px-5" />
    </section>
  )
}
