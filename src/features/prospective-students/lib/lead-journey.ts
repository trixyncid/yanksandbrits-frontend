import type { ProspectiveStudentListItem } from '../types/prospective-student'

export const JOURNEY_STEPS = ['Consult', 'Prediction Test', 'Payment', 'Enrolled'] as const

export type JourneyStepState = 'done' | 'current' | 'skipped' | 'todo'

type JourneyLead = Pick<ProspectiveStudentListItem, 'status' | 'canEnroll' | 'isStudent'> & {
  journey?: ProspectiveStudentListItem['journey']
}

/**
 * Where a lead is on Consult → Prediction Test → Payment → Enrolled.
 * The furthest step reached is current (done once enrolled); earlier steps
 * never reached were skipped, e.g. Computer Science goes straight to payment.
 * Null for a cancelled lead.
 */
export function journeySteps(lead: JourneyLead): JourneyStepState[] | null {
  if (lead.status === 'cancelled' && !lead.isStudent) return null
  const enrolled = lead.isStudent || lead.status === 'enrolled' || Boolean(lead.journey?.studentId)
  const reached = [
    true,
    lead.status === 'prediction_test' || Boolean(lead.journey?.predictionTest),
    lead.canEnroll || Boolean(lead.journey?.payment) || enrolled,
    enrolled,
  ]
  const last = reached.lastIndexOf(true)
  return reached.map((isReached, index) => {
    if (index > last) return 'todo'
    if (index === last) return enrolled ? 'done' : 'current'
    return isReached ? 'done' : 'skipped'
  })
}
