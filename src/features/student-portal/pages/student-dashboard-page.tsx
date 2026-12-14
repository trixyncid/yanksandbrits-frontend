import { useQuery } from '@tanstack/react-query'
import { addDays, format, isToday, isTomorrow } from 'date-fns'
import { useState } from 'react'
import { BookOpen, CalendarDays, CalendarX2, CreditCard, MapPin, UserRound, Wallet } from 'lucide-react'

import { EmptyState, PageHero } from '../../../shared/components/page'
import { formatCurrencyAmount } from '../../../shared/lib/currency'
import { useAuthStore } from '../../auth/store/auth-store'
import {
  fetchPortalClasses,
  fetchPortalMe,
  fetchPortalPayments,
  fetchPortalPrograms,
  type PortalClass,
} from '../api/student-portal-api'
import { StudentShell } from '../components/student-shell'
import { paymentSummary } from '../lib/payment-summary'

const ONGOING = '1_ON'
const UPCOMING_DAYS = 14

function dayLabel(value: Date) {
  if (isToday(value)) return 'Today'
  if (isTomorrow(value)) return 'Tomorrow'
  return format(value, 'EEE d MMM')
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-2.5">
      <h2 className="px-1 text-[11px] font-bold tracking-[0.14em] text-slate-500 uppercase">{title}</h2>
      {children}
    </section>
  )
}

function ClassRow({ item }: { item: PortalClass }) {
  const start = new Date(item.start_time)
  return (
    <li className="flex gap-4 rounded-3xl bg-white px-4 py-3.5 sm:px-5">
      <div className="w-20 shrink-0">
        <p className="text-xs font-semibold text-brand-700">{dayLabel(start)}</p>
        <p className="mt-0.5 text-sm font-bold text-ink">
          {format(start, 'HH:mm')}–{format(new Date(item.end_time), 'HH:mm')}
        </p>
      </div>
      <div className="min-w-0">
        <p className="truncate text-sm font-semibold text-ink">{item.program_title || 'Class'}</p>
        <p className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-xs text-slate-500">
          <span className="inline-flex items-center gap-1">
            <UserRound className="size-3" />
            {item.tutor_name || 'Tutor to be confirmed'}
          </span>
          {item.classroom_name ? (
            <span className="inline-flex items-center gap-1">
              <MapPin className="size-3" />
              {item.classroom_name}
            </span>
          ) : null}
        </p>
      </div>
    </li>
  )
}

