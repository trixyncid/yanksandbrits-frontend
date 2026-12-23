export type StudentPaymentTermStatus = 'pending' | 'approved' | 'void'
export type StudentPaymentPlanStatus = 'incomplete' | 'complete'

export type StudentPaymentTermAttachment = {
  id: string
  fileKey: string
  fileUrl: string
}

export type StudentPaymentTerm = {
  id: string
  amount: number
  status: StudentPaymentTermStatus
  description: string
  paymentDate: string
  /** Set while the student has not paid this yet; '' once the money is in. */
  dueDate: string
  createdAt: string
  createdBy: string
  branchId: string | null
  branch: string
  attachments: StudentPaymentTermAttachment[]
}

export type StudentPaymentListItem = {
  id: string
  studentId: string | null
  prospectiveStudentId: string | null
  studentPin: string
  studentName: string
  title: string
  /** Course code this plan pays for; '' on plans made before the field existed. */
  program: string
  fullAmount: number
  discountAmount: number
  paidAmount: number
  status: StudentPaymentPlanStatus
  terms: StudentPaymentTerm[]
  createdAt: string
  createdBy: string
  /** Derived from installment branches for list/detail display. */
  branchId: string | null
  branch: string
  /** Approved pretest amount claimed by this plan for commission (once per person). */
  linkedPredictionTestAmount: number
  linkedPredictionTests: CreditTestOption[]
  /** The prediction test whose fee this plan credits, if any. */
  creditTestId: string | null
  /** Tests this plan could credit (the person's own, not used by another plan). */
  creditOptions: CreditTestOption[]
  /** Planned amount + foldable pretest for this plan only. */
  commissionBaseAmount: number
  /** True when this completed plan folds pretest into commission payout. */
  predictionFoldedIntoCommission: boolean
  /** True when matched pretest exists but another plan owns the claim. */
  predictionClaimedElsewhere: boolean
  /** Pay in full, or 2 payments (amounts can differ). */
  installmentPlan: 'full' | 'two'
  /** Education counsellor or branch manager who brought in this payment. */
  recordedById: string | null
  recordedByName: string
  /** What is still owed after discount, pretest credit and approved payments. */
  amountDue: number
  /** The class opened on this plan, once there is one. */
  allocationId: string | null
}

export type StudentPaymentTermFormValues = {
  key: string
  id?: string
  amount: string
  status: StudentPaymentTermStatus
  description: string
  paymentDate: string
  /** Set while the student has not paid this yet; '' once the money is in. */
  dueDate: string
  branchId: string
  /** Client-only staged proofs; uploaded on Apply (saved terms) or after plan save. */
  proofFiles?: File[]
}

/** A prediction test fee that can come off a plan once Finance approves it. */
export type CreditTestOption = {
  id: string
  amount: number
  status: string
  createdAt: string
  /** e.g. "IELTS Prediction Test - Academic" or "Pre Test · IELTS A". */
  label: string
}

export type StudentPaymentFormValues = {
  studentId: string
  prospectiveStudentId: string
  title: string
  program: string
  fullAmount: string
  discountAmount: string
  installmentPlan: 'full' | 'two' | ''
  /** Empty lets the server decide (the recorder themselves, or the student's counsellor). */
  recordedById: string
  /**
   * Test fee to credit: an id, '' for none, or undefined to leave it to the
   * server (a new plan pre-selects one; a saved plan keeps its own).
   */
  creditTestId?: string
  terms: StudentPaymentTermFormValues[]
}

export type StudentPaymentTermFieldErrors = Partial<
  Record<'amount' | 'status' | 'description' | 'paymentDate' | 'branchId', string>
>

export type StudentPaymentFormErrors = {
  studentId?: string
  prospectiveStudentId?: string
  title?: string
  program?: string
  fullAmount?: string
  discountAmount?: string
  recordedById?: string
  terms?: string
  termErrors?: Record<string, StudentPaymentTermFieldErrors>
}
