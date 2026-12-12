import type { ProspectiveStudentListItem } from '../types/prospective-student'

export type LeadNextStep = {
  /** Which action button fits, if the viewer is allowed to do it. */
  action: 'enroll' | 'payment' | null
  /** One plain sentence: what has to happen next with this person. */
  text: string
}

type LeadFlags = Pick<ProspectiveStudentListItem, 'status' | 'canEnroll' | 'isStudent'>

/** The path is Consult → Prediction Test → course payment → enroll (education-academic-flow.md). */
export function leadNextStep(lead: LeadFlags): LeadNextStep {
  if (lead.isStudent || lead.status === 'enrolled') {
    return { action: null, text: 'Already a student' }
  }
  if (lead.status === 'cancelled') {
    return { action: null, text: 'Closed, nothing to do' }
  }
  if (lead.canEnroll) {
    return { action: 'enroll', text: 'Payment plan is in: ready to enroll' }
  }
  if (lead.status === 'prediction_test') {
    return { action: 'payment', text: 'Add the course payment to enroll' }
  }
  return { action: 'payment', text: 'Add a course payment, or move to Prediction Test' }
}
