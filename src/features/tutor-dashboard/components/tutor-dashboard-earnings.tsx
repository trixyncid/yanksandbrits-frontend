import { Info, Wallet } from 'lucide-react'

import { formatCurrencyAmount } from '../../../shared/lib/currency'
import {
  DashboardCardHeader,
  DashboardEmptyState,
  DashboardPanel,
} from '../../admin/components/dashboard-section'
import type { TutorPerformanceMetrics } from '../types/tutor-dashboard'

const plural = (count: number, word: string) =>
  `${count} ${word}${count === 1 ? '' : 'es'}`

/** A plain receipt: each part of the pay on its own line, then the total. */
export function TutorDashboardEarnings({
  metrics,
  className,
}: {
  metrics: TutorPerformanceMetrics
  className?: string
}) {
  const { earnings, period } = metrics

  const rows = [
    { label: 'Base salary', amount: earnings.mainSalary, note: null as string | null, always: true },
    {
      label: 'Regular classes',
      amount: earnings.sessionSalary,
      note: plural(earnings.numberSessions, 'class'),
      always: true,
    },
    {
      label: 'Overtime classes',
      amount: earnings.overtimeSalary,
      note: plural(earnings.overtimeSessions, 'class'),
      always: earnings.overtimeSessions > 0,
    },
    {
      label: 'Session bonus',
      amount: earnings.bonusSalary,
      note: 'For teaching more classes',
      always: false,
    },
    {
      label: 'Academic leader bonus',
      amount: earnings.leaderBonus,
      note: `${earnings.tutorHeadcount} of your tutors earned a bonus`,
      always: earnings.tutorHeadcount > 0,
    },
    {
      label: 'Tutor training',
      amount: earnings.trainingSalary,
      note: `${earnings.trainingSessions} training session${earnings.trainingSessions === 1 ? '' : 's'}`,
      always: earnings.trainingSessions > 0,
    },
  ].filter((row) => row.always || row.amount !== 0)

  return (
    <DashboardPanel className={className}>
      <DashboardCardHeader
        title="Your pay"
        description="What makes up the pay you can expect."
        icon={<Wallet className="size-4" />}
      />

      {earnings.expectedSalary <= 0 && earnings.numberSessions + earnings.overtimeSessions === 0 ? (
        <DashboardEmptyState message="No pay yet for this period. It adds up here as you finish classes." />
      ) : (
        <dl className="divide-y divide-slate-100">
          {rows.map((row) => (
            <div key={row.label} className="flex items-start justify-between gap-4 py-3">
              <div className="min-w-0">
                <dt className="text-sm font-semibold text-ink">{row.label}</dt>
                {row.note ? <p className="text-sm text-slate-500">{row.note}</p> : null}
              </div>
              <dd className="shrink-0 text-sm font-semibold text-ink tabular-nums">
                {formatCurrencyAmount(row.amount)}
              </dd>
            </div>
          ))}
          <div className="flex items-center justify-between gap-4 pt-4">
            <dt className="text-base font-bold text-ink">Total expected pay</dt>
            <dd className="text-xl font-bold text-ink tabular-nums">
              {formatCurrencyAmount(earnings.expectedSalary)}
            </dd>
          </div>
        </dl>
      )}

      {period.isOpenPeriod ? (
        <p className="mt-4 flex items-start gap-2 rounded-2xl bg-canvas/70 px-4 py-3 text-sm text-slate-600">
          <Info className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
          This is an estimate. The final amount is set when this pay period is closed.
        </p>
      ) : null}
    </DashboardPanel>
  )
}
