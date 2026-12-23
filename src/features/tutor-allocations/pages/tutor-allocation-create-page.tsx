import { useSearch } from '@tanstack/react-router'
import { UsersRound } from 'lucide-react'

import { PageHeader } from '../../../shared/components/page'
import { AdminShell } from '../../admin/components/admin-shell'
import { emptyTutorAllocationFormValues } from '../api/tutor-allocations-api'
import { TutorAllocationForm } from '../components/tutor-allocation-form'
import { useTutorAllocationForm } from '../hooks/use-tutor-allocation-form'
import {
  programLabel,
  TUTOR_ALLOCATION_PROGRAM_CODES,
  type TutorAllocationProgram,
} from '../lib/programs'

function asProgram(value: string | undefined): TutorAllocationProgram | '' {
  return TUTOR_ALLOCATION_PROGRAM_CODES.find((code) => code === value) ?? ''
}

export default function TutorAllocationCreatePage() {
  const search = useSearch({ strict: false }) as {
    studentId?: string
    paymentId?: string
    program?: string
  }
  const { studentId } = search
  const program = asProgram(search.program)
  // From a payment plan: seat its student on that plan, then go on to the new class.
  const fromPayment =
    search.paymentId && studentId && program
      ? { id: search.paymentId, studentId, program }
      : undefined
  const form = useTutorAllocationForm({
    mode: 'create',
    returnToStudentId: fromPayment ? undefined : studentId,
    fromPayment,
    initialValues: studentId
      ? {
          ...emptyTutorAllocationFormValues,
          program,
          studentIds: [studentId, '', '', ''],
        }
      : emptyTutorAllocationFormValues,
  })
  const backTo = fromPayment
    ? `/student-payments/${fromPayment.id}/edit`
    : studentId
      ? `/students/${studentId}`
      : '/tutor-allocations'

  return (
    <AdminShell mainClassName="px-3 py-4 sm:px-5 sm:py-5">
      <div className="mx-auto max-w-6xl space-y-3">
        <PageHeader
          backTo={backTo}
          backLabel={fromPayment ? 'Payment plan' : studentId ? 'Student' : 'Tutor Allocation'}
          title={fromPayment ? `Add ${programLabel(program)} class` : 'Add class'}
          description={
            fromPayment
              ? 'Opened from the payment plan. Choose private or group, then the programs, sessions and weekly times. Tutors are added after approval.'
              : 'Choose a private student or a group, then set the sessions and weekly times. Tutors are added after approval.'
          }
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
