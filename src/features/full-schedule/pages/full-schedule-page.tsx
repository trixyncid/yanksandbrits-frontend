import {
  endOfMonth,
  format,
  isSameDay,
  startOfDay,
  startOfMonth,
} from 'date-fns'
import {
  CalendarDays,
  DoorOpen,
  Building2,
  MousePointerClick,
  Timer,
  UserRound,
  Users,
} from 'lucide-react'
import { useMemo, useState } from 'react'

import type { TimetableColumn } from '../../../shared/components/timetable'
import {
  EmptyState,
  ListErrorState,
  PageHero,
} from '../../../shared/components/page'
import { Select } from '../../../shared/components/ui/select'
import { AdminShell } from '../../admin/components/admin-shell'
import {
  useAuthUser,
  useIsAcademicLeader,
  useIsTutor,
  useModulePermissions,
} from '../../auth/hooks/use-permissions'
import { hasAuthRole } from '../../auth/types/auth'
import { cn } from '../../../shared/lib/cn'
import { useBranchesQuery } from '../../branches/hooks/use-branches-query'
import { ScheduleFormDialog } from '../../schedules/components/schedule-form-dialog'
import { useScheduleDialogState } from '../../schedules/components/use-schedule-dialog-state'
import { useDayScheduleQuery } from '../../schedules/hooks/use-day-schedule-query'
import {
  mapDayRowsToWeekEvents,
  weekEventToTimetableEvent,
} from '../../schedules/lib/map-week-schedule-events'
import { AdminWeekCalendar } from '../components/admin-week-calendar'
import { AdminWeekToolbar } from '../components/admin-week-toolbar'
import { TutorMonthCalendar } from '../components/tutor-month-calendar'
import { buildTutorMonthMarkers } from '../lib/tutor-month-markers'
import { useTutorDayScheduleQuery } from '../hooks/use-tutor-day-schedule-query'
import { useTutorScheduleRangeQuery } from '../hooks/use-tutor-schedule-range-query'
import { OverdueSessionsPanel } from '../../schedules/components/overdue-sessions-panel'
import { TutorSwitchRequestsPanel } from '../../schedules/components/tutor-switch-requests-panel'
import type { DayScheduleRow } from '../../schedules/api/schedules-api'
import { TutorDayAgenda } from '../components/tutor-day-agenda'
import { WhatsappScheduleButton } from '../components/whatsapp-schedule-dialog'
import { TutorRoster } from '../components/tutor-roster'

const ALL_BRANCHES_OPEN = true

type ScheduleView = 'mine' | 'tutors' | 'rooms'

const VIEW_LABELS: Record<
  ScheduleView,
  { label: string; icon: typeof CalendarDays }
> = {
  mine: { label: 'My schedule', icon: UserRound },
  tutors: { label: 'Tutors', icon: Users },
  rooms: { label: 'Rooms', icon: DoorOpen },
}

function ViewSwitcher({
  views,
  value,
  onChange,
}: {
  views: ScheduleView[]
  value: ScheduleView
  onChange: (view: ScheduleView) => void
}) {
  if (views.length < 2) return null
  return (
    <div
      role="tablist"
      aria-label="Schedule view"
      className="inline-flex w-full gap-1 rounded-full bg-white p-1 shadow-sm sm:w-auto"
    >
      {views.map((view) => {
        const { label, icon: Icon } = VIEW_LABELS[view]
        const active = view === value
        return (
          <button
            key={view}
            type="button"
            role="tab"
            aria-selected={active}
            onClick={() => onChange(view)}
            className={cn(
              'inline-flex h-10 flex-1 items-center justify-center gap-1.5 rounded-full px-4 text-sm font-semibold transition sm:flex-none',
              'focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none',
              active ? 'bg-ink text-white' : 'text-slate-600 hover:bg-canvas',
            )}
          >
            <Icon className="size-4" aria-hidden />
            {label}
          </button>
        )
      })}
    </div>
  )
}

