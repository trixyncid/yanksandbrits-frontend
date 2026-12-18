import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Trash2 } from 'lucide-react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { requestDeleteConfirm } from '../../../shared/lib/delete-confirm-store'
import { notify } from '../../../shared/lib/notify'
import { cn } from '../../../shared/lib/cn'
import { Can } from '../../auth/components/can'
import { useCanApproveTutorAllocation } from '../../auth/hooks/use-permissions'
import { deleteTutorAllocation } from '../api/tutor-allocations-api'
import { tutorAllocationQueryKeys } from '../api/tutor-allocation-query-keys'
import {
  allocationStage,
  isViewersTurn,
  type AllocationStage,
  type AllocationViewer,
} from '../lib/allocation-status'
import type { TutorAllocationListItem } from '../types/tutor-allocation'

/** The button names the viewer's own step, so the list reads as a to-do list. */
const TURN_LABEL: Record<AllocationStage, string> = {
  awaiting: 'Approve',
  approved: 'Choose tutors',
  tutors: 'Hand over',
  assigned: 'Open',
}

export function TutorAllocationActionsCell({
  allocation,
  viewer,
}: {
  allocation: TutorAllocationListItem
  viewer: AllocationViewer
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canApprove = useCanApproveTutorAllocation()
  const stage = allocationStage(allocation)
  const mine = isViewersTurn(stage, viewer)
  const label = allocation.members
    .map((member) => member.studentName)
    .join(', ')

  return (
    <div className="flex items-center justify-center gap-2">
      <button
        type="button"
        aria-label={`${mine ? TURN_LABEL[stage] : 'Open'} class for ${label || 'these students'}`}
        title="Open class"
        onClick={() =>
          void navigate({
            to: '/tutor-allocations/$allocationId/edit',
            params: { allocationId: allocation.id },
          })
        }
        className={cn(
          'inline-flex h-9 items-center justify-center gap-1.5 rounded-full px-3.5 text-sm font-semibold whitespace-nowrap transition',
          mine
            ? 'bg-ink text-white hover:bg-ink-soft'
            : 'bg-canvas text-ink hover:bg-ink hover:text-white',
        )}
      >
        {mine ? TURN_LABEL[stage] : 'Open'}
        <ArrowRight className="size-3.5" />
      </button>
      {/* Only a branch manager deletes, and never after hand-over (same as the server). */}
      {canApprove && !allocation.programsAssigned ? (
        <Can module="tutorAllocations" action="delete">
          <button
            type="button"
            aria-label={`Delete class for ${label || 'these students'}`}
            title="Delete class"
            onClick={() =>
              requestDeleteConfirm({
                title: label
                  ? `Delete the class for ${label}?`
                  : 'Delete this class?',
                description: `This permanently removes the ${allocation.classType === 'private' ? 'private class' : `group class of ${allocation.groupSize}`}${label ? ` for ${label}` : ''}, with its tutors and weekly schedule. This can't be undone.`,
                onConfirm: () => {
                  void (async () => {
                    try {
                      await deleteTutorAllocation(allocation.id)
                      await queryClient.invalidateQueries({
                        queryKey: tutorAllocationQueryKeys.all,
                      })
                      notify('success', {
                        title: 'Class deleted',
                        description: label
                          ? `The class for ${label} has been removed.`
                          : 'The class has been removed.',
                      })
                    } catch (error) {
                      notify('error', {
                        title: 'Unable to delete class',
                        description: getApiErrorMessage(error),
                      })
                    }
                  })()
                },
              })
            }
            className="inline-flex size-9 items-center justify-center rounded-full bg-canvas text-rose-500 transition hover:bg-rose-500 hover:text-white"
          >
            <Trash2 className="size-3.5" />
          </button>
        </Can>
      ) : null}
    </div>
  )
}
