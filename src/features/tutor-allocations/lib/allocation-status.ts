import type { TutorAllocationListItem } from '../types/tutor-allocation'

/** Where a class is in the hand-off: approve → tutors → program assigned. */
export type AllocationStage = 'awaiting' | 'approved' | 'tutors' | 'assigned'

/** A student's latest class, as lead and student pages show it. */
export type ClassPlacement = {
  id: string
  program: string
  stage: AllocationStage
}

export function allocationStage(
  allocation: Pick<
    TutorAllocationListItem,
    'approved' | 'tutorsAllocated' | 'programsAssigned'
  >,
): AllocationStage {
  if (allocation.programsAssigned) return 'assigned'
  if (allocation.tutorsAllocated) return 'tutors'
  if (allocation.approved) return 'approved'
  return 'awaiting'
}

/** Short status label shown in lists and headers. */
export const ALLOCATION_STAGE_LABEL: Record<AllocationStage, string> = {
  awaiting: 'Needs approval',
  approved: 'Needs tutors',
  tutors: 'Ready to hand over',
  assigned: 'Running',
}

export const ALLOCATION_STAGE_TONE: Record<
  AllocationStage,
  { pill: string; dot: string }
> = {
  awaiting: { pill: 'bg-amber-50 text-amber-700', dot: 'bg-amber-500' },
  approved: { pill: 'bg-brand-50 text-brand-700', dot: 'bg-brand-500' },
  tutors: { pill: 'bg-sky-50 text-sky-700', dot: 'bg-sky-500' },
  assigned: { pill: 'bg-emerald-50 text-emerald-700', dot: 'bg-emerald-500' },
}

/** Who acts at each stage, in plain words. */
export const ALLOCATION_STAGE_OWNER: Record<AllocationStage, string> = {
  awaiting: 'Branch manager approves',
  approved: 'Academic leader picks tutors',
  tutors: 'Counsellor hands over to students',
  assigned: 'Classes are running',
}

/** What the person looking at the list is allowed to do in the hand-off. */
export type AllocationViewer = {
  canApprove: boolean
  canPickTutors: boolean
  canHandOver: boolean
}

/** True when the next step on this class is one the viewer does. */
export function isViewersTurn(stage: AllocationStage, viewer: AllocationViewer) {
  return (
    (stage === 'awaiting' && viewer.canApprove) ||
    (stage === 'approved' && viewer.canPickTutors) ||
    (stage === 'tutors' && viewer.canHandOver)
  )
}
