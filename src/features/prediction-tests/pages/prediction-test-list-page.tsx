import { useNavigate } from '@tanstack/react-router'
import type { Row } from '@tanstack/react-table'
import {
  CalendarPlus,
  ClipboardList,
  Hourglass,
  NotebookPen,
  Plus,
} from 'lucide-react'
import { useMemo } from 'react'

import { isComputerScienceCourse, isNoneCourse } from '../../../shared/api/choices'
import { isFreeRetest } from '../lib/retest'

import { DataTable, ListTabs, ListToolbarFilters } from '../../../shared/components/data-table'
import {
  HeroPillButton,
  HeroSpotlight,
  PageHero,
  type HeroStat,
} from '../../../shared/components/page'
import { useSessionState } from '../../../shared/hooks/use-session-state'
import { AdminShell } from '../../admin/components/admin-shell'
import { ExcelImportExport } from '../../admin/components/excel-import-export'
import { Can } from '../../auth/components/can'
import {
  useCanEditApprovedPayment,
  useIsAcademicLeader,
  useIsMarketing,
  useIsProgramReviewer,
  useIsTutorReviewer,
  useLocksPaymentStatus,
  useModulePermissions,
} from '../../auth/hooks/use-permissions'
import { PredictionTestBulkStatusBar } from '../components/prediction-test-bulk-status-bar'
import { PredictionTestListFiltersMenu } from '../components/prediction-test-list-filters'
import { getPredictionTestListColumns } from '../components/prediction-test-list-columns'
import {
  PredictionTestListErrorState,
  PredictionTestListLoadingState,
} from '../components/prediction-test-list-states'
import { usePredictionTestsQuery } from '../hooks/use-prediction-tests-query'
import type { PredictionTestListItem } from '../types/prediction-test'

type Queue = 'all' | 'awaiting_finance' | 'needs_scores' | 'scored' | 'paid' | 'void'

type PredictionTestListFilterState = {
  counsellorId: string
  queue: Queue
}

const EMPTY_FILTERS: PredictionTestListFilterState = {
  counsellorId: '',
  queue: 'all',
}

function hasAnyScore(row: PredictionTestListItem) {
  return [
    row.listening,
    row.reading,
    row.writing,
    row.speaking,
    row.math,
    row.writtenTestScore,
  ].some((value) => value != null)
}

// Work queues: Finance approves fees, the counsellor or test tutor enters scores.
const QUEUES: Record<Queue, { label: string; match: (row: PredictionTestListItem) => boolean }> = {
  all: { label: 'All', match: () => true },
  awaiting_finance: { label: 'Waiting for Finance', match: (row) => row.status === 'pending' },
  needs_scores: {
    label: 'Needs scores',
    // Computer Science and "None" have no scores to enter.
    match: (row) =>
      row.status !== 'void' &&
      !hasAnyScore(row) &&
      !isComputerScienceCourse(row.studentCourse) &&
      !isNoneCourse(row.studentCourse),
  },
  scored: { label: 'Scored', match: hasAnyScore },
  // Free Mid/Final tests are saved as approved but were never a fee.
  paid: {
    label: 'Approved',
    match: (row) => row.status === 'approved' && !isFreeRetest(row.retestKind),
  },
  void: { label: 'Void', match: (row) => row.status === 'void' },
}

const PAYMENT_QUEUES: Queue[] = ['all', 'awaiting_finance', 'needs_scores', 'paid', 'void']
const REVIEW_QUEUES: Queue[] = ['all', 'needs_scores', 'scored']

function isThisMonth(value: string) {
  const date = new Date(value)
  const now = new Date()
  return (
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth()
  )
}

function filterPredictionTest(row: PredictionTestListItem, search: string) {
  return row.studentName.toLowerCase().includes(search)
}

