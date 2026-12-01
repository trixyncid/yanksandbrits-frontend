import { format } from 'date-fns'

import {
  hourFromIso,
  type DayScheduleRow,
} from '../../schedules/api/schedules-api'
import { formatHourPill } from './map-tutor-day-sessions'

export type TutorScheduleMessage = {
  tutorId: string
  tutorName: string
  /** Mobile number on the tutor's profile, if any. */
  tutorPhone: string | null
  sessionCount: number
  text: string
}

const clock = (iso: string | null) => (iso ? formatHourPill(hourFromIso(iso)) : '—')

function studentLine(row: DayScheduleRow) {
  if (row.training_id) return `Tutor training with ${row.training_tutor ?? 'a tutor'}`
  if (row.student_group) {
    const names = row.participants.map((p) => p.full_name).filter(Boolean)
    return names.length > 0
      ? `${row.student_group} (${names.join(', ')})`
      : row.student_group
  }
  return row.student ?? row.description ?? '—'
}

/**
 * One formal WhatsApp message per tutor for the day, listing every class they
 * teach in any branch. Cancelled sessions and sessions with no tutor are left out.
 */
export function buildTutorScheduleMessages(
  rows: DayScheduleRow[],
  day: Date,
  senderName: string,
): TutorScheduleMessage[] {
  const byTutor = new Map<string, DayScheduleRow[]>()
  for (const row of rows) {
    if (row.tutor_id == null || row.status === '3_CN') continue
    const key = String(row.tutor_id)
    byTutor.set(key, [...(byTutor.get(key) ?? []), row])
  }

  const dateLabel = format(day, 'EEEE, d MMMM yyyy')
  return [...byTutor.entries()]
    .map(([tutorId, sessions]) => {
      sessions.sort((a, b) => (a.start_time ?? '').localeCompare(b.start_time ?? ''))
      const tutorName = sessions[0]?.tutor ?? 'Tutor'
      const count = sessions.length
      const lines = sessions.map((row, index) =>
        [
          `${index + 1}. ${clock(row.start_time)} – ${clock(row.end_time)}`,
          `   ${row.training_id ? 'Session' : row.student_group ? 'Students' : 'Student'}: ${studentLine(row)}`,
          `   Program: ${row.program ?? '—'}`,
          `   Location: ${[row.branch, row.classroom].filter(Boolean).join(', ') || '—'}`,
        ].join('\n'),
      )
      const text = [
        `Dear ${tutorName},`,
        '',
        `We would like to inform you that you have ${count === 1 ? 'a class' : `${count} classes`} scheduled on ${dateLabel}:`,
        '',
        lines.join('\n\n'),
        '',
        'Kindly confirm your attendance by replying to this message. Should you have any questions, please do not hesitate to contact us.',
        '',
        'Thank you for your cooperation.',
        '',
        'Best regards,',
        senderName,
        'Yanks and Brits',
      ].join('\n')
      const tutorPhone = sessions.find((row) => row.tutor_phone)?.tutor_phone ?? null
      return { tutorId, tutorName, tutorPhone, sessionCount: count, text }
    })
    .sort((a, b) => a.tutorName.localeCompare(b.tutorName))
}

/** wa.me wants digits with the country code: "0812…" becomes "62812…" (Indonesia). */
export function whatsappNumber(phone: string | null): string | null {
  const digits = (phone ?? '').replace(/\D/g, '')
  if (!digits) return null
  return digits.startsWith('0') ? `62${digits.slice(1)}` : digits
}

/** Opens WhatsApp with the message filled in: straight to the tutor's chat when we have their number. */
export function whatsappShareUrl(text: string, phone: string | null = null) {
  const number = whatsappNumber(phone)
  return `https://wa.me/${number ?? ''}?text=${encodeURIComponent(text)}`
}
