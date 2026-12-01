import { Link } from '@tanstack/react-router'
import { format } from 'date-fns'
import { ArrowRight, CalendarDays, MapPin } from 'lucide-react'

import { cn } from '../../../shared/lib/cn'
import { DashboardPanel } from '../../admin/components/dashboard-section'
import { jakartaHourFromIso } from '../../full-schedule/api/tutor-schedule-api'
import { useTutorDayScheduleQuery } from '../../full-schedule/hooks/use-tutor-day-schedule-query'

/** The first thing a tutor needs: what is on today, and where the next class is. */
export function TutorTodayCard({ className }: { className?: string }) {
  const query = useTutorDayScheduleQuery(format(new Date(), 'yyyy-MM-dd'))
  const sessions = (query.data ?? []).filter((s) => s.status !== 'cancelled')
  const nowHour = jakartaHourFromIso(new Date().toISOString())
  const next = sessions.find(
    (s) => s.status === 'ongoing' && s.endHour > nowHour,
  )
  const nowLive = next && next.startHour <= nowHour

  let headline = 'Loading today’s classes…'
  if (query.isError) headline = 'We couldn’t load today’s classes.'
  else if (query.isSuccess) {
    headline =
      sessions.length === 0
        ? 'You have no classes today.'
        : `You have ${sessions.length} class${sessions.length === 1 ? '' : 'es'} today.`
  }

  return (
    <DashboardPanel className={cn('gap-4 sm:flex-row sm:items-center', className)}>
      <span className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-brand-50 text-brand-700">
        <CalendarDays className="size-6" aria-hidden />
      </span>
      <div className="min-w-0 flex-1">
        <p className="text-lg font-bold text-ink">{headline}</p>
        {next ? (
          <p className="mt-1 text-sm text-slate-700">
            <span className="font-semibold">
              {nowLive ? 'Happening now' : `Next at ${next.startTimeLabel}`}:
            </span>{' '}
            {next.title} with {next.subtitle}
            <span className="mt-0.5 flex items-center gap-1 text-slate-600">
              <MapPin className="size-4 shrink-0 text-slate-400" aria-hidden />
              {next.branch ? `${next.branch}${next.room ? `, ${next.room}` : ''}` : next.classroom}
            </span>
          </p>
        ) : query.isSuccess && sessions.length > 0 ? (
          <p className="mt-1 text-sm text-slate-600">All of today’s classes are finished.</p>
        ) : null}
      </div>
      <Link
        to="/full-schedule"
        className="inline-flex h-12 shrink-0 items-center justify-center gap-2 rounded-full bg-ink px-5 text-sm font-semibold text-white transition hover:bg-ink-soft focus-visible:ring-2 focus-visible:ring-ink/30 focus-visible:outline-none"
      >
        See my schedule
        <ArrowRight className="size-4" aria-hidden />
      </Link>
    </DashboardPanel>
  )
}
