import type { PortalPayment } from '../api/student-portal-api'

const APPROVED = '2_AP'
const PENDING = '1_PD'

/** Paid = approved instalments; waiting = sent but not yet checked by Finance. */
export function paymentSummary(payment: PortalPayment) {
  const sum = (status: string) =>
    payment.terms.filter((term) => term.status === status).reduce((total, term) => total + Number(term.amount || 0), 0)
  const paid = sum(APPROVED)
  const waiting = sum(PENDING)
  const total = Number(payment.full_amount || 0)
  return { total, paid, waiting, due: Math.max(0, total - paid - waiting) }
}
