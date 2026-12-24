import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowRight, Lock, Trash2 } from 'lucide-react'
import { useState } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { formatCurrencyAmount } from '../../../shared/lib/currency'
import { requestDeleteConfirm } from '../../../shared/lib/delete-confirm-store'
import { notify } from '../../../shared/lib/notify'
import { Can } from '../../auth/components/can'
import { useInvalidateNavBadges } from '../../admin/hooks/use-nav-badges-query'
import {
  useCanEditApprovedPayment,
  useLocksPaymentStatus,
} from '../../auth/hooks/use-permissions'
import {
  bulkUpdateStudentPaymentTermStatus,
  deleteStudentPayment,
} from '../api/student-payments-api'
import { isUnpaidTerm } from '../lib/payment-display'
import { InvoiceButton } from './invoice-button'
import { studentPaymentQueryKeys } from '../api/student-payment-query-keys'
import type { StudentPaymentListItem } from '../types/student-payment'

export function StudentPaymentActionsCell({
  payment,
}: {
  payment: StudentPaymentListItem
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const canEditApprovedPayment = useCanEditApprovedPayment()
  const deleteLocked =
    !canEditApprovedPayment &&
    payment.terms.some((term) => term.status === 'approved')

  // Payments the student has made that wait for Finance (not ones still due).
  const invalidateNavBadges = useInvalidateNavBadges()
  const locksStatus = useLocksPaymentStatus()
  const waiting = locksStatus
    ? []
    : payment.terms.filter((term) => term.status === 'pending' && !isUnpaidTerm(term))
  const waitingAmount = waiting.reduce((sum, term) => sum + term.amount, 0)
  const [deciding, setDeciding] = useState(false)

  function decide(status: 'approved' | 'void') {
    setDeciding(true)
    void bulkUpdateStudentPaymentTermStatus(payment.id, waiting.map((term) => term.id), status)
      .then(async () => {
        await queryClient.invalidateQueries()
        invalidateNavBadges()
        notify('success', {
          title: status === 'approved' ? 'Payment approved' : 'Payment voided',
          description: `${formatCurrencyAmount(waitingAmount)} · ${payment.studentName}`,
        })
      })
      .catch((error) => {
        notify('error', {
          title: 'Unable to update the payment',
          description: getApiErrorMessage(error),
        })
      })
      .finally(() => setDeciding(false))
  }

  return (
    <div className="flex items-center justify-center gap-2">
      {waiting.length > 0 ? (
        <Can module="studentPayments" action="change">
          <button
            type="button"
            disabled={deciding}
            onClick={() => decide('approved')}
            aria-label={`Approve ${formatCurrencyAmount(waitingAmount)} for ${payment.studentName}`}
            className="inline-flex h-9 items-center justify-center rounded-full bg-emerald-600 px-3.5 text-sm font-semibold whitespace-nowrap text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            Approve {formatCurrencyAmount(waitingAmount)}
          </button>
          <button
            type="button"
            disabled={deciding}
            onClick={() => decide('void')}
            aria-label={`Void ${formatCurrencyAmount(waitingAmount)} for ${payment.studentName}`}
            className="inline-flex h-9 items-center justify-center rounded-full bg-canvas px-3 text-sm font-semibold whitespace-nowrap text-rose-600 transition hover:bg-rose-50 disabled:opacity-50"
          >
            Void
          </button>
        </Can>
      ) : null}
      <Can module="studentPayments" action="change">
        <button
          type="button"
          aria-label={`Edit payment plan for ${payment.studentName}`}
          onClick={() =>
            void navigate({
              to: '/student-payments/$paymentId/edit',
              params: { paymentId: payment.id },
            })
          }
          className="inline-flex h-9 items-center justify-center gap-1.5 rounded-full bg-canvas px-3.5 text-sm font-semibold whitespace-nowrap text-ink transition hover:bg-ink hover:text-white"
        >
          Open
          <ArrowRight className="size-3.5" aria-hidden />
        </button>
      </Can>
      <InvoiceButton paymentId={payment.id} personName={payment.studentName} />
      {deleteLocked ? (
        <Can module="studentPayments" action="delete">
        <span
          className="inline-flex size-9 cursor-not-allowed items-center justify-center rounded-full bg-canvas text-slate-300"
          title="An installment on this plan is approved, so it can't be deleted. Contact Finance if something needs fixing."
          aria-label="Delete locked: an installment on this plan is approved"
        >
          <Lock className="size-3.5" />
        </span>
        </Can>
      ) : (
      <Can module="studentPayments" action="delete">
        <button
        type="button"
        aria-label={`Delete payment plan for ${payment.studentName}`}
        title="Delete payment plan"
        onClick={() =>
          requestDeleteConfirm({
            title: 'Delete payment plan?',
            description: `This will permanently remove "${payment.title}" for ${payment.studentName}, with all of its installments and proofs. This cannot be undone.`,
            onConfirm: () => {
              void (async () => {
                try {
                  await deleteStudentPayment(payment.id)
                  await queryClient.invalidateQueries({
                    queryKey: studentPaymentQueryKeys.all,
                  })
                  notify('success', {
                    title: 'Payment deleted',
                    description: `${payment.title} has been removed.`,
                  })
                } catch (error) {
                  notify('error', {
                    title: 'Unable to delete payment',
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
      )}
    </div>
  )
}
