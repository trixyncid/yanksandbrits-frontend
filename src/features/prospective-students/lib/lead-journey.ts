import type { ProspectiveStudentListItem } from '../types/prospective-student'

export const JOURNEY_STEPS = ['Consult', 'Prediction Test', 'Payment', 'Enrolled', 'Class'] as const

export type JourneyStepState = 'done' | 'current' | 'skipped' | 'todo'

type JourneyLead = Pick<ProspectiveStudentListItem, 'status' | 'canEnroll' | 'isStudent'> & {
  journey?: ProspectiveStudentListItem['journey']
}

export function isEnrolledLead(lead: JourneyLead) {
  return lead.isStudent || lead.status === 'enrolled' || Boolean(lead.journey?.studentId)
}

/**
 * Where a lead is on Consult → Prediction Test → Payment → Enrolled → Class.
 * ``current`` is the step that needs doing: the furthest reached before
 * enrolment, then the Class step until the course is running (all done).
 * Earlier steps never reached were skipped, e.g. Computer Science goes
 * straight to payment. Null for a cancelled lead.
 */
export function journeySteps(lead: JourneyLead): JourneyStepState[] | null {
  if (lead.status === 'cancelled' && !lead.isStudent) return null
  const enrolled = isEnrolledLead(lead)
  const placement = lead.journey?.classPlacement ?? null
  if (enrolled) {
    const before = [
      'done' as const,
      lead.status === 'prediction_test' || lead.journey?.predictionTest ? ('done' as const) : ('skipped' as const),
      'done' as const,
      'done' as const,
    ]
    return [...before, placement?.stage === 'assigned' ? 'done' : 'current']
  }
  const reached = [
    true,
    lead.status === 'prediction_test' || Boolean(lead.journey?.predictionTest),
    lead.canEnroll || Boolean(lead.journey?.payment),
  ]
  const last = reached.lastIndexOf(true)
  return [
    ...reached.map((isReached, index): JourneyStepState => {
      if (index === last) return 'current'
      return isReached ? 'done' : index > last ? 'todo' : 'skipped'
    }),
    'todo',
    'todo',
  ]
}
