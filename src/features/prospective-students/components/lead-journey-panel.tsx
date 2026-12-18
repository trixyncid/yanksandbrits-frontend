import { Link } from '@tanstack/react-router'
import {
  ArrowUpRight,
  Check,
  ClipboardCheck,
  GraduationCap,
  MessagesSquare,
  School,
  WalletCards,
  type LucideIcon,
} from 'lucide-react'
import type { ReactNode } from 'react'

import { formatCurrencyAmount } from '../../../shared/lib/currency'
import { cn } from '../../../shared/lib/cn'
import { Can } from '../../auth/components/can'
import {
  ALLOCATION_STAGE_LABEL,
  ALLOCATION_STAGE_OWNER,
  ALLOCATION_STAGE_TONE,
} from '../../tutor-allocations/lib/allocation-status'
import { JOURNEY_STEPS, journeySteps, type JourneyStepState } from '../lib/lead-journey'
import { leadNextStep } from '../lib/lead-next-step'
import type { ProspectiveStudentListItem } from '../types/prospective-student'
import { LeadNextAction } from './lead-next-action'
import { LeadStatusPill } from './lead-status-pill'

const linkClass =
  'inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-canvas px-3.5 text-sm font-semibold text-ink transition hover:bg-ink hover:text-white focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none'

function formatDay(value: string) {
  if (!value) return ''
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? ''
    : new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' }).format(date)
}

function Tag({ tone, children }: { tone: 'green' | 'amber' | 'slate'; children: ReactNode }) {
  return (
    <span
      className={cn(
        'inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold',
        tone === 'green' && 'bg-emerald-50 text-emerald-700',
        tone === 'amber' && 'bg-amber-50 text-amber-700',
        tone === 'slate' && 'bg-slate-100 text-slate-500',
      )}
    >
      {children}
    </span>
  )
}

function StepCard({
  index,
  icon: Icon,
  state,
  children,
  action,
}: {
  index: number
  icon: LucideIcon
  state: JourneyStepState
  children: ReactNode
  action?: ReactNode
}) {
  return (
    <li
      aria-current={state === 'current' ? 'step' : undefined}
      className={cn(
        'flex flex-col gap-3 rounded-3xl p-4',
        state === 'current' ? 'bg-brand-50/70 ring-2 ring-brand-200' : 'bg-canvas/70',
      )}
    >
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            'inline-flex size-8 shrink-0 items-center justify-center rounded-full text-xs font-bold',
            state === 'done' && 'bg-emerald-500 text-white',
            state === 'current' && 'bg-brand-500 text-white',
            state === 'skipped' && 'border border-dashed border-slate-300 bg-white text-slate-400',
            state === 'todo' && 'bg-white text-slate-400',
          )}
        >
          {state === 'done' ? <Check className="size-4" aria-hidden /> : <Icon className="size-4" aria-hidden />}
        </span>
        <div className="min-w-0">
          <p className="text-[11px] font-semibold tracking-wide text-slate-400 uppercase">
            Step {index + 1}
            {state === 'skipped' ? ' · skipped' : ''}
          </p>
          <h3 className="text-sm font-bold text-ink">{JOURNEY_STEPS[index]}</h3>
        </div>
      </div>
      <div className="flex-1 space-y-1.5 text-sm text-slate-600">{children}</div>
      {action ? <div className="flex flex-wrap gap-2">{action}</div> : null}
    </li>
  )
}

