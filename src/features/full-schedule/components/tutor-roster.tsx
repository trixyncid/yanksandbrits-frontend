import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { CalendarX2, MapPin, Search, SearchX, Shuffle } from 'lucide-react'
import { useMemo, useState } from 'react'

import { EmptyState, ListErrorState } from '../../../shared/components/page'
import { Button } from '../../../shared/components/ui/button'
import { Input } from '../../../shared/components/ui/input'
import { Select } from '../../../shared/components/ui/select'
import { cn } from '../../../shared/lib/cn'
import { scheduleQueryKeys } from '../../schedules/api/schedule-query-keys'
import {
  fetchAllBranchesDaySchedule,
  hourFromIso,
  type DayScheduleRow,
} from '../../schedules/api/schedules-api'
import { formatHourPill } from '../lib/map-tutor-day-sessions'
import { mapScheduleStatusFromApi } from '../../schedules/types/schedule'

type TutorGroup = {
  key: string
  name: string
  homeBranch: string | null
  sessions: DayScheduleRow[]
  branchCount: number
}

const clock = (iso: string | null) => (iso ? formatHourPill(hourFromIso(iso)) : '—')

const isAway = (row: DayScheduleRow) =>
  row.branch_id != null &&
  row.tutor_branch_id != null &&
  row.branch_id !== row.tutor_branch_id

function who(row: DayScheduleRow) {
  if (row.training_id) return `Training ${row.training_tutor ?? 'a tutor'}`
  return (
    row.student_group?.trim() ||
    row.student?.trim() ||
    row.description?.trim() ||
    '—'
  )
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('')
}