export default function StudentDashboardPage() {
  const authName = useAuthStore((state) => state.user?.full_name)
  // Read the clock once per visit; reloading the page refreshes it.
  const [now] = useState(() => Date.now())
  const today = new Date(now)
  const start = format(today, 'yyyy-MM-dd')
  const end = format(addDays(today, UPCOMING_DAYS), 'yyyy-MM-dd')

  const meQuery = useQuery({ queryKey: ['student-portal', 'me'], queryFn: fetchPortalMe })
  const classesQuery = useQuery({
    queryKey: ['student-portal', 'classes', start, end],
    queryFn: () => fetchPortalClasses(start, end),
  })
  const programsQuery = useQuery({ queryKey: ['student-portal', 'programs'], queryFn: fetchPortalPrograms })
  const paymentsQuery = useQuery({ queryKey: ['student-portal', 'payments'], queryFn: fetchPortalPayments })

  const upcoming = (classesQuery.data ?? []).filter(
    (item) => item.status === ONGOING && new Date(item.end_time).getTime() > now,
  )
  const nextClass = upcoming[0]
  const activePrograms = (programsQuery.data ?? []).filter((program) => !program.is_finished)
  const payments = (paymentsQuery.data ?? []).map((payment) => ({ payment, ...paymentSummary(payment) }))
  const totalDue = payments.reduce((total, row) => total + row.due, 0)

  const firstName = (meQuery.data?.full_name || authName || 'there').split(' ')[0]
  const failed = meQuery.isError || classesQuery.isError || programsQuery.isError || paymentsQuery.isError

  return (
    <StudentShell>
      <div className="space-y-6">
        <PageHero
          eyebrow="Student portal"
          title={`Hi ${firstName}`}
          description={
            [meQuery.data?.pin, meQuery.data?.branch_name].filter(Boolean).join(' · ') ||
            'Your classes, programs and payments in one place.'
          }
          theme="harbor"
          pattern="arcs"
          stats={[
            {
              id: 'next',
              label: 'Next class',
              icon: CalendarDays,
              value: nextClass
                ? `${dayLabel(new Date(nextClass.start_time))}, ${format(new Date(nextClass.start_time), 'HH:mm')}`
                : '—',
              caption: nextClass?.program_title ?? undefined,
            },
            { id: 'programs', label: 'Active programs', icon: BookOpen, value: activePrograms.length },
            { id: 'due', label: 'Still to pay', icon: Wallet, value: formatCurrencyAmount(totalDue) },
          ]}
        />

        {failed ? (
          <p className="rounded-3xl bg-rose-50 px-4 py-3 text-sm text-rose-700">
            Some of your information could not load. Refresh the page to try again.
          </p>
        ) : null}

        <Section title={`Classes in the next ${UPCOMING_DAYS} days`}>
          {classesQuery.isPending ? (
            <p className="px-1 text-sm text-slate-500">Loading classes…</p>
          ) : upcoming.length === 0 ? (
            <EmptyState
              icon={CalendarX2}
              title="No classes scheduled"
              description="New classes show up here as soon as they are booked."
            />
          ) : (
            <ul className="space-y-2">
              {upcoming.map((item) => (
                <ClassRow key={item.id} item={item} />
              ))}
            </ul>
          )}
        </Section>

        <div className="grid gap-6 lg:grid-cols-2">
          <Section title="My programs">
            {programsQuery.isPending ? (
              <p className="px-1 text-sm text-slate-500">Loading programs…</p>
            ) : activePrograms.length === 0 ? (
              <EmptyState icon={BookOpen} title="No active programs" description="Your programs appear here once you enrol." />
            ) : (
              <ul className="space-y-2">
                {activePrograms.map((program) => {
                  const percent = Math.min(100, Math.max(0, Math.round(program.progress_percentage || 0)))
                  return (
                    <li key={program.id} className="rounded-3xl bg-white px-4 py-4 sm:px-5">
                      <div className="flex items-baseline justify-between gap-3">
                        <p className="truncate text-sm font-semibold text-ink">
                          {program.program_title || program.program_code || 'Program'}
                        </p>
                        <span className="shrink-0 text-xs font-semibold text-brand-700">{percent}%</span>
                      </div>
                      <div
                        className="mt-2.5 h-2 overflow-hidden rounded-full bg-canvas"
                        role="progressbar"
                        aria-valuenow={percent}
                        aria-valuemin={0}
                        aria-valuemax={100}
                        aria-label={`${program.program_title || 'Program'} progress`}
                      >
                        <div className="h-full rounded-full bg-brand-500" style={{ width: `${percent}%` }} />
                      </div>
                      <p className="mt-2 text-xs text-slate-500">
                        {program.sessions_used} of {program.session} sessions done
                        {program.sessions_unscheduled > 0
                          ? ` · ${program.sessions_unscheduled} not booked yet`
                          : ''}
                      </p>
                    </li>
                  )
                })}
              </ul>
            )}
          </Section>

          <Section title="My payments">
            {paymentsQuery.isPending ? (
              <p className="px-1 text-sm text-slate-500">Loading payments…</p>
            ) : payments.length === 0 ? (
              <EmptyState icon={CreditCard} title="No payments yet" description="Your payment plans appear here." />
            ) : (
              <ul className="space-y-2">
                {payments.map(({ payment, total, paid, waiting, due }) => (
                  <li key={payment.id} className="rounded-3xl bg-white px-4 py-4 sm:px-5">
                    <div className="flex items-baseline justify-between gap-3">
                      <p className="truncate text-sm font-semibold text-ink">{payment.title || 'Course payment'}</p>
                      <span
                        className={
                          due === 0 && waiting === 0
                            ? 'shrink-0 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-emerald-700'
                            : 'shrink-0 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700'
                        }
                      >
                        {due === 0 && waiting === 0 ? 'Paid in full' : due === 0 ? 'Being checked' : 'Due'}
                      </span>
                    </div>
                    <dl className="mt-2.5 grid grid-cols-3 gap-2 text-xs">
                      <div>
                        <dt className="text-slate-500">Paid</dt>
                        <dd className="font-semibold text-ink">{formatCurrencyAmount(paid)}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Being checked</dt>
                        <dd className="font-semibold text-ink">{formatCurrencyAmount(waiting)}</dd>
                      </div>
                      <div>
                        <dt className="text-slate-500">Still to pay</dt>
                        <dd className="font-semibold text-ink">{formatCurrencyAmount(due)}</dd>
                      </div>
                    </dl>
                    <p className="mt-2 text-[11px] text-slate-400">Total {formatCurrencyAmount(total)}</p>
                  </li>
                ))}
              </ul>
            )}
          </Section>
        </div>
      </div>
    </StudentShell>
  )
}
