import { useState } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { cn } from '../../../shared/lib/cn'
import { notify } from '../../../shared/lib/notify'

export type AttendanceStudent = {
  attendanceId: string
  fullName: string
  pin: string
  present: boolean
}

/**
 * Who came to a class. Everyone starts as present; tapping a name's choice
 * saves straight away, so there is no save button to forget.
 */
export function AttendanceSheet({
  students,
  onToggle,
  disabled = false,
}: {
  students: AttendanceStudent[]
  /** Flips one student and resolves to their new "present" value. */
  onToggle: (attendanceId: string) => Promise<boolean>
  disabled?: boolean
}) {
  const [present, setPresent] = useState<Record<string, boolean>>(() =>
    Object.fromEntries(students.map((s) => [s.attendanceId, s.present])),
  )
  const [saving, setSaving] = useState('')

  async function set(student: AttendanceStudent, wanted: boolean) {
    if (present[student.attendanceId] === wanted || saving) return
    setSaving(student.attendanceId)
    try {
      const now = await onToggle(student.attendanceId)
      setPresent((current) => ({ ...current, [student.attendanceId]: now }))
    } catch (error) {
      notify('error', {
        title: 'Unable to save attendance',
        description: getApiErrorMessage(error),
      })
    } finally {
      setSaving('')
    }
  }

  if (students.length === 0) {
    return <p className="text-sm text-slate-500">No students in this class.</p>
  }

  return (
    <ul className="space-y-1.5">
      {students.map((student) => {
        const here = present[student.attendanceId] ?? student.present
        const busy = saving === student.attendanceId
        return (
          <li
            key={student.attendanceId}
            className="flex items-center justify-between gap-3 rounded-2xl bg-white px-3 py-2"
          >
            <p className="min-w-0 truncate text-sm font-semibold text-ink">
              {student.fullName}
              {student.pin ? (
                <span className="ml-1.5 font-normal text-slate-400">
                  {student.pin}
                </span>
              ) : null}
            </p>
            <div
              role="radiogroup"
              aria-label={`Attendance for ${student.fullName}`}
              className="inline-flex shrink-0 gap-1 rounded-full bg-canvas p-1"
            >
              {(
                [
                  [true, 'Present', 'bg-emerald-600 text-white'],
                  [false, 'Absent', 'bg-rose-500 text-white'],
                ] as const
              ).map(([value, label, on]) => (
                <button
                  key={label}
                  type="button"
                  role="radio"
                  aria-checked={here === value}
                  disabled={disabled || busy}
                  onClick={() => void set(student, value)}
                  className={cn(
                    'h-8 rounded-full px-3 text-xs font-semibold transition focus-visible:ring-2 focus-visible:ring-brand-300 focus-visible:outline-none disabled:cursor-not-allowed disabled:opacity-60',
                    here === value ? on : 'text-slate-600 hover:text-ink',
                  )}
                >
                  {label}
                </button>
              ))}
            </div>
          </li>
        )
      })}
    </ul>
  )
}