export default function FullSchedulePage() {
  const user = useAuthUser()
  const isTutor = useIsTutor()
  const isAcademicLeader = useIsAcademicLeader()
  const schedulePerms = useModulePermissions('schedules')
  const classroomPerms = useModulePermissions('classrooms')
  // Mirrors the API. shortcut: all branches are open to every staff member
  // (ALL_BRANCHES_OPEN in api/users/roles.py); restore the role check below if
  // that is turned off.
  const canPickAnyBranch =
    ALL_BRANCHES_OPEN ||
    Boolean(user?.is_superuser) ||
    isAcademicLeader ||
    hasAuthRole(user, 'branch-manager') ||
    hasAuthRole(user, 'finance')
  // Matches the API: a plain academic leader only sees tutors sharing a subject.
  const subjectLimited =
    isAcademicLeader &&
    !user?.is_superuser &&
    !['branch-manager', 'finance', 'systemadmin'].some((code) =>
      hasAuthRole(user, code),
    )
  const leaderSubjects = subjectLimited ? (user?.subjects ?? []) : []
  const views: ScheduleView[] = [
    ...(isTutor ? (['mine'] as const) : []),
    ...(schedulePerms.canView && canPickAnyBranch ? (['tutors'] as const) : []),
    ...(schedulePerms.canView && classroomPerms.canView
      ? (['rooms'] as const)
      : []),
  ]
  // Leaders open on who-teaches-where; people who book sessions open on rooms.
  const defaultView: ScheduleView =
    isAcademicLeader && views.includes('tutors')
      ? 'tutors'
      : schedulePerms.canAdd && views.includes('rooms')
        ? 'rooms'
        : (views[0] ?? 'mine')
  const [pickedView, setView] = useState<ScheduleView | null>(null)
  const view = pickedView && views.includes(pickedView) ? pickedView : defaultView
  const switcher = (
    <ViewSwitcher views={views} value={view} onChange={setView} />
  )
  const [selectedDate, setSelectedDate] = useState(() => startOfDay(new Date()))
  // People who book sessions also tell tutors about them.
  const whatsappButton = schedulePerms.canAdd ? (
    <WhatsappScheduleButton selectedDate={selectedDate} />
  ) : null
  const [visibleMonth, setVisibleMonth] = useState(() =>
    startOfMonth(new Date()),
  )
  const [selectedBranchId, setSelectedBranchId] = useState('')
  const scheduleDialog = useScheduleDialogState()

  // Only the Rooms view needs the branch list (other roles may not read it).
  const branchesQuery = useBranchesQuery({}, view === 'rooms')
  const homeBranchId = user?.branch_id != null ? String(user.branch_id) : ''
  const branches = useMemo(() => {
    const all = branchesQuery.data?.data ?? []
    // Branch-locked staff only get their own branch (others would be refused).
    return canPickAnyBranch || !homeBranchId
      ? all
      : all.filter((branch) => String(branch.id) === homeBranchId)
  }, [branchesQuery.data?.data, canPickAnyBranch, homeBranchId])
  // Staff start on their home branch, else the main branch.
  const defaultBranchId =
    branches.find((branch) => String(branch.id) === homeBranchId)?.id ??
    branches.find((branch) => branch.isMain)?.id ??
    branches[0]?.id ??
    ''
  const branchId = selectedBranchId || defaultBranchId

  const dateKey = format(selectedDate, 'yyyy-MM-dd')
  const monthStartKey = format(startOfMonth(visibleMonth), 'yyyy-MM-dd')
  const monthEndKey = format(endOfMonth(visibleMonth), 'yyyy-MM-dd')
  const branchLabel =
    branches.find((branch) => branch.id === branchId)?.name ?? 'Select branch'

  const staffScheduleQuery = useDayScheduleQuery(
    view === 'rooms' && branchId
      ? {
          date: dateKey,
          branchId,
        }
      : null,
  )

  const showMine = view === 'mine'
  const tutorScheduleQuery = useTutorDayScheduleQuery(showMine ? dateKey : null)
  const monthRangeQuery = useTutorScheduleRangeQuery(
    showMine ? monthStartKey : null,
    showMine ? monthEndKey : null,
  )

  const classrooms = staffScheduleQuery.data?.columns ?? []
  const dayEvents = useMemo(
    () =>
      mapDayRowsToWeekEvents(staffScheduleQuery.data?.rows ?? [], dateKey),
    [staffScheduleQuery.data?.rows, dateKey],
  )

  const tutorSessions = useMemo(
    () => tutorScheduleQuery.data ?? [],
    [tutorScheduleQuery.data],
  )
  const monthSessions = useMemo(
    () => monthRangeQuery.data ?? [],
    [monthRangeQuery.data],
  )
  const monthMarkers = useMemo(
    () => buildTutorMonthMarkers(monthSessions),
    [monthSessions],
  )
  const viewingToday = isSameDay(selectedDate, startOfDay(new Date()))
  const staffDayReady =
    Boolean(branchId) &&
    staffScheduleQuery.isSuccess &&
    !staffScheduleQuery.isFetching
  const roomsInUse = new Set(dayEvents.map((event) => event.classroomId)).size
  const hoursBooked =
    Math.round(
      dayEvents.reduce((total, event) => total + event.durationHours, 0) * 10,
    ) / 10

  function selectDate(date: Date) {
    const next = startOfDay(date)
    setSelectedDate(next)
    setVisibleMonth(startOfMonth(next))
  }

  function openStaffCreate(
    column: TimetableColumn,
    startHour: number,
    endHour: number,
  ) {
    if (!branchId || !schedulePerms.canAdd) return
    scheduleDialog.openCreate({
      date: dateKey,
      branchId,
      column,
      startHour,
      endHour,
    })
  }

  function openSession(row: DayScheduleRow) {
    const [event] = mapDayRowsToWeekEvents([row], dateKey)
    if (row.branch_id == null || !event) return
    scheduleDialog.openEdit({
      scheduleId: String(row.id),
      branchId: String(row.branch_id),
      event: weekEventToTimetableEvent(event),
    })
  }
  const overduePanel = <OverdueSessionsPanel onOpen={openSession} />

  if (view === 'tutors') {
    return (
      <AdminShell mainClassName="px-3 pb-6 sm:px-5">
        <ScheduleFormDialog
          context={scheduleDialog.context}
          onOpenChange={scheduleDialog.setOpen}
        />
        <div className="space-y-3">
          <PageHero
            eyebrow="Academics"
            title="Tutor Schedules"
            description={
              !subjectLimited
                ? 'When and where every tutor teaches, across all branches.'
                : leaderSubjects.length > 0
                  ? `When and where ${leaderSubjects.join(' and ')} tutors teach, across all branches.`
                  : 'You have no subject set, so only your own sessions show. Ask an admin to set your subject.'
            }
            theme="sky"
            pattern="grid"
          />
          {switcher}
          <TutorSwitchRequestsPanel />
          {overduePanel}
          <section className="animate-in fade-in slide-in-from-bottom-2 space-y-4 rounded-[1.75rem] bg-white p-3 sm:p-5">
            <AdminWeekToolbar
              selectedDate={selectedDate}
              onDateChange={selectDate}
              actions={whatsappButton}
            />
            <TutorRoster
              selectedDate={selectedDate}
              onSessionClick={schedulePerms.canChange ? openSession : undefined}
            />
          </section>
        </div>
      </AdminShell>
    )
  }

  if (showMine) {
    const dayCount = tutorSessions.length
    return (
      <AdminShell mainClassName="px-3 pb-6 sm:px-5">
        <div className="space-y-3">
          <PageHero
            eyebrow="Teaching"
            title="My Schedule"
            description="Your classes for the day: what time, who with, and where."
            theme="sky"
            pattern="grid"
          />
          {switcher}
          {overduePanel}

          <div className="grid gap-3 lg:grid-cols-12 lg:items-start">
            <section
              aria-label="Classes on the selected day"
              className="space-y-4 rounded-[1.75rem] bg-white p-3 sm:p-5 lg:col-span-8"
            >
              <AdminWeekToolbar selectedDate={selectedDate} onDateChange={selectDate} />
              <h2 className="px-1 text-base font-bold text-ink" aria-live="polite">
                {viewingToday ? 'Today' : format(selectedDate, 'EEEE, d MMMM')}
                {!tutorScheduleQuery.isLoading && !tutorScheduleQuery.isError ? (
                  <span className="font-medium text-slate-500">
                    {' '}
                    · {dayCount === 0 ? 'no classes' : `${dayCount} class${dayCount === 1 ? '' : 'es'}`}
                  </span>
                ) : null}
              </h2>
              <TutorDayAgenda
                sessions={tutorSessions}
                viewingToday={viewingToday}
                isLoading={tutorScheduleQuery.isLoading}
                isError={tutorScheduleQuery.isError}
                onRetry={() => void tutorScheduleQuery.refetch()}
              />
            </section>

            <div className="space-y-2 lg:col-span-4">
              <TutorMonthCalendar
                selected={selectedDate}
                month={visibleMonth}
                onSelect={selectDate}
                onMonthChange={setVisibleMonth}
                markers={monthMarkers}
              />
              <p className="px-2 text-sm text-slate-500">
                Days with a dot have classes. Tap a day to see them.
              </p>
            </div>
          </div>
        </div>
      </AdminShell>
    )
  }

  return (
    <AdminShell mainClassName="px-3 pb-6 sm:px-5">
      <ScheduleFormDialog
        context={scheduleDialog.context}
        onOpenChange={scheduleDialog.setOpen}
      />
      <div className="space-y-3">
        <PageHero
          eyebrow="Academics"
          title="Full Schedule"
          description={`See which classrooms at ${branchLabel} are free, hour by hour.`}
          theme="sky"
          pattern="grid"
          actions={
            <Select
              value={branchId}
              aria-label="Select branch"
              disabled={branchesQuery.isLoading || branches.length === 0}
              onChange={(event) => setSelectedBranchId(event.target.value)}
              containerClassName="w-full sm:min-w-56 sm:w-auto"
              className="h-11 min-w-0 rounded-full border-transparent bg-white py-1.5 font-semibold text-ink shadow-sm"
            >
              {branches.length === 0 ? (
                <option value="">Loading branches…</option>
              ) : (
                branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))
              )}
            </Select>
          }
          stats={[
            {
              id: 'sessions',
              label: viewingToday ? 'Sessions today' : 'Sessions',
              value: staffDayReady ? dayEvents.length : '–',
              icon: CalendarDays,
              caption: format(selectedDate, 'EEEE, d MMM'),
            },
            {
              id: 'rooms',
              label: 'Rooms in use',
              value: staffDayReady
                ? `${roomsInUse}/${classrooms.length}`
                : '–',
              icon: DoorOpen,
              caption: staffDayReady
                ? `${Math.max(classrooms.length - roomsInUse, 0)} free all day`
                : undefined,
            },
            {
              id: 'hours',
              label: 'Hours booked',
              value: staffDayReady ? hoursBooked : '–',
              icon: Timer,
              caption: 'Across every room',
            },
          ]}
        />

        {switcher}

        <TutorSwitchRequestsPanel />
        {overduePanel}

        <section className="animate-in fade-in slide-in-from-bottom-2 space-y-4 rounded-[1.75rem] bg-white p-3 sm:p-5">
          <AdminWeekToolbar
            selectedDate={selectedDate}
            onDateChange={selectDate}
            canAdd={schedulePerms.canAdd && Boolean(branchId)}
            actions={whatsappButton}
            onAdd={() =>
              openStaffCreate(
                classrooms[0] ?? { id: '', label: 'classroom' },
                9,
                10,
              )
            }
          />

          {!branchId ? (
            <EmptyState
              icon={Building2}
              title="Choose a branch"
              description="Pick a branch at the top to see its classrooms and sessions."
              className="bg-canvas"
            />
          ) : staffScheduleQuery.isLoading || staffScheduleQuery.isFetching ? (
            <div
              className="grid grid-cols-[4.5rem_repeat(3,minmax(0,1fr))] gap-2"
              aria-busy="true"
              aria-label="Loading schedule"
            >
              {Array.from({ length: 24 }).map((_, index) => (
                <div
                  key={index}
                  className={
                    index % 4 === 0
                      ? 'h-14 animate-pulse rounded-2xl bg-canvas/60'
                      : 'h-14 animate-pulse rounded-2xl bg-canvas'
                  }
                  style={{ animationDelay: `${index * 25}ms` }}
                />
              ))}
            </div>
          ) : staffScheduleQuery.isError ? (
            <ListErrorState
              title="Unable to load the schedule"
              description="Something went wrong while fetching this day. Try again, or pick another branch or day."
              onRetry={() => void staffScheduleQuery.refetch()}
            />
          ) : classrooms.length === 0 ? (
            <EmptyState
              icon={DoorOpen}
              title="No classrooms at this branch yet"
              description="Add classrooms for this branch to start booking sessions."
              className="bg-canvas"
            />
          ) : (
            <>
              <AdminWeekCalendar
                dateKey={dateKey}
                classrooms={classrooms}
                events={dayEvents}
                onEventClick={
                  schedulePerms.canChange
                    ? (event) => {
                        if (!branchId) return
                        scheduleDialog.openEdit({
                          scheduleId: event.id,
                          branchId,
                          event: weekEventToTimetableEvent(event),
                        })
                      }
                    : undefined
                }
                onSlotSelect={
                  schedulePerms.canAdd
                    ? (classroom, startHour, endHour) =>
                        openStaffCreate(classroom, startHour, endHour)
                    : undefined
                }
              />
              {schedulePerms.canAdd || schedulePerms.canChange ? (
                <p className="flex items-center gap-1.5 px-1 text-xs text-slate-500">
                  <MousePointerClick className="size-3.5 shrink-0" />
                  {schedulePerms.canAdd && schedulePerms.canChange
                    ? 'Drag down an empty column to book a room, or click a session to change it.'
                    : schedulePerms.canAdd
                      ? 'Drag down an empty column to book a room.'
                      : 'Click a session to change it.'}
                </p>
              ) : null}
            </>
          )}
        </section>
      </div>
    </AdminShell>
  )
}
