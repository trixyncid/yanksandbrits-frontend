import { Link } from '@tanstack/react-router'
import type { ColumnDef } from '@tanstack/react-table'

import { BookOpen, Mail, Phone, Users } from 'lucide-react'

import { DataTableColumnHeader } from '../../../shared/components/data-table'
import { courseLabel } from '../api/prospective-students-api'
import { getInitials } from '../lib/lead-status'
import { leadNextStep } from '../lib/lead-next-step'
import type { ProspectiveStudentListItem } from '../types/prospective-student'
import { LeadJourneyProgress } from './lead-journey-progress'
import { ProspectiveStudentActionsCell } from './prospective-student-actions-cell'

function formatDate(value: string) {
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(value))
}

const counsellorColumn: ColumnDef<ProspectiveStudentListItem> = {
    accessorKey: 'educationCounsellor',
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Education Counsellor"
        align="center"
      />
    ),
    cell: ({ row }) => (
      <p className="text-center text-xs font-medium text-slate-600">
        {row.original.educationCounsellor || '-'}
      </p>
    ),
  }

/** Counsellors only ever see their own leads, so their counsellor column is dropped. */
export const prospectiveStudentListColumns = (
  showCounsellor: boolean,
): ColumnDef<ProspectiveStudentListItem>[] => [
  {
    id: 'studentDetail',
    accessorFn: (row) => `${row.fullName} ${row.email} ${row.phone}`,
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Student" />
    ),
    cell: ({ row }) => (
      <div className="flex min-w-[15rem] items-center gap-3 py-0.5">
        <div className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-brand-50 text-xs font-bold tracking-wide text-brand-700">
          {getInitials(row.original.fullName)}
        </div>
        <div className="min-w-0">
          <div className="flex items-center gap-1.5">
            <Link
              to="/prospective-students/$prospectiveStudentId/edit"
              params={{ prospectiveStudentId: row.original.id }}
              className="truncate text-sm font-semibold text-slate-900 underline-offset-4 hover:underline focus-visible:underline focus-visible:outline-none"
            >
              {row.original.fullName}
            </Link>
            {row.original.gender ? (
              <span className="shrink-0 rounded-full bg-canvas px-2 py-0.5 text-[10px] font-semibold text-slate-500">
                {row.original.gender === 'male' ? 'Male' : 'Female'}
              </span>
            ) : null}
            {row.original.responseSize > 1 ? (
              <span
                className="inline-flex shrink-0 items-center gap-1 rounded-full bg-violet-50 px-2 py-0.5 text-[10px] font-semibold text-violet-700"
                title="Came in with other students in one response; counts once for the counsellor."
              >
                <Users aria-hidden className="size-3" />
                Response of {row.original.responseSize}
              </span>
            ) : null}
          </div>
          <p className="mt-0.5 flex items-center gap-1 truncate text-xs text-slate-500">
            <Phone aria-hidden className="size-3 shrink-0 text-slate-400" />
            {row.original.phone || '—'}
          </p>
          {row.original.email ? (
            <p className="flex items-center gap-1 truncate text-xs text-slate-500">
              <Mail aria-hidden className="size-3 shrink-0 text-slate-400" />
              <span className="truncate">{row.original.email}</span>
            </p>
          ) : null}
          {row.original.course ? (
            <span className="mt-1 flex w-fit max-w-full items-center gap-1 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
              <BookOpen aria-hidden className="size-3 shrink-0" />
              <span className="truncate">{courseLabel(row.original.course)}</span>
            </span>
          ) : null}
        </div>
      </div>
    ),
  },
  {
    accessorKey: 'status',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Progress" align="center" />
    ),
    cell: ({ row }) => (
      <div className="flex min-w-[9rem] flex-col items-center text-center">
        <LeadJourneyProgress lead={row.original} />
        <p className="mt-1 text-xs text-slate-500">{leadNextStep(row.original).text}</p>
      </div>
    ),
  },
  ...(showCounsellor ? [counsellorColumn] : []),
  {
    accessorKey: 'createdAt',
    header: ({ column }) => (
      <DataTableColumnHeader
        column={column}
        title="Added"
        align="center"
      />
    ),
    cell: ({ row }) => (
      <p className="text-center text-xs font-medium text-slate-600">
        {formatDate(row.original.createdAt)}
      </p>
    ),
  },
  {
    accessorKey: 'branch',
    header: ({ column }) => (
      <DataTableColumnHeader column={column} title="Branch" align="center" />
    ),
    cell: ({ row }) => (
      <p className="text-center text-xs font-medium text-slate-600">
        {row.original.branch}
      </p>
    ),
  },
  {
    id: 'actions',
    enableSorting: false,
    size: 200,
    meta: { sticky: 'right' },
    header: () => (
      <span className="block text-center text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
        Action
      </span>
    ),
    cell: ({ row }) => <ProspectiveStudentActionsCell student={row.original} />,
  },
]
