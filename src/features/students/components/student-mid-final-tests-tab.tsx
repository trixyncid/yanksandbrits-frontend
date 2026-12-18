import { useQuery } from '@tanstack/react-query'
import { Link } from '@tanstack/react-router'
import { ClipboardCheck, Loader2, Plus } from 'lucide-react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { EmptyState } from '../../../shared/components/page'
import { buttonVariants } from '../../../shared/components/ui/button-variants'
import { fetchPredictionTests } from '../../prediction-tests/api/prediction-tests-api'
import { predictionTestQueryKeys } from '../../prediction-tests/api/prediction-test-query-keys'
import { PredictionTestStatusPill } from '../../prediction-tests/components/prediction-test-status-pill'
import {
  isFreeRetest,
  NO_FEE_PILL_CLASS,
  RETEST_PROGRAM_COURSE,
  retestKindLabel,
  retestProgramLabel,
  type RetestProgram,
} from '../../prediction-tests/lib/retest'
import type { PredictionTestListItem } from '../../prediction-tests/types/prediction-test'
import type { StudentDetail } from '../types/student'

function scoreSummary(test: PredictionTestListItem): string {
  const course = RETEST_PROGRAM_COURSE[test.retestProgram as RetestProgram] ?? test.studentCourse
  const parts: [string, number | null][] =
    course === 'GEN'
      ? [['Written', test.writtenTestScore]]
      : course === 'SAT'
        ? [
            ['Reading & Writing', test.reading],
            ['Math', test.math],
          ]
        : [
            ['L', test.listening],
            ['R', test.reading],
            ['W', test.writing],
            ['S', test.speaking],
          ]
  const filled = parts.filter(([, value]) => value != null)
  return filled.length === 0
    ? 'No scores yet'
    : filled.map(([label, value]) => `${label} ${value}`).join(' · ')
}

function formatDay(value: string): string {
  const date = new Date(value)
  return Number.isNaN(date.getTime())
    ? '—'
    : date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })
}

export function StudentMidFinalTestsTab({ student }: { student: StudentDetail }) {
  const filters = { retestForId: student.id, status: 'all' as const }
  const testsQuery = useQuery({
    queryKey: predictionTestQueryKeys.list(filters),
    queryFn: () => fetchPredictionTests(filters),
  })
  const tests = testsQuery.data?.data ?? []

  const addLink = (
    <Link
      to="/prediction-tests/new"
      search={{ enrolledStudentId: student.id, branchId: student.branchId ?? undefined }}
      className={buttonVariants({ size: 'sm' })}
    >
      <Plus className="size-4" />
      Add Pre / Mid / Final test
    </Link>
  )

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-[1.75rem] bg-white px-5 py-4 sm:px-6">
        <div className="flex min-w-0 items-center gap-3">
          <span className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-canvas text-ink">
            <ClipboardCheck className="size-[1.1rem]" strokeWidth={1.9} />
          </span>
          <div className="min-w-0">
            <h3 className="text-base font-bold tracking-tight text-ink">Pre, Mid &amp; Final Tests</h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Prediction tests taken during IELTS A, IELTS B, SAT or General English.
            </p>
          </div>
        </div>
        {tests.length > 0 ? addLink : null}
      </div>

      {testsQuery.isLoading ? (
        <div className="flex items-center justify-center gap-2 rounded-[1.75rem] bg-white p-8 text-sm text-slate-500">
          <Loader2 className="size-4 animate-spin" />
          Loading tests...
        </div>
      ) : testsQuery.isError ? (
        <EmptyState
          icon={ClipboardCheck}
          title="Unable to load tests"
          description={getApiErrorMessage(testsQuery.error)}
        />
      ) : tests.length === 0 ? (
        <EmptyState
          icon={ClipboardCheck}
          title="No Pre, Mid or Final tests yet"
          description="Record a Pre Test, Mid Test or Final Test for this student's program."
          action={addLink}
        />
      ) : (
        <div className="overflow-x-auto rounded-[1.75rem] bg-white">
          <table className="w-full min-w-[40rem] text-left text-sm">
            <thead className="text-xs font-semibold text-slate-500">
              <tr>
                <th className="px-5 py-3">Test</th>
                <th className="px-3 py-3">Program</th>
                <th className="px-3 py-3">Scores</th>
                <th className="px-3 py-3">Date</th>
                <th className="px-5 py-3">Fee</th>
              </tr>
            </thead>
            <tbody>
              {tests.map((test) => (
                <tr key={test.id} className="border-t border-canvas">
                  <td className="px-5 py-3 font-semibold text-ink">
                    <Link
                      to="/prediction-tests/$testId/edit"
                      params={{ testId: test.id }}
                      className="hover:text-brand-700 hover:underline"
                    >
                      {retestKindLabel(test.retestKind) || 'Prediction test'}
                    </Link>
                  </td>
                  <td className="px-3 py-3 text-ink">
                    {retestProgramLabel(test.retestProgram) || '—'}
                  </td>
                  <td className="px-3 py-3 tabular-nums text-slate-600">{scoreSummary(test)}</td>
                  <td className="px-3 py-3 text-slate-600">{formatDay(test.createdAt)}</td>
                  <td className="px-5 py-3">
                    {isFreeRetest(test.retestKind) ? (
                      <span className={NO_FEE_PILL_CLASS}>No fee</span>
                    ) : (
                      <PredictionTestStatusPill status={test.status} />
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  )
}
