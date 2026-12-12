import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { format, parseISO } from 'date-fns'
import { CalendarPlus, FilePlus, Paperclip, Plane, Undo2 } from 'lucide-react'
import { useState, type FormEvent } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { Button } from '../../../shared/components/ui/button'
import { DatePicker } from '../../../shared/components/ui/date-picker'
import { Textarea } from '../../../shared/components/ui/textarea'
import { cn } from '../../../shared/lib/cn'
import { requestDeleteConfirm } from '../../../shared/lib/delete-confirm-store'
import { notify } from '../../../shared/lib/notify'
import { LookupDialog, LookupField } from '../../lookups/components/lookup-dialog'
import {
  fetchMyPaidLeaves,
  requestPaidLeave,
  withdrawPaidLeave,
  type LeaveRequestValues,
} from '../api/paid-leaves-api'
import { paidLeaveQueryKeys } from '../api/paid-leave-query-keys'
import type { PaidLeaveStatus } from '../types/paid-leave'
import { LeaveDateTile } from './leave-date-tile'

const myLeaveKey = [...paidLeaveQueryKeys.all, 'mine'] as const

const EMPTY: LeaveRequestValues = { startDate: '', endDate: '', notes: '', file: null }

const STATUS_STYLE: Record<PaidLeaveStatus, { label: string; className: string }> = {
  pending: { label: 'Pending', className: 'bg-amber-50 text-amber-700' },
  approved: { label: 'Approved', className: 'bg-emerald-50 text-emerald-700' },
  void: { label: 'Rejected', className: 'bg-slate-100 text-slate-500' },
}

const pickerClassName =
  'h-11 w-full min-w-0 justify-start rounded-full border-slate-200/80 bg-white px-4 font-medium shadow-sm'

function toDateString(date: Date | undefined) {
  return date ? format(date, 'yyyy-MM-dd') : ''
}

function rangeLabel(start: string, end: string) {
  const from = parseISO(start)
  const to = parseISO(end)
  return start === end
    ? format(from, 'EEE, d MMM yyyy')
    : `${format(from, 'd MMM')} – ${format(to, 'd MMM yyyy')}`
}