/** The lead page's spine: where this person is, and the one thing to do next. */
export function LeadJourneyPanel({
  lead,
  onReopen,
}: {
  lead: ProspectiveStudentListItem
  onReopen?: () => void
}) {
  const steps = journeySteps(lead)
  const next = leadNextStep(lead)
  const test = lead.journey?.predictionTest ?? null
  const payment = lead.journey?.payment ?? null
  const studentId = lead.journey?.studentId ?? null
  const placement = lead.journey?.classPlacement ?? null

  return (
    <section
      aria-label="Lead journey"
      className="space-y-4 rounded-[1.75rem] bg-white p-5 sm:p-6"
    >
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="min-w-0 flex-1">
          <p className="text-xs font-semibold tracking-wide text-slate-500 uppercase">Next step</p>
          <p className="text-base font-semibold text-ink">{next.text}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {next.action === 'test' ? (
            <Can module="studentPayments" action="add">
              <Link
                to="/student-payments/new"
                search={{ prospectiveStudentId: lead.id }}
                className="px-2 text-sm font-semibold text-slate-500 underline-offset-4 hover:text-ink hover:underline"
              >
                Skip to payment
              </Link>
            </Can>
          ) : null}
          <LeadNextAction lead={lead} className="h-11 px-5" />
        </div>
      </div>

      {steps ? (
        <ol className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-5">
          <StepCard index={0} icon={MessagesSquare} state={steps[0]!}>
            <p>{lead.date ? `Consulted ${formatDay(lead.date)}` : 'Consult date not set'}</p>
            <p className="text-xs text-slate-500">
              {[lead.resource, lead.educationCounsellor !== '—' ? lead.educationCounsellor : '']
                .filter(Boolean)
                .join(' · ') || 'No source recorded'}
            </p>
          </StepCard>

          <StepCard
            index={1}
            icon={ClipboardCheck}
            state={steps[1]!}
            action={
              test ? (
                <Link to="/prediction-tests/$testId/edit" params={{ testId: test.id }} className={linkClass}>
                  Open test
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              ) : steps[3] !== 'done' ? (
                <Can module="predictionTests" action="add">
                  <Link
                    to="/prediction-tests/new"
                    search={{ studentId: lead.id, branchId: lead.branchId ?? undefined }}
                    className={linkClass}
                  >
                    Add prediction test
                  </Link>
                </Can>
              ) : null
            }
          >
            {test ? (
              <>
                <p className="flex flex-wrap items-center gap-1.5">
                  Fee {formatCurrencyAmount(test.amount)}
                  <Tag tone={test.feeStatus === 'approved' ? 'green' : test.feeStatus === 'void' ? 'slate' : 'amber'}>
                    {test.feeStatus === 'approved'
                      ? 'Approved'
                      : test.feeStatus === 'void'
                        ? 'Void'
                        : 'Waiting for Finance'}
                  </Tag>
                </p>
                <p className="flex flex-wrap items-center gap-1.5">
                  Scores
                  <Tag tone={test.scored ? 'green' : 'slate'}>
                    {test.scored ? 'Entered' : 'Not scored yet'}
                  </Tag>
                </p>
              </>
            ) : (
              <p>{steps[1] === 'skipped' ? 'Not taken.' : 'Not taken yet. Paid test before choosing a course.'}</p>
            )}
          </StepCard>

          <StepCard
            index={2}
            icon={WalletCards}
            state={steps[2]!}
            action={
              payment ? (
                <Link
                  to="/student-payments/$paymentId/edit"
                  params={{ paymentId: payment.id }}
                  className={linkClass}
                >
                  Open payment
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              ) : null
            }
          >
            {payment ? (
              <>
                <p className="flex flex-wrap items-center gap-1.5">
                  {payment.plan === 'two' ? 'Installments (2 payments)' : 'Full payment'}
                  {payment.complete ? <Tag tone="green">Fully paid</Tag> : null}
                </p>
                <p className="text-xs text-slate-500 tabular-nums">
                  {formatCurrencyAmount(payment.paid)} of {formatCurrencyAmount(payment.amountDue)} approved
                </p>
                <div className="h-1.5 overflow-hidden rounded-full bg-white">
                  <div
                    className="h-full rounded-full bg-emerald-500"
                    style={{
                      width: `${payment.amountDue > 0 ? Math.min(100, Math.round((payment.paid / payment.amountDue) * 100)) : 100}%`,
                    }}
                  />
                </div>
              </>
            ) : (
              <p>No payment plan yet. An approved test fee comes off the course fee.</p>
            )}
          </StepCard>

          <StepCard
            index={3}
            icon={GraduationCap}
            state={steps[3]!}
            action={
              studentId ? (
                <Link to="/students/$studentId" params={{ studentId }} className={linkClass}>
                  Open student
                  <ArrowUpRight className="size-3.5" aria-hidden />
                </Link>
              ) : null
            }
          >
            <p>
              {studentId || lead.isStudent
                ? 'Now a student.'
                : lead.canEnroll
                  ? 'Ready: the payment plan is in.'
                  : 'Needs a payment plan first.'}
            </p>
          </StepCard>

          <StepCard
            index={4}
            icon={School}
            state={steps[4]!}
            action={
              placement ? (
                <Can module="tutorAllocations" action="view">
                  <Link
                    to="/tutor-allocations/$allocationId/edit"
                    params={{ allocationId: placement.id }}
                    className={linkClass}
                  >
                    Open class
                    <ArrowUpRight className="size-3.5" aria-hidden />
                  </Link>
                </Can>
              ) : null
            }
          >
            {placement ? (
              <>
                <p className="flex flex-wrap items-center gap-1.5">
                  {placement.program}
                  <span
                    className={cn(
                      'inline-flex rounded-full px-2 py-0.5 text-[11px] font-semibold',
                      ALLOCATION_STAGE_TONE[placement.stage].pill,
                    )}
                  >
                    {ALLOCATION_STAGE_LABEL[placement.stage]}
                  </span>
                </p>
                <p className="text-xs text-slate-500">{ALLOCATION_STAGE_OWNER[placement.stage]}</p>
              </>
            ) : (
              <p>
                {studentId || lead.isStudent
                  ? 'Not in a class yet.'
                  : 'After enrolling: tutors and schedule.'}
              </p>
            )}
          </StepCard>
        </ol>
      ) : (
        <div className="flex flex-wrap items-center gap-3 rounded-3xl bg-canvas/70 p-4 text-sm text-slate-600">
          <LeadStatusPill status="cancelled" />
          <p className="min-w-0 flex-1">This student response was cancelled. Reopen it if they come back.</p>
          {onReopen ? (
            <Can module="prospectiveStudents" action="change">
              <button type="button" onClick={onReopen} className={linkClass}>
                Reopen
              </button>
            </Can>
          ) : null}
        </div>
      )}
    </section>
  )
}