export function TutorRoster({
  selectedDate,
  onSessionClick,
}: {
  selectedDate: Date
  onSessionClick?: (row: DayScheduleRow) => void
}) {
  const dateKey = format(selectedDate, 'yyyy-MM-dd')
  const [branch, setBranch] = useState('')
  const [search, setSearch] = useState('')

  const query = useQuery({
    queryKey: scheduleQueryKeys.day({ date: dateKey, branchId: 'all' }),
    queryFn: () => fetchAllBranchesDaySchedule(dateKey),
  })
  const rows = useMemo(() => query.data ?? [], [query.data])

  // Branch options come from the day's sessions, so no branch-list access is needed.
  const branches = useMemo(() => {
    const names = new Map<string, string>()
    for (const row of rows) {
      if (row.branch_id != null) names.set(String(row.branch_id), row.branch ?? '—')
    }
    return [...names].sort((a, b) => a[1].localeCompare(b[1]))
  }, [rows])

  const groups = useMemo(() => {
    const needle = search.trim().toLowerCase()
    const byTutor = new Map<string, TutorGroup>()
    for (const row of rows) {
      if (branch && String(row.branch_id) !== branch) continue
      if (
        needle &&
        ![row.tutor, row.program, row.student, row.student_group, row.classroom]
          .join(' ')
          .toLowerCase()
          .includes(needle)
      ) {
        continue
      }
      const key = row.tutor_id == null ? 'none' : String(row.tutor_id)
      const group = byTutor.get(key) ?? {
        key,
        name: row.tutor ?? 'No tutor assigned',
        homeBranch: row.tutor_branch ?? null,
        sessions: [],
        branchCount: 0,
      }
      group.sessions.push(row)
      byTutor.set(key, group)
    }
    const list = [...byTutor.values()]
    for (const group of list) {
      group.sessions.sort((a, b) =>
        (a.start_time ?? '').localeCompare(b.start_time ?? ''),
      )
      group.branchCount = new Set(group.sessions.map((s) => s.branch_id)).size
    }
    // Unassigned sessions first (they need action), then tutors by first class.
    return list.sort((a, b) =>
      a.key === 'none'
        ? -1
        : b.key === 'none'
          ? 1
          : (a.sessions[0]?.start_time ?? '').localeCompare(
              b.sessions[0]?.start_time ?? '',
            ),
    )
  }, [rows, branch, search])

  const shownSessions = groups.reduce((sum, g) => sum + g.sessions.length, 0)
  const awayCount = groups.reduce(
    (sum, g) => sum + g.sessions.filter(isAway).length,
    0,
  )
  const filtered = Boolean(branch || search.trim())

  return (
    <div className="space-y-4">
      <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
        <label className="relative min-w-0 flex-1">
          <span className="sr-only">Search tutor, student or program</span>
          <Search
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 size-4 -translate-y-1/2 text-slate-400"
          />
          <Input
            type="search"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            placeholder="Search tutor, student or program"
            className="h-11 pl-10"
          />
        </label>
        <Select
          value={branch}
          aria-label="Filter by branch"
          onChange={(event) => setBranch(event.target.value)}
          containerClassName="w-full sm:w-56"
          className="h-11 rounded-full"
        >
          <option value="">All branches</option>
          {branches.map(([id, name]) => (
            <option key={id} value={id}>
              {name}
            </option>
          ))}
        </Select>
      </div>

      {query.isSuccess ? (
        <p className="px-1 text-sm text-slate-500" aria-live="polite">
          <span className="font-semibold text-ink tabular-nums">
            {groups.filter((g) => g.key !== 'none').length}
          </span>{' '}
          tutors teaching ·{' '}
          <span className="font-semibold text-ink tabular-nums">
            {shownSessions}
          </span>{' '}
          sessions
          {awayCount > 0 ? (
            <>
              {' '}
              ·{' '}
              <span className="font-semibold text-amber-700 tabular-nums">
                {awayCount}
              </span>{' '}
              outside the tutor's home branch
            </>
          ) : null}
        </p>
      ) : null}

      {query.isLoading ? (
        <div
          className="grid gap-3 md:grid-cols-2 xl:grid-cols-3"
          aria-busy="true"
          aria-label="Loading tutor schedules"
        >
          {Array.from({ length: 6 }).map((_, index) => (
            <div key={index} className="h-44 animate-pulse rounded-3xl bg-canvas" />
          ))}
        </div>
      ) : query.isError ? (
        <ListErrorState
          title="Unable to load tutor schedules"
          description="Something went wrong while fetching this day. Try again or pick another day."
          onRetry={() => void query.refetch()}
        />
      ) : groups.length === 0 ? (
        filtered ? (
          <EmptyState
            icon={SearchX}
            title="No sessions match"
            description="Try another name, or show every branch."
            className="bg-canvas"
            action={
              <Button
                variant="secondary"
                onClick={() => {
                  setSearch('')
                  setBranch('')
                }}
              >
                Clear filters
              </Button>
            }
          />
        ) : (
          <EmptyState
            icon={CalendarX2}
            title="No classes on this day"
            description="No tutor is teaching in any branch. Pick another day."
            className="bg-canvas"
          />
        )
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
          {groups.map((group) => (
            <li
              key={group.key}
              className={cn(
                'flex flex-col rounded-3xl border border-slate-100 bg-white p-4',
                group.key === 'none' && 'border-rose-200 bg-rose-50/40',
              )}
            >
              <div className="flex items-center gap-3">
                <span
                  aria-hidden
                  className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-sm font-bold text-brand-700"
                >
                  {group.key === 'none' ? '?' : initials(group.name)}
                </span>
                <div className="min-w-0 flex-1">
                  <p className="truncate font-bold text-ink">{group.name}</p>
                  <p className="truncate text-xs text-slate-500">
                    {group.homeBranch
                      ? `Home: ${group.homeBranch}`
                      : group.key === 'none'
                        ? 'Assign a tutor to these sessions'
                        : 'No home branch'}
                  </p>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-lg leading-none font-bold text-ink tabular-nums">
                    {group.sessions.length}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    session{group.sessions.length === 1 ? '' : 's'}
                  </p>
                </div>
              </div>

              {group.branchCount > 1 ? (
                <p className="mt-3 inline-flex w-fit items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                  <Shuffle className="size-3.5" aria-hidden />
                  Teaches in {group.branchCount} branches today
                </p>
              ) : null}

              <ol className="mt-3 space-y-2">
                {group.sessions.map((row) => {
                  const status = mapScheduleStatusFromApi(row.status)
                  const away = isAway(row)
                  const body = (
                    <>
                      <span
                        aria-hidden
                        className="w-1 self-stretch rounded-full"
                        style={{
                          backgroundColor:
                            row.program_background_color || '#94A3B8',
                        }}
                      />
                      <span className="w-[4.75rem] shrink-0 pt-0.5 text-xs font-semibold text-ink tabular-nums">
                        {clock(row.start_time)}
                        <span className="block font-normal text-slate-500">
                          {clock(row.end_time)}
                        </span>
                      </span>
                      <span className="min-w-0 flex-1">
                        <span
                          className={cn(
                            'block truncate text-sm font-semibold text-ink',
                            status === 'cancelled' && 'line-through',
                          )}
                        >
                          {row.program ?? 'Class'}
                        </span>
                        <span className="block truncate text-xs text-slate-600">
                          {who(row)}
                        </span>
                        <span
                          className={cn(
                            'mt-1 flex items-center gap-1 text-xs',
                            away ? 'font-semibold text-amber-800' : 'text-slate-500',
                          )}
                        >
                          <MapPin className="size-3.5 shrink-0" aria-hidden />
                          <span className="truncate">
                            {[row.branch, row.classroom].filter(Boolean).join(' · ') || '—'}
                          </span>
                          {away ? <span className="sr-only">(other branch)</span> : null}
                        </span>
                      </span>
                      {status !== 'ongoing' ? (
                        <span
                          className={cn(
                            'shrink-0 rounded-full px-2 py-0.5 text-[11px] font-semibold',
                            status === 'finished'
                              ? 'bg-emerald-50 text-emerald-700'
                              : 'bg-rose-50 text-rose-700',
                          )}
                        >
                          {status === 'finished' ? 'Done' : 'Cancelled'}
                        </span>
                      ) : null}
                    </>
                  )
                  const rowClass = cn(
                    'flex w-full items-start gap-2.5 rounded-2xl p-2 text-left',
                    status === 'cancelled' && 'opacity-60',
                  )
                  return (
                    <li key={row.id}>
                      {onSessionClick ? (
                        <button
                          type="button"
                          onClick={() => onSessionClick(row)}
                          className={cn(
                            rowClass,
                            'transition hover:bg-canvas focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none',
                          )}
                        >
                          {body}
                        </button>
                      ) : (
                        <div className={rowClass}>{body}</div>
                      )}
                    </li>
                  )
                })}
              </ol>
            </li>
          ))}
        </ul>
      )}
    </div>
  )
}
