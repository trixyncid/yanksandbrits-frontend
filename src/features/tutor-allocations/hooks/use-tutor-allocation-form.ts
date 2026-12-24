import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { notify } from '../../../shared/lib/notify'
import { useInvalidateNavBadges } from '../../admin/hooks/use-nav-badges-query'
import {
  type AllocationSourcePayment,
  createTutorAllocation,
  emptyTutorAllocationFormValues,
  updateTutorAllocation,
} from '../api/tutor-allocations-api'
import { tutorAllocationQueryKeys } from '../api/tutor-allocation-query-keys'
import { tutorAllocationFormSchema } from '../schema/tutor-allocation-form-schema'
import type {
  TutorAllocationFormErrors,
  TutorAllocationFormValues,
  TutorAllocationListItem,
} from '../types/tutor-allocation'

type UseTutorAllocationFormOptions = {
  mode: 'create' | 'edit'
  allocationId?: string
  initialValues?: TutorAllocationFormValues
  /** Opened from a student's page: go back there after saving or cancelling. */
  returnToStudentId?: string
  /** Opened from a payment plan: the student is seated on that plan. */
  fromPayment?: AllocationSourcePayment
  /**
   * After an edit saves. `stay` keeps the page open instead of going back to
   * the list; `notified` means the caller already showed a success message.
   */
  onUpdated?: (
    updated: TutorAllocationListItem,
  ) => { stay?: boolean; notified?: boolean } | void
}

export function useTutorAllocationForm({
  mode,
  allocationId,
  initialValues = emptyTutorAllocationFormValues,
  returnToStudentId,
  fromPayment,
  onUpdated,
}: UseTutorAllocationFormOptions) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const invalidateNavBadges = useInvalidateNavBadges()
  const [values, setValues] = useState<TutorAllocationFormValues>(initialValues)
  const [errors, setErrors] = useState<TutorAllocationFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField<K extends keyof TutorAllocationFormValues>(
    field: K,
    value: TutorAllocationFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function validateForm(nextValues: TutorAllocationFormValues) {
    const result = tutorAllocationFormSchema.safeParse(nextValues)
    if (result.success) {
      setErrors({})
      return true
    }
    const nextErrors: TutorAllocationFormErrors = {}
    for (const issue of result.error.issues) {
      const field = issue.path[0]
      if (typeof field === 'string' && !(field in nextErrors)) {
        nextErrors[field as keyof TutorAllocationFormValues] = issue.message
      }
    }
    setErrors(nextErrors)
    return false
  }

  async function submit() {
    if (!validateForm(values)) {
      notify('error', {
        title:
          mode === 'create' ? 'Unable to add class' : 'Unable to save class',
        description: 'Please check the highlighted fields and try again.',
      })
      // The form is long: bring the first problem into view.
      requestAnimationFrame(() =>
        document
          .querySelector('[data-field-error]')
          ?.scrollIntoView({ block: 'center', behavior: 'smooth' }),
      )
      return
    }

    setIsSubmitting(true)
    try {
      let outcome: { stay?: boolean; notified?: boolean } | void = undefined
      let createdId = ''
      if (mode === 'create') {
        createdId = (await createTutorAllocation(values, fromPayment)).id
      } else {
        const updated = await updateTutorAllocation(allocationId ?? '', values)
        outcome = onUpdated?.(updated)
      }
      await queryClient.invalidateQueries({
        queryKey: tutorAllocationQueryKeys.all,
      })
      invalidateNavBadges()
      if (!outcome?.notified) {
        notify('success', {
          title: mode === 'create' ? 'Class added' : 'Class saved',
          description:
            mode === 'create'
              ? 'A branch manager approves it next, then tutors are chosen.'
              : 'Your changes have been saved.',
        })
      }
      if (outcome?.stay) return
      // A new class opens on its own page, so its three steps are in view.
      if (createdId && !returnToStudentId) {
        void navigate({
          to: '/tutor-allocations/$allocationId/edit',
          params: { allocationId: createdId },
        })
        return
      }
      goBack()
    } catch (error) {
      notify('error', {
        title:
          mode === 'create' ? 'Unable to add class' : 'Unable to save class',
        description: getApiErrorMessage(error),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  function goBack() {
    if (returnToStudentId) {
      void navigate({
        to: '/students/$studentId',
        params: { studentId: returnToStudentId },
      })
      return
    }
    void navigate({ to: '/tutor-allocations' })
  }

  function cancel() {
    goBack()
  }

  return {
    values,
    errors,
    isSubmitting,
    updateField,
    submit,
    cancel,
  }
}
