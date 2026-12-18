import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { AlarmClockOff, Check } from 'lucide-react'
import { useState } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { Button } from '../../../shared/components/ui/button'
import { notify } from '../../../shared/lib/notify'
import { useModulePermissions } from '../../auth/hooks/use-permissions'
import { studentQueryKeys } from '../../students/api/student-query-keys'
import {
  setTrainingSessionStatus,
  tutorTrainingQueryKeys,
} from '../../tutor-training/api/tutor-training-api'
import {
  fetchOverdueSessions,
  markClassFinished,
  type DayScheduleRow,
} from '../api/schedules-api'
import { scheduleQueryKeys } from '../api/schedule-query-keys'

function when(row: DayScheduleRow) {
  if (!row.start_time) return ''
  const day = new Intl.DateTimeFormat('en-GB', {
    timeZone: 'Asia/Jakarta',
    weekday: 'short',
    day: 'numeric',
    month: 'short',
  }).format(new Date(row.start_time))
  const time = (iso: string | null) =>
    iso
      ? new Intl.DateTimeFormat('en-GB', {
          timeZone: 'Asia/Jakarta',
          hour: '2-digit',
          minute: '2-digit',
        }).format(new Date(iso))
      : ''
  return `${day}, ${time(row.start_time)}–${time(row.end_time)}`
}

/**
 * Classes that ended but nobody marked finished. They are not paid and do not
 * count toward the student's hours until someone closes them, so they sit at
 * the top of the schedule until they are dealt with.
 */
export function OverdueSessionsPanel({
  onOpen,
}: {
  /** Opens the class to take attendance, cancel it or fix its details. */
  onOpen: (row: DayScheduleRow) => void
}) {
  // Classes need the schedule permission; a trainer's own training sessions do not.
  const { canChange } = useModulePermissions('schedules')
  const queryClient = useQueryClient()
  const [showAll, setShowAll] = useState(false)
  const overdueQuery = useQuery({
    queryKey: scheduleQueryKeys.overdue(),
    queryFn: fetchOverdueSessions,
  })
  const finish = useMutation({
    mutationFn: (row: DayScheduleRow) =>
      row.training_id
        ? setTrainingSessionStatus(String(row.id), 'done')
        : markClassFinished(String(row.id)),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: ['tutor-portal', 'schedules'] }),
        queryClient.invalidateQueries({ queryKey: studentQueryKeys.all }),
        queryClient.invalidateQueries({ queryKey: tutorTrainingQueryKeys.all }),
      ])
      notify('success', {
        title: 'Marked finished',
        description: 'It now counts toward pay.',
      })
    },
    onError: (error) =>
      notify('error', {
        title: 'Unable to mark it finished',
        description: getApiErrorMessage(error),
      }),
  })

  const count = overdueQuery.data?.count ?? 0
  const sessions = overdueQuery.data?.sessions ?? []
  if (count === 0) return null
  const shown = showAll ? sessions : sessions.slice(0, 3)

  return (
    <section className="animate-in fade-in slide-in-from-bottom-2 rounded-[1.75rem] bg-amber-50 p-4 sm:p-5">
      <div className="flex items-start gap-3">
        <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-white text-amber-600">
          <AlarmClockOff className="size-[1.1rem]" />
        </span>
        <div>
          <h2 className="text-base font-bold tracking-tight text-ink">
            {count === 1
              ? '1 session has ended but is not marked finished'
              : `${count} sessions have ended but are not marked finished`}
          </h2>
          <p className="mt-0.5 text-sm text-slate-600">
            Only finished classes and training sessions are paid. Mark each one
            finished, or open a class to mark who was absent or cancel it.
          </p>
        </div>
      </div>

      <ul className="mt-4 space-y-2">
        {shown.map((row) => (
          <li
            key={row.id}
            className="flex flex-col gap-3 rounded-2xl bg-white px-4 py-3 sm:flex-row sm:items-center"
          >
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-ink">
                {row.training_id
                  ? `Training ${row.training_tutor ?? 'a tutor'}`
                  : row.student_group || row.student || 'Class'}
                <span className="font-normal text-slate-500">
                  {row.program ? ` · ${row.program}` : ''}
                </span>
              </p>
              <p className="mt-0.5 text-xs text-slate-500">
                {[when(row), row.tutor, row.branch, row.classroom]
                  .filter(Boolean)
                  .join(' · ')}
              </p>
            </div>
            <div className="flex shrink-0 gap-2">
              <Button
                size="sm"
                disabled={finish.isPending}
                onClick={() => finish.mutate(row)}
              >
                <Check className="size-3.5" />
                Mark finished
              </Button>
              {/* Training sessions are changed from the tutor's Training tab. */}
              {!row.training_id && canChange ? (
                <Button size="sm" variant="soft" onClick={() => onOpen(row)}>
                  Open
                </Button>
              ) : null}
            </div>
          </li>
        ))}
      </ul>
      {sessions.length > 3 ? (
        <button
          type="button"
          className="mt-3 rounded-full px-2 py-1 text-sm font-semibold text-amber-800 hover:underline focus-visible:ring-2 focus-visible:ring-amber-300 focus-visible:outline-none"
          onClick={() => setShowAll((value) => !value)}
        >
          {showAll
            ? 'Show fewer'
            : `Show ${sessions.length - 3} more${count > sessions.length ? ` (of ${count})` : ''}`}
        </button>
      ) : null}
    </section>
  )
}
