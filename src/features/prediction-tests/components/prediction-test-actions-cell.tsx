import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { requestDeleteConfirm } from '../../../shared/lib/delete-confirm-store'
import { notify } from '../../../shared/lib/notify'
import { useInvalidateNavBadges } from '../../admin/hooks/use-nav-badges-query'
import { Can } from '../../auth/components/can'
import { useLocksPaymentStatus } from '../../auth/hooks/use-permissions'
import {
  bulkUpdatePredictionTestStatus,
  deletePredictionTest,
} from '../api/prediction-tests-api'
import { predictionTestQueryKeys } from '../api/prediction-test-query-keys'
import type { PredictionTestListItem } from '../types/prediction-test'

export function PredictionTestActionsCell({
  test,
}: {
  test: PredictionTestListItem
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const invalidateNavBadges = useInvalidateNavBadges()
  // Finance decides a waiting fee right here, without opening the test.
  const canDecide = !useLocksPaymentStatus() && test.status === 'pending'
  const [deciding, setDeciding] = useState(false)

  function decide(status: 'approved' | 'void') {
    setDeciding(true)
    void bulkUpdatePredictionTestStatus([test.id], status)
      .then(async () => {
        await queryClient.invalidateQueries()
        invalidateNavBadges()
        notify('success', {
          title: status === 'approved' ? 'Test fee approved' : 'Test fee voided',
          description: test.studentName,
        })
      })
      .catch((error) => {
        notify('error', {
          title: 'Unable to update the test fee',
          description: getApiErrorMessage(error),
        })
      })
      .finally(() => setDeciding(false))
  }

  return (
    <div className="flex items-center justify-center gap-2">
      {canDecide ? (
        <Can module="predictionTests" action="change">
          <button
            type="button"
            disabled={deciding}
            onClick={() => decide('approved')}
            aria-label={`Approve the test fee for ${test.studentName}`}
            className="inline-flex h-9 items-center justify-center rounded-full bg-emerald-600 px-3.5 text-sm font-semibold whitespace-nowrap text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            Approve
          </button>
          <button
            type="button"
            disabled={deciding}
            onClick={() => decide('void')}
            aria-label={`Void the test fee for ${test.studentName}`}
            className="inline-flex h-9 items-center justify-center rounded-full bg-canvas px-3 text-sm font-semibold whitespace-nowrap text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
          >
            Void
          </button>
        </Can>
      ) : null}
      <button
          type="button"
          aria-label={`Open prediction test for ${test.studentName}`}
          onClick={() =>
            void navigate({
              to: '/prediction-tests/$testId/edit',
              params: { testId: test.id },
            })
          }
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-canvas px-3.5 text-sm font-semibold whitespace-nowrap text-ink transition hover:bg-ink hover:text-white"
        >
          Open
          <ArrowRight className="size-3.5" aria-hidden />
        </button>
      <Can module="predictionTests" action="delete">
        <button
          type="button"
          aria-label={`Delete prediction test for ${test.studentName}`}
          title="Delete prediction test"
          onClick={() =>
            requestDeleteConfirm({
              title: `Delete ${test.studentName}'s prediction test?`,
              description: `This permanently removes the prediction test for ${test.studentName}, including its scores, payment record and uploaded proofs. This cannot be undone.`,
              confirmLabel: 'Delete test',
              onConfirm: () => {
                void deletePredictionTest(test.id)
                  .then(async () => {
                    await queryClient.invalidateQueries({
                      queryKey: predictionTestQueryKeys.all,
                    })
                    invalidateNavBadges()
                    notify('success', {
                      title: 'Prediction test deleted',
                      description: `Prediction test for ${test.studentName} has been removed.`,
                    })
                  })
                  .catch((error) => {
                    notify('error', {
                      title: 'Unable to delete prediction test',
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
