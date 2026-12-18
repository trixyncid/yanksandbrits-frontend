import { useQuery, useQueryClient } from '@tanstack/react-query'
import { CalendarX2, ChevronDown, GraduationCap, MapPin, Users } from 'lucide-react'
import { useState } from 'react'
import { EmptyState, ListErrorState } from '../../../shared/components/page'
import { cn } from '../../../shared/lib/cn'
import { AttendanceSheet } from '../../schedules/components/attendance-sheet'
import {
  fetchTutorClassStudents,
  jakartaHourFromIso,
  toggleTutorClassStudent,
} from '../api/tutor-schedule-api'
import type { TutorDaySession } from '../lib/map-tutor-day-sessions'

type Badge = { label: string; className: string } | null

/** The tutor marks who came. Closed by default so the day stays easy to scan. */
function WhoCame({ sessionId }: { sessionId: string }) {
  const [open, setOpen] = useState(false)
  const queryClient = useQueryClient()
  const queryKey = ['tutor-portal', 'schedules', 'students', sessionId]
  const studentsQuery = useQuery({
    queryKey,
    queryFn: () => fetchTutorClassStudents(sessionId),
    enabled: open,
  })
  return (
    <div className="pt-1">
      <button
        type="button"
        aria-expanded={open}
        onClick={() => setOpen((value) => !value)}
        className="inline-flex h-9 items-center gap-1.5 rounded-full bg-canvas px-3.5 text-sm font-semibold text-ink transition hover:bg-ink hover:text-white focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none"
      >
        Who came?
        <ChevronDown
          className={cn('size-4 transition', open && 'rotate-180')}
          aria-hidden
        />
      </button>
      {open ? (
        <div className="mt-2 rounded-2xl bg-canvas p-2">
          {studentsQuery.isLoading ? (
            <p className="px-2 py-1 text-sm text-slate-500">Loading students…</p>
          ) : studentsQuery.isError ? (
            <p className="px-2 py-1 text-sm text-rose-600">
              We couldn't load the students. Close this and try again.
            </p>
          ) : (
            <AttendanceSheet
              students={studentsQuery.data ?? []}
              onToggle={async (attendanceId) => {
                const present = await toggleTutorClassStudent(attendanceId)
                void queryClient.invalidateQueries({ queryKey })
                return present
              }}
            />
          )}
        </div>
      ) : null}
    </div>
  )
}

/** One plain word for where a class stands, so nobody has to read a timeline. */
function badgeFor(
  session: TutorDaySession,
  viewingToday: boolean,
  nowHour: number,
  nextId: string | undefined,
): Badge {
  if (session.status === 'cancelled') {
    return { label: 'Cancelled', className: 'bg-rose-100 text-rose-800' }
  }
  if (session.status === 'finished') {
    return { label: 'Done', className: 'bg-slate-100 text-slate-700' }
  }
  if (viewingToday && session.startHour <= nowHour && nowHour < session.endHour) {
    return { label: 'Happening now', className: 'bg-emerald-100 text-emerald-800' }
  }
  if (session.id === nextId) {
    return { label: 'Next', className: 'bg-brand-100 text-brand-800' }
  }
  return null
}

export function TutorDayAgenda({
  sessions,
  viewingToday,
  isLoading,
  isError,
  onRetry,
}: {
  sessions: TutorDaySession[]
  viewingToday: boolean
  isLoading: boolean
  isError: boolean
  onRetry: () => void
}) {
  if (isLoading) {
    return (
      <div className="space-y-3" aria-busy="true" aria-label="Loading your classes">
        {[0, 1, 2].map((index) => (
          <div key={index} className="h-28 animate-pulse rounded-3xl bg-canvas" />
        ))}
      </div>
    )
  }
  if (isError) {
    return (
      <ListErrorState
        title="We couldn't load your classes"
        description="Please check your internet connection and try again."
        onRetry={onRetry}
      />
    )
  }
  if (sessions.length === 0) {
    return (
      <EmptyState
        icon={CalendarX2}
        title="No classes on this day"
        description="Enjoy the free time, or pick another day to see your classes."
        className="bg-canvas"
      />
    )
  }

  const nowIso = new Date().toISOString()
  const nowHour = jakartaHourFromIso(nowIso)
  const nextId = viewingToday
    ? sessions.find(
        (session) => session.status === 'ongoing' && session.startHour > nowHour,
      )?.id
    : undefined

  return (
    <ol className="space-y-3">
      {sessions.map((session) => {
        const badge = badgeFor(session, viewingToday, nowHour, nextId)
        const cancelled = session.status === 'cancelled'
        const done = session.status === 'finished'
        return (
          <li
            key={session.id}
            className={cn(
              'flex gap-3 rounded-3xl border bg-white p-4 sm:gap-4 sm:p-5',
              badge?.label === 'Happening now' || badge?.label === 'Next'
                ? 'border-brand-200 shadow-sm'
                : 'border-slate-100',
              (cancelled || done) && 'bg-canvas/50',
            )}
          >
            <span
              aria-hidden
              className="w-1.5 shrink-0 rounded-full"
              style={{ backgroundColor: session.accentColor }}
            />
            <div className="w-20 shrink-0 sm:w-24">
              <p className="text-lg leading-tight font-bold text-ink tabular-nums">
                {session.startTimeLabel}
              </p>
              <p className="text-sm text-slate-500 tabular-nums">
                to {session.endTimeLabel}
              </p>
            </div>
            <div className="min-w-0 flex-1 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p
                  className={cn(
                    'text-base font-bold text-ink',
                    cancelled && 'line-through',
                  )}
                >
                  {session.title}
                </p>
                {badge ? (
                  <span
                    className={cn(
                      'rounded-full px-2.5 py-0.5 text-xs font-semibold',
                      badge.className,
                    )}
                  >
                    {badge.label}
                  </span>
                ) : null}
              </div>
              <p className="flex items-center gap-1.5 text-sm text-slate-700">
                {session.isTraining ? (
                  <GraduationCap className="size-4 shrink-0 text-violet-600" aria-hidden />
                ) : (
                  <Users className="size-4 shrink-0 text-slate-400" aria-hidden />
                )}
                <span className="min-w-0">{session.subtitle}</span>
              </p>
              <p className="flex items-start gap-1.5 text-sm text-slate-700">
                <MapPin className="mt-0.5 size-4 shrink-0 text-slate-400" aria-hidden />
                <span className="min-w-0">
                  {session.branch ? (
                    <>
                      <span className="font-semibold text-ink">{session.branch}</span>
                      {session.room ? `, ${session.room}` : null}
                    </>
                  ) : (
                    session.room ?? session.classroom
                  )}
                </span>
              </p>
              {/* Attendance opens once the class has started. */}
              {!session.isTraining &&
              !cancelled &&
              Date.parse(session.startAt) <= Date.parse(nowIso) ? (
                <WhoCame sessionId={session.id} />
              ) : null}
            </div>
          </li>
        )
      })}
    </ol>
  )
}
