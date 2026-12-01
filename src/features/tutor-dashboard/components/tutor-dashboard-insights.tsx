import { format, parseISO } from 'date-fns'
import {
  BarChart3,
  CalendarX2,
} from 'lucide-react'

import { DashboardColumnChart } from '../../admin/components/dashboard-charts'
import { DashboardChip } from '../../admin/components/dashboard-kit'
import {
  DashboardCardHeader,
  DashboardEmptyState,
  DashboardPanel,
} from '../../admin/components/dashboard-section'
import type { TutorPerformanceMetrics } from '../types/tutor-dashboard'

function highlightWeekIndex(
  weeklyData: { label: string; value: number }[],
) {
  if (weeklyData.length === 0) return 0
  let best = 0
  for (let i = 1; i < weeklyData.length; i += 1) {
    if (weeklyData[i].value >= weeklyData[best].value) best = i
  }
  return best
}

export function TutorDashboardInsights({
  metrics,
  className,
}: {
  metrics: TutorPerformanceMetrics
  className?: string
}) {
  // A long period has dozens of weeks; only the last 8 stay readable.
  const weeklyData = metrics.weeklyTrend.slice(-8).map((item) => ({
    label: item.label.replace(/–.*/, '').trim(),
    value: item.sessions,
  }))
  const peakIndex = highlightWeekIndex(weeklyData)
  const hasSessions = weeklyData.some((item) => item.value > 0)

  const programItems = metrics.programMix.slice(0, 4)

  return (
    <DashboardPanel variant="plump" className={className}>
      <DashboardCardHeader
        title="Classes per week"
        description="Classes you finished in the last 8 weeks."
        icon={<BarChart3 className="size-4" />}
        action={
          hasSessions ? (
            <DashboardChip tone="brand">
              Busiest week: {weeklyData[peakIndex]?.label}
            </DashboardChip>
          ) : null
        }
      />

      <div className="flex flex-1 flex-col justify-end">
        {hasSessions ? (
          <DashboardColumnChart
            data={weeklyData}
            highlightIndex={peakIndex}
            showValueOnHighlight
            className="min-h-[200px]"
          />
        ) : (
          <DashboardEmptyState message="No finished classes yet. They show up here once a class is marked finished." />
        )}
      </div>

      {programItems.length > 0 ? (
        <div className="mt-5">
          <p className="text-xs font-semibold text-slate-500">Programs you teach most</p>
          <ul className="mt-2 grid gap-2 sm:grid-cols-2">
            {programItems.map((item) => (
              <li
                key={`${item.programId ?? item.title}`}
                className="flex items-center justify-between gap-2 rounded-2xl bg-canvas/70 px-3.5 py-2.5"
              >
                <span className="min-w-0 truncate text-sm font-semibold text-ink">
                  {item.title}
                </span>
                <span className="shrink-0 text-sm text-slate-600 tabular-nums">
                  {item.sessions} class{item.sessions === 1 ? '' : 'es'} · {item.hours} hrs
                </span>
              </li>
            ))}
          </ul>
        </div>
      ) : null}
    </DashboardPanel>
  )
}

export function TutorDashboardCancellations({
  metrics,
  className,
}: {
  metrics: TutorPerformanceMetrics
  className?: string
}) {
  return (
    <DashboardPanel className={className}>
      <DashboardCardHeader
        title="Cancelled classes"
        description="Your most recent classes that did not happen."
        icon={<CalendarX2 className="size-4" />}
        action={
          metrics.cancellations.length > 0 ? (
            <DashboardChip>{metrics.cancellations.length}</DashboardChip>
          ) : null
        }
      />
      {metrics.cancellations.length === 0 ? (
        <DashboardEmptyState message="No cancelled classes in this period." />
      ) : (
        <ul className="space-y-2">
          {metrics.cancellations.map((item) => (
            <li
              key={item.id}
              className="flex items-center gap-3 rounded-3xl bg-canvas/70 px-3 py-2.5"
            >
              <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-rose-500">
                <CalendarX2 className="size-4" />
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-semibold text-ink">
                  {item.program}
                </p>
                <p className="mt-0.5 truncate text-xs text-slate-500">
                  {item.subject}
                  {item.subjectType === 'group' ? ' (group)' : ''}
                  {item.startTime ? ` · ${format(parseISO(item.startTime), 'h:mm a').toLowerCase()}` : ''}
                </p>
              </div>
              <span className="shrink-0 rounded-full bg-white px-2.5 py-1 text-xs font-semibold text-slate-600 tabular-nums">
                {item.date ? format(parseISO(item.date), 'EEE, d MMM') : '—'}
              </span>
            </li>
          ))}
        </ul>
      )}
    </DashboardPanel>
  )
}
