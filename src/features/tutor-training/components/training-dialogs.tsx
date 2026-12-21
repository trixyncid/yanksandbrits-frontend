import { keepPreviousData, useQuery, useQueryClient } from '@tanstack/react-query'
import { addWeeks, format, parseISO } from 'date-fns'
import { useMemo, useState, type FormEvent, type ReactNode } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { Button } from '../../../shared/components/ui/button'
import { DatePicker } from '../../../shared/components/ui/date-picker'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '../../../shared/components/ui/dialog'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { Select } from '../../../shared/components/ui/select'
import { Textarea } from '../../../shared/components/ui/textarea'
import { timetableToneClasses } from '../../../shared/components/timetable/utils'
import { cn } from '../../../shared/lib/cn'
import { notify } from '../../../shared/lib/notify'
import { compareRoomNames } from '../../classrooms/lib/compare-classrooms'
import { AdminWeekCalendar } from '../../full-schedule/components/admin-week-calendar'
import { hourToTimeString, toScheduleDateTime } from '../../schedules/api/schedules-api'
import type { WeekScheduleEvent } from '../../schedules/lib/map-week-schedule-events'
import {
  hours,
  assignTraining,
  fetchTrainingAvailability,
  scheduleTrainingSessions,
  tutorTrainingQueryKeys,
  updateTraining,
  type TakenSlot,
  type TrainingOptions,
  type TutorTraining,
} from '../api/tutor-training-api'

function FormRow({ label, htmlFor, hint, error, children }: {
  label: string
  htmlFor: string
  hint?: string
  error?: string
  children: ReactNode
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>{label}</Label>
      {children}
      {error ? <p className="text-xs text-rose-600">{error}</p> : null}
      {!error && hint ? <p className="text-xs text-slate-500">{hint}</p> : null}
    </div>
  )
}

function useRefresh() {
  const queryClient = useQueryClient()
  return () => queryClient.invalidateQueries({ queryKey: tutorTrainingQueryKeys.all })
}

/** Reset local state each time a dialog opens. */
function useOnOpen(open: boolean, reset: () => void) {
  const [wasOpen, setWasOpen] = useState(open)
  if (open !== wasOpen) {
    setWasOpen(open)
    if (open) reset()
  }
}

