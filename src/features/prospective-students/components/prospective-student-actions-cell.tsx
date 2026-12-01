import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Trash2 } from 'lucide-react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { requestDeleteConfirm } from '../../../shared/lib/delete-confirm-store'
import { notify } from '../../../shared/lib/notify'
import { Can } from '../../auth/components/can'
import { deleteProspectiveStudent } from '../api/prospective-students-api'
import { prospectiveStudentQueryKeys } from '../api/prospective-student-query-keys'
import type { ProspectiveStudentListItem } from '../types/prospective-student'
import { LeadNextAction } from './lead-next-action'

export function ProspectiveStudentActionsCell({
  student,
}: {
  student: ProspectiveStudentListItem
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()

  return (
    <div className="flex items-center justify-center gap-2">
      <LeadNextAction lead={student} />
      <Can module="prospectiveStudents" action="change">
        <button
          type="button"
          aria-label={`Edit ${student.fullName}`}
          onClick={() =>
            void navigate({
              to: '/prospective-students/$prospectiveStudentId/edit',
              params: { prospectiveStudentId: student.id },
            })
          }
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-canvas px-3.5 text-sm font-semibold text-ink transition hover:bg-ink hover:text-white"
        >
          Open
          <ArrowRight className="size-3.5" aria-hidden />
        </button>
      </Can>
      <Can module="prospectiveStudents" action="delete">
        <button
          type="button"
          aria-label={`Delete ${student.fullName}`}
          title="Delete lead"
          onClick={() =>
            requestDeleteConfirm({
              title: `Delete ${student.fullName}?`,
              description: `This permanently removes the lead for ${student.fullName}, including their contact and consult details. This cannot be undone.`,
              confirmLabel: 'Delete lead',
              onConfirm: () => {
                void deleteProspectiveStudent(student.id)
                  .then(async () => {
                    await queryClient.invalidateQueries({
                      queryKey: prospectiveStudentQueryKeys.all,
                    })
                    notify('success', {
                      title: 'Lead deleted',
                      description: `${student.fullName} has been removed.`,
                    })
                  })
                  .catch((error) => {
                    notify('error', {
                      title: 'Unable to delete lead',
                      description: getApiErrorMessage(error),
                    })
                  })
              },
            })
          }
          className="inline-flex size-9 items-center justify-center rounded-full bg-canvas text-rose-500 transition hover:bg-rose-500 hover:text-white"
        >
          <Trash2 className="size-3.5" />
        </button>
      </Can>
    </div>
  )
}
