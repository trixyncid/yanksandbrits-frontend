import { useSearch } from '@tanstack/react-router'
import { ClipboardList } from 'lucide-react'

import { PageHeader } from '../../../shared/components/page'
import { AdminShell } from '../../admin/components/admin-shell'
import { PredictionTestForm } from '../components/prediction-test-form'
import { emptyPredictionTestFormValues } from '../api/prediction-tests-api'
import { usePredictionTestForm } from '../hooks/use-prediction-test-form'

export default function PredictionTestCreatePage() {
  const { studentId, enrolledStudentId, branchId } = useSearch({ strict: false }) as {
    studentId?: string
    enrolledStudentId?: string
    branchId?: string
  }
  const returnTo = enrolledStudentId
    ? { kind: 'student' as const, id: enrolledStudentId }
    : studentId
      ? { kind: 'lead' as const, id: studentId }
      : undefined
  const form = usePredictionTestForm({
    mode: 'create',
    returnTo,
    initialValues: {
      ...emptyPredictionTestFormValues,
      studentSource: enrolledStudentId ? 'enrolled' : 'prospect',
      studentId: enrolledStudentId ?? studentId ?? '',
      branchId: branchId ?? '',
    },
  })

  return (
    <AdminShell mainClassName="px-3 py-4 sm:px-5 sm:py-5">
      <div className="mx-auto max-w-6xl space-y-3">
        <PageHeader
          backTo={
            returnTo?.kind === 'lead'
              ? `/prospective-students/${returnTo.id}/edit`
              : returnTo?.kind === 'student'
                ? `/students/${returnTo.id}`
                : '/prediction-tests'
          }
          backLabel={
            returnTo?.kind === 'lead' ? 'Student response' : returnTo?.kind === 'student' ? 'Student' : 'Prediction Tests'
          }
          title="Add prediction test"
          description="Choose a student and record the payment. Scores can be added after the student finishes the test."
          icon={ClipboardList}
          theme="dawn"
          pattern="dots"
        />

        <PredictionTestForm
          mode="create"
          values={form.values}
          errors={form.errors}
          isSubmitting={form.isSubmitting}
          onChange={form.updateField}
          onSubmit={form.submit}
          onCancel={form.cancel}
        />
      </div>
    </AdminShell>
  )
}