export function AssignTrainingDialog({
  open,
  onOpenChange,
  tutorId,
  tutorName,
  options,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  tutorId: string
  tutorName: string
  options: TrainingOptions | undefined
}) {
  const refresh = useRefresh()
  const [programId, setProgramId] = useState('')
  const [leaderId, setLeaderId] = useState('')
  const [planned, setPlanned] = useState('4')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  useOnOpen(open, () => {
    setProgramId('')
    setLeaderId(options?.canManageAll && options.leaders.length === 1 ? options.leaders[0].id : '')
    setPlanned('4')
    setNote('')
  })
  const programs = options?.programs ?? []
  const trainers = options?.leaders ?? []
  // Managers must pick the trainer; an academic leader teaches it themselves unless they pick one.
  const needsLeader = Boolean(options?.canManageAll)
  const plannedCount = Number(planned)
  const valid =
    programId && plannedCount >= 1 && plannedCount <= 200 && (!needsLeader || leaderId)

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid || saving) return
    setSaving(true)
    try {
      const training = await assignTraining({
        tutorId,
        programId,
        leaderId: leaderId || null,
        plannedSessions: plannedCount,
        note,
      })
      await refresh()
      notify('success', {
        title: 'Training assigned',
        description: `${training.programTitle} for ${tutorName}. Book its sessions next.`,
      })
      onOpenChange(false)
    } catch (error) {
      notify('error', { title: 'Unable to assign training', description: getApiErrorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Assign training</DialogTitle>
            <DialogDescription>
              Pick a program intended for tutors and the trainer who will teach {tutorName}.
            </DialogDescription>
          </DialogHeader>
          <div className="mt-5 space-y-4">
            <FormRow
              label="Training program"
              htmlFor="training-program"
              hint={programs.length === 0 ? 'No programs are marked “Intended for: Tutor” yet. Set one on the Programs page.' : undefined}
            >
              <Select
                id="training-program"
                containerClassName="w-full sm:w-full"
                value={programId}
                onChange={(event) => setProgramId(event.target.value)}
              >
                <option value="">Select a program...</option>
                {programs.map((program) => (
                  <option key={program.id} value={program.id}>
                    {program.title}
                  </option>
                ))}
              </Select>
            </FormRow>
            <FormRow
              label="Trainer (teaches it)"
              htmlFor="training-leader"
              hint={
                trainers.length
                  ? 'Academic leaders and tutors marked as trainers, from any branch, who share a subject with this tutor.'
                  : 'No trainer shares a subject with this tutor. Mark a tutor as a trainer on their profile.'
              }
            >
              <Select
                id="training-leader"
                containerClassName="w-full sm:w-full"
                value={leaderId}
                onChange={(event) => setLeaderId(event.target.value)}
              >
                <option value="">{needsLeader ? 'Select a trainer...' : 'Me (I teach it)'}</option>
                {trainers.map((trainer) => (
                  <option key={trainer.id} value={trainer.id}>
                    {trainer.fullName} · {trainer.isAcademicLeader ? 'Academic leader' : 'Trainer'}
                  </option>
                ))}
              </Select>
            </FormRow>
            <FormRow label="Planned hours" htmlFor="training-planned">
              <Input
                id="training-planned"
                type="number"
                min={1}
                max={200}
                value={planned}
                onChange={(event) => setPlanned(event.target.value)}
              />
            </FormRow>
            <FormRow label="Note (optional)" htmlFor="training-note">
              <Textarea
                id="training-note"
                value={note}
                onChange={(event) => setNote(event.target.value)}
                placeholder="Goals or focus areas"
              />
            </FormRow>
          </div>
          <DialogFooter>
            <Button type="button" variant="soft" disabled={saving} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || saving}>
              {saving ? 'Assigning...' : 'Assign training'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** "10:30" → 630 */
function toMinutes(hhmm: string) {
  const [h, m] = hhmm.split(':').map(Number)
  return h * 60 + m
}

/** Time of day of a Jakarta-local ISO string, e.g. "10:30". */
function clock(iso: string) {
  return iso.slice(11, 16)
}

function shortDate(date: string) {
  return format(parseISO(date), 'EEE d MMM')
}

type Clash = { key: string; text: string }

export function ScheduleSessionsDialog({
  open,
  onOpenChange,
  training,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  training: TutorTraining | null
}) {
  const refresh = useRefresh()
  const [day, setDay] = useState<Date | undefined>(undefined)
  const [startTime, setStartTime] = useState('10:00')
  const [endTime, setEndTime] = useState('11:00')
  const [roomId, setRoomId] = useState('')
  const [weeks, setWeeks] = useState('1')
  // Empty until changed: the server then picks the trainer's branch.
  const [branchId, setBranchId] = useState('')
  const [saving, setSaving] = useState(false)
  useOnOpen(open, () => {
    setDay(undefined)
    setStartTime('10:00')
    setEndTime('11:00')
    setRoomId('')
    setWeeks('1')
    setBranchId('')
  })

  const left = training ? Math.max(training.plannedSessions - training.bookedSessions, 0) : 0
  const weekCount = Number(weeks) || 0
  // Training is planned in hours, so a longer session leaves room for fewer weeks.
  const hoursEach =
    startTime && endTime && endTime > startTime
      ? (toMinutes(endTime) - toMinutes(startTime)) / 60
      : 1
  const fits = Math.floor((left + 1e-6) / hoursEach)
  const weeksValid = weekCount >= 1 && weekCount <= Math.min(12, fits)
  const dateKey = day ? format(day, 'yyyy-MM-dd') : ''
  const queryWeeks = weeksValid ? weekCount : 1
  const availabilityQuery = useQuery({
    queryKey: tutorTrainingQueryKeys.availability(training?.id ?? '', dateKey, queryWeeks, branchId),
    queryFn: () => fetchTrainingAvailability(training!.id, { date: dateKey, weeks: queryWeeks, branchId }),
    enabled: open && Boolean(training && dateKey),
    placeholderData: keepPreviousData,
  })
  const availability = availabilityQuery.data

  const timesValid = Boolean(startTime && endTime && endTime > startTime)
  const from = timesValid ? toMinutes(startTime) : 0
  const to = timesValid ? toMinutes(endTime) : 0
  const overlaps = (slot: TakenSlot) =>
    timesValid && toMinutes(clock(slot.start)) < to && toMinutes(clock(slot.end)) > from

  const classrooms = useMemo(
    () =>
      [...(availability?.classrooms ?? [])]
        .sort((a, b) => compareRoomNames(a.name, b.name))
        .map((room) => ({ id: room.id, label: room.name })),
    [availability?.classrooms],
  )
  const roomName = classrooms.find((room) => room.id === roomId)?.label ?? ''
  const takenRoomIds = new Set(
    (availability?.roomBookings ?? []).filter(overlaps).map((booking) => booking.classroomId),
  )
  const clashes: Clash[] = availability
    ? [
        ...availability.roomBookings
          .filter((booking) => booking.classroomId === roomId && overlaps(booking))
          .map((booking) => ({
            key: `room-${booking.id}`,
            text: `${roomName} is taken ${shortDate(booking.date)}, ${clock(booking.start)}–${clock(booking.end)} (${booking.label}).`,
          })),
        ...availability.people.flatMap((person) =>
          person.busy.filter(overlaps).map((slot) => ({
            key: `${person.role}-${slot.id}`,
            text: `${person.name} is ${slot.kind === 'training' ? 'in training' : 'teaching'} ${shortDate(slot.date)}, ${clock(slot.start)}–${clock(slot.end)}.`,
          })),
        ),
      ]
    : []

  const events = useMemo<WeekScheduleEvent[]>(() => {
    if (!availability) return []
    const repeat = availability.dates.length > 1
    const toEvent = (
      id: string,
      classroomId: string,
      title: string,
      start: string,
      end: string,
      subtitle: string,
      status: string,
      tone: WeekScheduleEvent['tone'],
    ): WeekScheduleEvent => {
      const startHour = toMinutes(start) / 60
      return {
        id,
        dateKey,
        classroomId,
        title,
        subtitle,
        startHour,
        durationHours: Math.max(toMinutes(end) / 60 - startHour, 0.25),
        startLabel: start,
        classroom: '',
        tutor: '',
        searchText: '',
        tone,
        status,
        statusKey: 'ongoing',
        programId: null,
      }
    }
    const taken = availability.roomBookings.map((booking) =>
      toEvent(
        booking.id,
        booking.classroomId,
        booking.label,
        clock(booking.start),
        clock(booking.end),
        `${clock(booking.start)}–${clock(booking.end)}${repeat ? ` · ${shortDate(booking.date)}` : ''}`,
        booking.kind === 'training' ? 'Training' : 'Class',
        booking.kind === 'training' ? 'violet' : 'blue',
      ),
    )
    if (!roomId || !timesValid || !training) return taken
    const clash = takenRoomIds.has(roomId)
    return [
      ...taken,
      toEvent(
        'selection',
        roomId,
        training.programTitle,
        startTime,
        endTime,
        repeat ? `Your ${availability.dates.length} sessions` : 'Your session',
        clash ? 'Clash' : 'New',
        clash ? 'rose' : 'green',
      ),
    ]
    // takenRoomIds is derived from the same inputs listed here.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [availability, dateKey, roomId, startTime, endTime, timesValid, training])

  if (!training) return null

  const dates = day && weeksValid ? Array.from({ length: weekCount }, (_, i) => addWeeks(day, i)) : []
  const checked = Boolean(availability) && !availabilityQuery.isFetching
  const valid = Boolean(day) && timesValid && weeksValid && checked && clashes.length === 0

  function at(date: Date, time: string) {
    return toScheduleDateTime(format(date, 'yyyy-MM-dd'), time)
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid || !day || saving || !training) return
    setSaving(true)
    try {
      await scheduleTrainingSessions(training.id, {
        start: at(day, startTime),
        end: at(day, endTime),
        classroomId: roomId || null,
        repeatWeeks: weekCount,
      })
      await refresh()
      notify('success', {
        title: weekCount === 1 ? 'Session booked' : `${weekCount} sessions booked`,
        description: `${training.programTitle} with ${training.leaderName}${roomName ? ` in ${roomName}` : ''}.`,
      })
      onOpenChange(false)
    } catch (error) {
      notify('error', { title: 'Unable to book sessions', description: getApiErrorMessage(error) })
      void availabilityQuery.refetch()
    } finally {
      setSaving(false)
    }
  }

  const sessionsWord = dates.length === 1 ? 'the session' : `all ${dates.length} sessions`

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="max-h-[92vh] overflow-y-auto sm:max-w-5xl">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Book training sessions</DialogTitle>
            <DialogDescription>
              {training.programTitle} with {training.leaderName} · {hours(left)} of {hours(training.plannedSessions)}{' '}
              planned hours left to book. Drag across a free slot in a room to pick it.
            </DialogDescription>
          </DialogHeader>

          <div className="mt-5 grid gap-3 sm:grid-cols-2 lg:grid-cols-[1.4fr_1fr_1fr_0.9fr_1.3fr_1.3fr]">
            <FormRow label="First session" htmlFor="training-day">
              <DatePicker value={day} onChange={setDay} placeholder="Pick a date" align="start" />
            </FormRow>
            <FormRow label="Starts" htmlFor="training-start">
              <Input id="training-start" type="time" value={startTime} onChange={(e) => setStartTime(e.target.value)} />
            </FormRow>
            <FormRow
              label="Ends"
              htmlFor="training-end"
              error={startTime && endTime && !timesValid ? 'Must end after it starts.' : undefined}
            >
              <Input id="training-end" type="time" value={endTime} onChange={(e) => setEndTime(e.target.value)} />
            </FormRow>
            <FormRow
              label="Weeks"
              htmlFor="training-weeks"
              error={weekCount > fits ? `Only ${hours(left)} hours left.` : undefined}
            >
              <Input
                id="training-weeks"
                type="number"
                min={1}
                max={Math.min(12, Math.max(fits, 1))}
                value={weeks}
                onChange={(event) => setWeeks(event.target.value)}
              />
            </FormRow>
            <FormRow label="Branch" htmlFor="training-branch">
              <Select
                id="training-branch"
                containerClassName="w-full sm:w-full"
                value={branchId || availability?.branchId || ''}
                disabled={!availability}
                onChange={(event) => {
                  setBranchId(event.target.value)
                  setRoomId('')
                }}
              >
                {!availability ? <option value="">Pick a date first</option> : null}
                {(availability?.branches ?? []).map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </Select>
            </FormRow>
            <FormRow label="Room" htmlFor="training-room">
              <Select
                id="training-room"
                containerClassName="w-full sm:w-full"
                value={roomId}
                disabled={!availability}
                onChange={(event) => setRoomId(event.target.value)}
              >
                <option value="">No room (online)</option>
                {classrooms.map((room) => (
                  <option key={room.id} value={room.id}>
                    {room.label}
                    {takenRoomIds.has(room.id) ? ' · taken' : ''}
                  </option>
                ))}
              </Select>
            </FormRow>
          </div>

          {!day ? (
            <div className="mt-4 rounded-3xl bg-canvas px-5 py-10 text-center text-sm text-slate-500">
              Pick the first session&apos;s date to see which rooms are free.
            </div>
          ) : !availability ? (
            <div className="mt-4 h-72 animate-pulse rounded-3xl bg-canvas" />
          ) : (
            <div className={cn('mt-4 space-y-3 transition-opacity', availabilityQuery.isFetching && 'opacity-60')}>
              <div className="grid gap-2 sm:grid-cols-2">
                {availability.people.map((person) => (
                  <div key={person.role} className="rounded-2xl bg-canvas px-3.5 py-2.5">
                    <p className="text-xs font-semibold text-ink">
                      <span className="text-slate-500">
                        {person.role === 'trainer' ? 'Trainer' : 'Trainee'} ·{' '}
                      </span>
                      {person.name}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1.5">
                      {person.busy.length === 0 ? (
                        <span className="text-xs text-emerald-700">
                          Free {availability.dates.length > 1 ? 'on every date' : 'all day'}
                        </span>
                      ) : (
                        person.busy.map((slot) => (
                          <span
                            key={slot.id}
                            className={cn(
                              'rounded-full px-2 py-0.5 text-[11px] font-semibold tabular-nums',
                              overlaps(slot) ? 'bg-rose-100 text-rose-700' : 'bg-white text-slate-600',
                            )}
                          >
                            {availability.dates.length > 1 ? `${shortDate(slot.date)} · ` : ''}
                            {clock(slot.start)}–{clock(slot.end)}{' '}
                            {slot.kind === 'training' ? 'Training' : 'Class'}
                          </span>
                        ))
                      )}
                    </div>
                  </div>
                ))}
              </div>

              {classrooms.length === 0 ? (
                <div className="rounded-3xl bg-canvas px-5 py-8 text-center text-sm text-slate-500">
                  No active classrooms at this branch. Pick another branch, or book it online.
                </div>
              ) : (
                <>
                  <AdminWeekCalendar
                    dateKey={dateKey}
                    classrooms={classrooms}
                    events={events}
                    maxHeight="46vh"
                    onSlotSelect={(room, startHour, endHour) => {
                      setRoomId(room.id)
                      setStartTime(hourToTimeString(startHour))
                      setEndTime(hourToTimeString(endHour))
                    }}
                  />
                  <p className="flex flex-wrap items-center gap-x-4 gap-y-1 text-[11px] text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn('size-2.5 rounded-sm border', timetableToneClasses.blue)} aria-hidden /> Class
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn('size-2.5 rounded-sm border', timetableToneClasses.violet)} aria-hidden /> Training
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <span className={cn('size-2.5 rounded-sm border', timetableToneClasses.green)} aria-hidden /> Your session
                    </span>
                    {availability.dates.length > 1 ? (
                      <span>Bookings from all {availability.dates.length} weeks are shown on one day.</span>
                    ) : null}
                  </p>
                </>
              )}
            </div>
          )}

          {day && timesValid && weeksValid && checked ? (
            <div
              role="status"
              className={cn(
                'mt-4 rounded-2xl px-3.5 py-3 text-sm',
                clashes.length ? 'bg-rose-50 text-rose-800' : 'bg-emerald-50 text-emerald-800',
              )}
            >
              {clashes.length ? (
                <>
                  <p className="font-semibold">This time doesn&apos;t work:</p>
                  <ul className="mt-1 space-y-0.5 text-xs">
                    {clashes.slice(0, 4).map((clash) => (
                      <li key={clash.key}>{clash.text}</li>
                    ))}
                    {clashes.length > 4 ? <li>…and {clashes.length - 4} more.</li> : null}
                  </ul>
                </>
              ) : (
                <>
                  <p className="font-semibold">
                    {roomName
                      ? `${roomName} and both of you are free for ${sessionsWord}.`
                      : `Online: both of you are free for ${sessionsWord}.`}
                  </p>
                  <p className="mt-0.5 text-xs opacity-80">
                    {dates.map((date) => format(date, 'EEE d MMM')).join(', ')} · {startTime}–{endTime}
                  </p>
                </>
              )}
            </div>
          ) : null}

          <DialogFooter>
            <Button type="button" variant="soft" disabled={saving} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || saving}>
              {saving ? 'Booking...' : weekCount > 1 ? `Book ${weekCount} sessions` : 'Book session'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

export function EditTrainingDialog({
  open,
  onOpenChange,
  training,
}: {
  open: boolean
  onOpenChange: (open: boolean) => void
  training: TutorTraining | null
}) {
  const refresh = useRefresh()
  const [planned, setPlanned] = useState('')
  const [note, setNote] = useState('')
  const [saving, setSaving] = useState(false)
  useOnOpen(open, () => {
    setPlanned(String(training?.plannedSessions ?? ''))
    setNote(training?.note ?? '')
  })
  if (!training) return null
  const plannedCount = Number(planned)
  const valid = plannedCount >= Math.max(training.bookedSessions, 1) && plannedCount <= 200

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!valid || saving || !training) return
    setSaving(true)
    try {
      await updateTraining(training.id, { plannedSessions: plannedCount, note })
      await refresh()
      notify('success', { title: 'Training updated', description: training.programTitle })
      onOpenChange(false)
    } catch (error) {
      notify('error', { title: 'Unable to update training', description: getApiErrorMessage(error) })
    } finally {
      setSaving(false)
    }
  }

  return (
    <Dialog open={open} onOpenChange={(next) => !saving && onOpenChange(next)}>
      <DialogContent className="sm:max-w-md">
        <form onSubmit={submit} noValidate>
          <DialogHeader>
            <DialogTitle>Edit training</DialogTitle>
            <DialogDescription>{training.programTitle} with {training.leaderName}</DialogDescription>
          </DialogHeader>
          <div className="mt-5 space-y-4">
            <FormRow
              label="Planned hours"
              htmlFor="edit-training-planned"
              error={
                planned && plannedCount < training.bookedSessions
                  ? `At least ${hours(training.bookedSessions)}: hours already booked or done.`
                  : undefined
              }
            >
              <Input
                id="edit-training-planned"
                type="number"
                min={Math.max(Math.ceil(training.bookedSessions), 1)}
                max={200}
                value={planned}
                onChange={(event) => setPlanned(event.target.value)}
              />
            </FormRow>
            <FormRow label="Note" htmlFor="edit-training-note">
              <Textarea id="edit-training-note" value={note} onChange={(event) => setNote(event.target.value)} />
            </FormRow>
          </div>
          <DialogFooter>
            <Button type="button" variant="soft" disabled={saving} onClick={() => onOpenChange(false)}>
              Cancel
            </Button>
            <Button type="submit" disabled={!valid || saving}>
              {saving ? 'Saving...' : 'Save'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}
