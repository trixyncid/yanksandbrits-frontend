import { isNoneCourse } from '../../../shared/api/choices'
import type { ProspectiveStudentListItem } from '../types/prospective-student'
import { isEnrolledLead } from './lead-journey'

export type LeadNextStep = {
  /** Which action button fits, if the viewer is allowed to do it. */
  action: 'test' | 'payment' | 'enroll' | 'place' | 'open-class' | null
  /** One plain sentence: what has to happen next with this person. */
  text: string
}

type LeadFlags = Pick<ProspectiveStudentListItem, 'status' | 'canEnroll' | 'isStudent'> & {
  journey?: ProspectiveStudentListItem['journey']
  /** Test type; "None" (NON) has no prediction test, so payment comes first. */
  course?: ProspectiveStudentListItem['course']
}

const CLASS_STAGE_TEXT = {
  awaiting: 'Class added: waiting for the branch manager to approve it',
  approved: 'Class approved: waiting for the academic leader to pick tutors',
  tutors: 'Tutors picked: hand the program over to start the course',
  assigned: 'Course started: classes are running',
} as const

/**
 * The path is Consult → Prediction Test → course payment → enroll → class
 * (education-academic-flow.md). Each stage names the one thing to do next.
 */
export function leadNextStep(lead: LeadFlags): LeadNextStep {
  if (isEnrolledLead(lead)) {
    const placement = lead.journey?.classPlacement ?? null
    if (!placement) {
      return { action: 'place', text: 'Enrolled: place them in a class with tutors' }
    }
    return {
      action: placement.stage === 'assigned' ? null : 'open-class',
      text: CLASS_STAGE_TEXT[placement.stage],
    }
  }
  if (lead.status === 'cancelled') {
    return { action: null, text: 'Closed, nothing to do' }
  }
  if (lead.canEnroll) {
    return { action: 'enroll', text: 'Payment plan is in: ready to enroll' }
  }
  const test = lead.journey?.predictionTest ?? null
  if (test && !test.scored) {
    return { action: 'payment', text: 'Test booked: add the course payment once the scores are in' }
  }
  if (test || lead.status === 'prediction_test') {
    return { action: 'payment', text: 'Test done: add the course payment' }
  }
  if (isNoneCourse(lead.course)) {
    return { action: 'payment', text: 'No test for this course: add the course payment' }
  }
  return { action: 'test', text: 'Book the prediction test, or go straight to the course payment' }
}