export default function PredictionTestListPage() {
  const navigate = useNavigate()
  const isProgramReviewer = useIsProgramReviewer()
  const isAcademicLeader = useIsAcademicLeader()
  const isTutorReviewer = useIsTutorReviewer()
  const [filters, setFilters] = useSessionState<PredictionTestListFilterState>(
    'list-filters:prediction-tests',
    EMPTY_FILTERS,
  )
  const { canChange } = useModulePermissions('predictionTests')
  const lockPaymentStatus = useLocksPaymentStatus()
  const hideCounsellorFilter = useIsMarketing()
  const hidePayment = isProgramReviewer
  const canBulkUpdateStatus = canChange && !lockPaymentStatus && !hidePayment
  const canEditApprovedPayment = useCanEditApprovedPayment()
  const listColumns = getPredictionTestListColumns({ hidePayment })
  const queues = hidePayment ? REVIEW_QUEUES : PAYMENT_QUEUES
  const queue = queues.includes(filters.queue) ? filters.queue : 'all'
  const setQueue = (next: Queue) => setFilters((current) => ({ ...current, queue: next }))
  // Every test loads at once, so each queue below gets a real count.
  const testsQuery = usePredictionTestsQuery({
    counsellorId: hideCounsellorFilter
      ? undefined
      : filters.counsellorId || undefined,
    status: 'all',
  })

  const allTests = useMemo(
    () => testsQuery.data?.data ?? [],
    [testsQuery.data?.data],
  )
  const tests = useMemo(
    () => allTests.filter(QUEUES[queue].match),
    [allTests, queue],
  )
  const loaded = testsQuery.isSuccess
  const countOf = (target: Queue) =>
    loaded ? allTests.filter(QUEUES[target].match).length : '–'

  const heroStats: HeroStat[] = hidePayment
    ? [
        {
          id: 'all',
          label: 'Tests',
          value: countOf('all'),
          icon: ClipboardList,
          caption: 'In your review list',
          hint: 'Show every test',
          active: queue === 'all',
          onSelect: () => setQueue('all'),
        },
        {
          id: 'needs-scores',
          label: 'Needs scores',
          value: countOf('needs_scores'),
          icon: NotebookPen,
          caption: 'No score entered yet',
          hint: 'Show tests waiting for scores',
          active: queue === 'needs_scores',
          onSelect: () => setQueue('needs_scores'),
        },
        {
          id: 'month',
          label: 'This month',
          value: loaded
            ? allTests.filter((test) => isThisMonth(test.createdAt)).length
            : '–',
          icon: CalendarPlus,
          caption: 'New tests added',
        },
      ]
    : [
        {
          id: 'all',
          label: 'Tests',
          value: countOf('all'),
          icon: ClipboardList,
          hint: 'Show all prediction tests',
          active: queue === 'all',
          onSelect: () => setQueue('all'),
        },
        {
          id: 'awaiting-finance',
          label: 'Waiting for Finance',
          value: countOf('awaiting_finance'),
          icon: Hourglass,
          caption: 'Test fee not approved yet',
          hint: 'Show fees waiting for Finance',
          active: queue === 'awaiting_finance',
          onSelect: () => setQueue('awaiting_finance'),
        },
        {
          id: 'needs-scores',
          label: 'Needs scores',
          value: countOf('needs_scores'),
          icon: NotebookPen,
          caption: 'No score entered yet',
          hint: 'Show tests waiting for scores',
          active: queue === 'needs_scores',
          onSelect: () => setQueue('needs_scores'),
        },
      ]

  function openCreate() {
    void navigate({ to: '/prediction-tests/new', search: {} })
  }

  const listFilters = (
    <ListToolbarFilters>
      <ListTabs
        ariaLabel="Work queue"
        value={queue}
        onChange={(next) => setQueue(next as Queue)}
        tabs={queues.map((value) => ({
          value,
          label: QUEUES[value].label,
          count: loaded ? allTests.filter(QUEUES[value].match).length : null,
        }))}
      />
      {/* Payment status lives in the queue tabs; this menu keeps the counsellor filter. */}
      {hideCounsellorFilter ? null : (
        <PredictionTestListFiltersMenu
          status="all"
          counsellorId={filters.counsellorId}
          hidePayment
          hideCounsellor={false}
          onStatusChange={() => {}}
          onCounsellorChange={(counsellorId) =>
            setFilters((current) => ({ ...current, counsellorId }))
          }
          onClear={() => setFilters((current) => ({ ...current, counsellorId: '' }))}
        />
      )}
    </ListToolbarFilters>
  )

  return (
    <AdminShell mainClassName="px-3 pb-6 sm:px-5">
      <div className="space-y-3">
        <PageHero
          eyebrow="Leads"
          title="Prediction Tests"
          description={
            isAcademicLeader
              ? 'Review prediction test scores.'
              : isTutorReviewer
                ? 'Review prediction tests, and General English Prediction Test students assigned to you.'
                : 'Placement test scores and test fees for each prospective student, from booking to Finance approval.'
          }
          theme="dawn"
          pattern="dots"
          stats={heroStats}
          spotlight={
            <Can module="predictionTests" action="add">
              <HeroSpotlight
                title="Book a prediction test"
                description="Pick the student and record the fee. Scores can wait until they finish."
                actions={
                  <HeroPillButton icon={Plus} onClick={openCreate}>
                    Add prediction test
                  </HeroPillButton>
                }
              />
            </Can>
          }
        />

        {testsQuery.isLoading ? <PredictionTestListLoadingState /> : null}

        {testsQuery.isError ? (
          <div className="space-y-2">
            {listFilters}
            <PredictionTestListErrorState
              onRetry={() => void testsQuery.refetch()}
            />
          </div>
        ) : null}

        {testsQuery.isSuccess ? (
          <div className="animate-in fade-in slide-in-from-bottom-2 fill-mode-both">
            <DataTable
              variant="soft"
              title={hidePayment ? 'Test Records' : 'Test & Payment Records'}
              description={
                hidePayment
                  ? 'Find a student and open their test to review scores.'
                  : 'Find a student, check their scores and payment, or select rows to update payment status together.'
              }
              totalLabel="tests"
              columns={listColumns}
              data={tests}
              searchPlaceholder="Search by student name..."
              searchVariant="pill"
              globalFilterFn={filterPredictionTest}
              initialPageSize={10}
              emptyMessage={
                queue !== 'all' || (!hideCounsellorFilter && filters.counsellorId)
                  ? 'Nothing in this queue'
                  : 'No prediction tests yet'
              }
              enableRowSelection={
                canBulkUpdateStatus &&
                (canEditApprovedPayment ||
                  ((row: Row<PredictionTestListItem>) =>
                    row.original.status !== 'approved'))
              }
              getRowId={(row) => row.id}
              selectionToolbar={(ctx) => <PredictionTestBulkStatusBar {...ctx} />}
              toolbarFilters={listFilters}
              toolbarActions={
                <ExcelImportExport
                  resource="prediction-tests"
                  module="predictionTests"
                  exportOnly
                />
              }
            />
          </div>
        ) : null}
      </div>
    </AdminShell>
  )
}