/** Profile section: request your own paid leave and follow each request. */
export function MyPaidLeaveSection() {
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [values, setValues] = useState<LeaveRequestValues>(EMPTY)

  const leavesQuery = useQuery({ queryKey: myLeaveKey, queryFn: fetchMyPaidLeaves })

  const requestMutation = useMutation({
    mutationFn: requestPaidLeave,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: paidLeaveQueryKeys.all })
      setOpen(false)
      notify('success', {
        title: 'Leave requested',
        description: 'A branch manager will approve or reject it.',
      })
    },
    onError: (error) =>
      notify('error', { title: 'Unable to request leave', description: getApiErrorMessage(error) }),
  })

  function openDialog() {
    setValues(EMPTY)
    setOpen(true)
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (!values.startDate || !values.endDate) {
      notify('error', { title: 'Pick your dates', description: 'Choose the first and last day off.' })
      return
    }
    if (values.endDate < values.startDate) {
      notify('error', { title: 'Check your dates', description: 'The last day must be on or after the first day.' })
      return
    }
    requestMutation.mutate(values)
  }

  function handleWithdraw(id: string, label: string) {
    requestDeleteConfirm({
      title: 'Withdraw this request?',
      description: `Your pending leave for ${label} will be removed.`,
      onConfirm: () => {
        void (async () => {
          try {
            await withdrawPaidLeave(id)
            await queryClient.invalidateQueries({ queryKey: paidLeaveQueryKeys.all })
            notify('success', { title: 'Request withdrawn' })
          } catch (error) {
            notify('error', { title: 'Unable to withdraw', description: getApiErrorMessage(error) })
          }
        })()
      },
    })
  }

  const leaves = leavesQuery.data ?? []

  return (
    <section className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both space-y-4 rounded-[1.75rem] bg-white p-5 [animation-delay:160ms] sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas text-ink">
            <Plane className="size-[1.1rem]" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight text-ink">My leave requests</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Ask for days off here. A branch manager approves or rejects each request.
            </p>
          </div>
        </div>
        <Button size="sm" className="shrink-0 whitespace-nowrap" onClick={openDialog}>
          <CalendarPlus className="size-4" />
          Request leave
        </Button>
      </div>

      {leavesQuery.isLoading ? (
        <p className="rounded-2xl bg-canvas px-4 py-3 text-sm text-slate-500">Loading your requests…</p>
      ) : leavesQuery.isError ? (
        <p className="rounded-2xl bg-rose-50 px-4 py-3 text-sm text-rose-600">
          Unable to load your requests.{' '}
          <button type="button" className="font-semibold underline" onClick={() => void leavesQuery.refetch()}>
            Try again
          </button>
        </p>
      ) : leaves.length === 0 ? (
        <p className="rounded-2xl bg-canvas px-4 py-3 text-sm text-slate-500">
          No leave requested yet.
        </p>
      ) : (
        <ul className="divide-y divide-slate-100">
          {leaves.map((leave) => {
            const label = rangeLabel(leave.startDate, leave.endDate)
            const status = STATUS_STYLE[leave.status]
            return (
              <li key={leave.id} className="flex items-center gap-3 py-2.5">
                <LeaveDateTile value={leave.startDate} />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-sm font-semibold text-ink">{label}</p>
                  <p className="truncate text-xs text-slate-500">
                    {leave.totalDays} day{leave.totalDays === 1 ? '' : 's'}
                    {leave.notes ? ` · ${leave.notes}` : ''}
                  </p>
                </div>
                {leave.fileUrl ? (
                  <a
                    href={leave.fileUrl}
                    target="_blank"
                    rel="noreferrer"
                    aria-label="Open attached PDF"
                    title="Open attached PDF"
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-slate-500 hover:bg-canvas hover:text-ink"
                  >
                    <Paperclip className="size-3.5" />
                  </a>
                ) : null}
                <span className={cn('shrink-0 rounded-full px-2.5 py-1 text-xs font-semibold', status.className)}>
                  {status.label}
                </span>
                {leave.status === 'pending' ? (
                  <button
                    type="button"
                    aria-label={`Withdraw request for ${label}`}
                    title="Withdraw request"
                    onClick={() => handleWithdraw(leave.id, label)}
                    className="inline-flex size-8 shrink-0 items-center justify-center rounded-full text-slate-500 transition hover:bg-rose-50 hover:text-rose-600"
                  >
                    <Undo2 className="size-3.5" />
                  </button>
                ) : null}
              </li>
            )
          })}
        </ul>
      )}

      <LookupDialog
        open={open}
        onOpenChange={setOpen}
        icon={Plane}
        eyebrow="Paid leave"
        title="Request leave"
        description="Pick the first and last day you're away. Use the same date for a single day."
        submitLabel="Send request"
        isSubmitting={requestMutation.isPending}
        onSubmit={handleSubmit}
        onCancel={() => setOpen(false)}
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <LookupField label="First day" htmlFor="leave-start" required>
            <DatePicker
              value={values.startDate ? parseISO(values.startDate) : undefined}
              onChange={(date) => setValues((v) => ({ ...v, startDate: toDateString(date) }))}
              placeholder="Pick start date"
              title="First day"
              align="start"
              className={pickerClassName}
            />
          </LookupField>
          <LookupField label="Last day" htmlFor="leave-end" required>
            <DatePicker
              value={values.endDate ? parseISO(values.endDate) : undefined}
              onChange={(date) => setValues((v) => ({ ...v, endDate: toDateString(date) }))}
              placeholder="Pick end date"
              title="Last day"
              align="start"
              className={pickerClassName}
            />
          </LookupField>
        </div>
        <LookupField label="Notes" htmlFor="leave-notes">
          <Textarea
            id="leave-notes"
            value={values.notes}
            onChange={(event) => setValues((v) => ({ ...v, notes: event.target.value }))}
            placeholder="Optional, e.g. family event, medical leave"
          />
        </LookupField>
        <LookupField label="Supporting PDF" htmlFor="leave-file" hint="Optional, e.g. a doctor's note.">
          <label
            htmlFor="leave-file"
            className="flex min-h-12 cursor-pointer items-center gap-3 rounded-2xl border border-dashed border-slate-300 bg-canvas/60 px-4 py-2.5 text-sm text-slate-600 transition hover:border-brand-300 hover:bg-brand-50"
          >
            <FilePlus className="size-4 shrink-0 text-brand-600" />
            <span className="flex-1 truncate">{values.file?.name ?? 'Choose a PDF'}</span>
            <input
              id="leave-file"
              type="file"
              accept="application/pdf,.pdf"
              className="sr-only"
              onChange={(event) =>
                setValues((v) => ({ ...v, file: event.target.files?.[0] ?? null }))
              }
            />
          </label>
        </LookupField>
      </LookupDialog>
    </section>
  )
}
