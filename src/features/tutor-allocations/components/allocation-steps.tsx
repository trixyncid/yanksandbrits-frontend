import { Check } from 'lucide-react'

import { cn } from '../../../shared/lib/cn'
import { allocationSections } from '../lib/allocation-readiness'
import type { AllocationViewer } from '../lib/allocation-status'
import type { TutorAllocationListItem } from '../types/tutor-allocation'

function shortDate(value: string) {
  const date = new Date(value)
  if (Number.isNaN(date.getTime())) return ''
  return new Intl.DateTimeFormat('en-US', { month: 'short', day: 'numeric' }).format(date)
}

function doneLine(who: string, when: string) {
  const date = shortDate(when)
  if (who.trim()) return `Done by ${who.trim()}${date ? `, ${date}` : ''}`
  return date ? `Done ${date}` : 'Done'
}

/**
 * The whole hand-off at a glance: three steps, who does each one, and whether
 * it is done, the viewer's turn, or still waiting.
 */
export function AllocationSteps({
  allocation,
  viewer,
}: {
  allocation: TutorAllocationListItem
  viewer: AllocationViewer
}) {
  const sections = allocationSections(allocation).filter((s) => s.sessions > 0)
  const withTutor = sections.filter((s) => s.hasTutor).length

  const steps = [
    {
      title: 'Approve the class',
      owner: 'Branch manager',
      done: allocation.approved,
      doneText: doneLine(allocation.approvedBy, allocation.approvedAt),
      mine: viewer.canApprove,
      waitingText: 'Waiting for approval',
      turnText: 'Your turn: check the class and approve it',
    },
    {
      title: 'Choose tutors',
      owner: 'Academic leader',
      done: allocation.tutorsAllocated || allocation.programsAssigned,
      doneText: doneLine(allocation.tutorsAllocatedBy, allocation.tutorsAllocatedAt),
      mine: viewer.canPickTutors,
      waitingText:
        sections.length > 0
          ? `${withTutor} of ${sections.length} parts have a tutor`
          : 'Waiting for tutors',
      turnText:
        sections.length > 0
          ? `Your turn: ${withTutor} of ${sections.length} parts have a tutor`
          : 'Your turn: choose a tutor for each part',
    },
    {
      title: 'Hand over to students',
      owner: 'Counsellor or branch manager',
      done: allocation.programsAssigned,
      doneText: doneLine(allocation.programsAssignedBy, allocation.programsAssignedAt),
      mine: viewer.canHandOver,
      waitingText: 'Waiting for hand-over',
      turnText: 'Your turn: give the program to the students',
    },
  ]
  const current = steps.findIndex((step) => !step.done)

  return (
    <section
      aria-label="Progress of this class"
      className="rounded-[1.75rem] bg-white p-4 sm:p-5"
    >
      <ol className="grid gap-3 sm:grid-cols-3 sm:gap-4">
        {steps.map((step, index) => {
          const isCurrent = index === current
          const yourTurn = isCurrent && step.mine
          return (
            <li
              key={step.title}
              aria-current={isCurrent ? 'step' : undefined}
              className={cn(
                'flex items-start gap-3 rounded-3xl p-3',
                yourTurn ? 'bg-brand-50 ring-2 ring-brand-300' : isCurrent ? 'bg-amber-50' : '',
              )}
            >
              <span
                className={cn(
                  'inline-flex size-9 shrink-0 items-center justify-center rounded-full text-sm font-bold',
                  step.done
                    ? 'bg-emerald-500 text-white'
                    : isCurrent
                      ? 'bg-ink text-white'
                      : 'bg-canvas text-slate-500',
                )}
              >
                {step.done ? <Check className="size-4" aria-label="Done" /> : index + 1}
              </span>
              <div className="min-w-0">
                <p className="text-sm font-bold text-ink">{step.title}</p>
                <p className="text-xs text-slate-500">{step.owner}</p>
                <p
                  className={cn(
                    'mt-1 text-xs font-semibold',
                    step.done
                      ? 'text-emerald-700'
                      : yourTurn
                        ? 'text-brand-700'
                        : isCurrent
                          ? 'text-amber-800'
                          : 'text-slate-400',
                  )}
                >
                  {step.done
                    ? step.doneText
                    : yourTurn
                      ? step.turnText
                      : isCurrent
                        ? step.waitingText
                        : 'Not yet'}
                </p>
              </div>
            </li>
          )
        })}
      </ol>
    </section>
  )
}
