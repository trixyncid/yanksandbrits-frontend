import { useSearch } from '@tanstack/react-router'
import { UsersRound } from 'lucide-react'

import { PageHeader } from '../../../shared/components/page'
import { AdminShell } from '../../admin/components/admin-shell'
import { emptyTutorAllocationFormValues } from '../api/tutor-allocations-api'
import { TutorAllocationForm } from '../components/tutor-allocation-form'
import { useTutorAllocationForm } from '../hooks/use-tutor-allocation-form'

export default function TutorAllocationCreatePage() {
  const { studentId } = useSearch({ strict: false }) as { studentId?: string }
  const form = useTutorAllocationForm({
    mode: 'create',
    returnToStudentId: studentId,
    initialValues: studentId
      ? {
          ...emptyTutorAllocationFormValues,
          studentIds: [studentId, '', '', ''],
        }
      : emptyTutorAllocationFormValues,
  })

  return (
    <AdminShell mainClassName="px-3 py-4 sm:px-5 sm:py-5">
      <div className="mx-auto max-w-6xl space-y-3">
        <PageHeader
          backTo={studentId ? `/students/${studentId}` : '/tutor-allocations'}
          backLabel={studentId ? 'Student' : 'Tutor Allocation'}
          title="Add class"
          description="Choose a private student or a group, then set the sessions and weekly times. Tutors are added after approval."
          icon={UsersRound}
          theme="harbor"
          pattern="ribbons"
        />
        <TutorAllocationForm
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
