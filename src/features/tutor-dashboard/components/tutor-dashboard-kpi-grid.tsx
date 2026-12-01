import { Gift } from 'lucide-react'

import { formatCurrencyAmount } from '../../../shared/lib/currency'
import {
  DashboardCardHeader,
  DashboardPanel,
} from '../../admin/components/dashboard-section'
import type { TutorPerformanceMetrics } from '../types/tutor-dashboard'

/** Session bonus in one sentence and one bar: how many classes until the next bonus. */
export function TutorBonusCard({
  metrics,
  className,
}: {
  metrics: TutorPerformanceMetrics
  className?: string
}) {
  const bonus = metrics.kpis.bonusProgress
  const noLevels = bonus.nextTierMin == null && bonus.currentTierMin == null
  const topLevel = bonus.nextTierMin == null && bonus.currentTierMin != null
  const target = bonus.nextTierMin ?? 0
  const pct = topLevel
    ? 100
    : target > 0
      ? Math.min(Math.round((bonus.sessionCount / target) * 100), 100)
      : 0

  const message = noLevels
    ? 'No session bonus is set up for this pay period.'
    : topLevel
      ? 'Well done! You reached the highest bonus level.'
      : `Finish ${bonus.remaining} more class${bonus.remaining === 1 ? '' : 'es'} to reach the next bonus level.`

  return (
    <DashboardPanel className={className}>
      <DashboardCardHeader
        title="Session bonus"
        description="Extra pay for teaching more classes."
        icon={<Gift className="size-4" />}
      />
      <p className="text-base font-semibold text-ink">{message}</p>

      {!noLevels ? (
        <div className="mt-4">
          <div className="flex items-baseline justify-between text-sm">
            <span className="text-slate-600">Classes finished</span>
            <span className="font-bold text-ink tabular-nums">
              {bonus.sessionCount}
              {!topLevel ? <span className="font-normal text-slate-500"> of {target}</span> : null}
            </span>
          </div>
          <div
            className="mt-2 h-3 overflow-hidden rounded-full bg-brand-100"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={100}
            aria-valuenow={pct}
            aria-label="Progress to the next bonus level"
          >
            <div className="h-full rounded-full bg-brand-500" style={{ width: `${pct}%` }} />
          </div>
        </div>
      ) : null}

      <div className="mt-5 flex items-center justify-between rounded-2xl bg-canvas/70 px-4 py-3">
        <span className="text-sm text-slate-600">Bonus earned so far</span>
        <span className="text-base font-bold text-ink tabular-nums">
          {formatCurrencyAmount(bonus.bonusAmount)}
        </span>
      </div>
    </DashboardPanel>
  )
}
