import { BookOpen, UserCheck, Wallet } from 'lucide-react'
import type { ReactNode } from 'react'

import { PageHero, type HeroStat } from '../../../shared/components/page'
import {
  formatCurrencyAmount,
  formatCurrencyCompact,
} from '../../../shared/lib/currency'
import { DashboardChip } from '../../admin/components/dashboard-kit'
import type { TutorPerformanceMetrics } from '../types/tutor-dashboard'

export function TutorDashboardHero({
  metrics,
  periodPicker,
}: {
  metrics?: TutorPerformanceMetrics
  periodPicker: ReactNode
}) {
  const kpis = metrics?.kpis
  const hours = kpis?.hoursTaught.current ?? 0

  const stats: HeroStat[] = [
    {
      id: 'pay',
      label: 'Expected pay',
      icon: Wallet,
      value: kpis ? (
        <span title={formatCurrencyAmount(kpis.expectedPay.current)}>
          {formatCurrencyCompact(kpis.expectedPay.current)}
        </span>
      ) : (
        '–'
      ),
      caption: kpis
        ? `Last period: ${formatCurrencyCompact(kpis.expectedPay.previous)}`
        : undefined,
    },
    {
      id: 'sessions',
      label: 'Classes taught',
      icon: BookOpen,
      value: kpis ? kpis.finishedSessions.current.toLocaleString('en-US') : '–',
      caption: kpis
        ? `${hours.toLocaleString('en-US', { maximumFractionDigits: 1 })} hours of teaching`
        : undefined,
    },
    {
      id: 'attendance',
      label: 'Student attendance',
      icon: UserCheck,
      value: kpis ? `${kpis.studentAttendanceRate.current}%` : '–',
      caption: kpis ? 'Students who came to class' : undefined,
    },
  ]

  return (
    <PageHero
      eyebrow="My teaching"
      title="My Performance"
      description="How much you have taught and the pay you can expect for this pay period."
      theme="mist"
      pattern="rings"
      actions={periodPicker}
      stats={stats}
    >
      {metrics?.period.label ? (
        <DashboardChip className="bg-white/80 text-ink">
          Pay period: {metrics.period.label}
        </DashboardChip>
      ) : null}
    </PageHero>
  )
}
