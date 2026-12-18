import { Pencil, UserRound } from 'lucide-react'

import { courseLabel } from '../../../shared/api/choices'
import { Button } from '../../../shared/components/ui/button'
import { cn } from '../../../shared/lib/cn'
import { Can } from '../../auth/components/can'
import type { ProspectiveStudentListItem } from '../types/prospective-student'

function Detail({ label, value, wide }: { label: string; value: string; wide?: boolean }) {
  return (
    <div className={cn('min-w-0 rounded-2xl bg-canvas px-3.5 py-2.5', wide && 'sm:col-span-2')}>
      <dt className="text-xs font-medium text-slate-500">{label}</dt>
      <dd className={cn('mt-0.5 text-sm font-semibold break-words', value ? 'text-ink' : 'text-slate-400')}>
        {value || '—'}
      </dd>
    </div>
  )
}

/** Read-only lead details; editing opens the full form. */
export function LeadDetailsCard({
  lead,
  onEdit,
  onCancelLead,
}: {
  lead: ProspectiveStudentListItem
  onEdit: () => void
  /** Shown only while the lead is still open. */
  onCancelLead?: () => void
}) {
  const gender = lead.gender === 'male' ? 'Male' : lead.gender === 'female' ? 'Female' : ''
  const referredBy = lead.referralStudentName || lead.referralName
  const scores = [
    ['L', lead.listening],
    ['R', lead.reading],
    ['W', lead.writing],
    ['S', lead.speaking],
  ]
    .filter(([, value]) => value)
    .map(([key, value]) => `${key} ${value}`)
    .join(' · ')

  return (
    <section className="space-y-4 rounded-[1.75rem] bg-white p-5 sm:p-6">
      <div className="flex items-start justify-between gap-3">
        <div className="flex min-w-0 items-start gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas text-ink">
            <UserRound className="size-[1.1rem]" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <h2 className="text-base font-bold tracking-tight text-ink">Details</h2>
            <p className="mt-0.5 text-xs text-slate-500">Contact, consult and source.</p>
          </div>
        </div>
        <Can module="prospectiveStudents" action="change">
          <div className="flex shrink-0 flex-wrap items-center justify-end gap-2">
            {onCancelLead ? (
              <button
                type="button"
                onClick={onCancelLead}
                className="rounded-full px-3 py-1.5 text-sm font-semibold text-rose-600 transition hover:bg-rose-50 focus-visible:ring-2 focus-visible:ring-rose-200 focus-visible:outline-none"
              >
                Mark as cancelled
              </button>
            ) : null}
            <Button variant="soft" size="sm" className="whitespace-nowrap" onClick={onEdit}>
              <Pencil className="size-3.5" />
              Edit details
            </Button>
          </div>
        </Can>
      </div>
      <dl className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-4">
        <Detail label="Phone" value={lead.phone} />
        <Detail label="Email" value={lead.email} />
        <Detail label="Prediction test" value={lead.course ? courseLabel(lead.course) : ''} />
        <Detail label="Gender · Age" value={[gender, lead.age != null ? `${lead.age} yrs` : ''].filter(Boolean).join(' · ')} />
        <Detail label="Education counsellor" value={lead.educationCounsellor === '—' ? '' : lead.educationCounsellor} />
        <Detail label="Branch" value={lead.branch === '—' ? '' : lead.branch} />
        <Detail label="How they heard about us" value={lead.resource} />
        <Detail label="Referred by" value={referredBy} />
        <Detail label="SR number" value={lead.srNumber} />
        <Detail
          label="Earlier language test"
          value={lead.languageTest ? `${lead.languageTest}${scores ? ` (${scores})` : ''}` : ''}
        />
        <Detail label="Address" value={lead.address} wide />
      </dl>
    </section>
  )
}
