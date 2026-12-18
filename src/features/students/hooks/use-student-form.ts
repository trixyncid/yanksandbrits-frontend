import { useNavigate } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { notify } from '../../../shared/lib/notify'
import { useIsRestrictedMarketing } from '../../auth/hooks/use-permissions'
import { prospectiveStudentQueryKeys } from '../../prospective-students/api/prospective-student-query-keys'
import {
  createStudent,
  emptyStudentFormValues,
  updateStudent,
} from '../api/students-api'
import { studentQueryKeys } from '../api/student-query-keys'
import { studentFormSchema } from '../schema/student-form-schema'
import type { StudentFormErrors, StudentFormValues } from '../types/student'

type UseStudentFormOptions = {
  mode: 'create' | 'edit'
  studentId?: string
  prospectiveStudentId?: string
  initialValues?: StudentFormValues
}

export function useStudentForm({
  mode,
  studentId,
  prospectiveStudentId: initialProspectiveStudentId,
  initialValues = emptyStudentFormValues,
}: UseStudentFormOptions) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const isRestrictedMarketing = useIsRestrictedMarketing()
  const lockIdentityFields = mode === 'edit' && isRestrictedMarketing
  const [values, setValues] = useState<StudentFormValues>(initialValues)
  const [prospectiveStudentId, setProspectiveStudentId] = useState(
    initialProspectiveStudentId ?? '',
  )
  const [errors, setErrors] = useState<StudentFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  function updateField<K extends keyof StudentFormValues>(
    field: K,
    value: StudentFormValues[K],
  ) {
    setValues((current) => ({ ...current, [field]: value }))
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  /** Replace the form with details taken from the chosen prospective student. */
  function selectProspect(id: string, nextValues: StudentFormValues) {
    setProspectiveStudentId(id)
    setValues(nextValues)
    setErrors({})
  }

  function validateForm(nextValues: StudentFormValues) {
    // New students always come from a prospective student who has paid.
    if (mode === 'create' && !prospectiveStudentId) {
      setErrors({
        fullName: 'Choose a prospective student who has made a payment.',
      })
      return false
    }

    const result = studentFormSchema.safeParse(nextValues)

    if (result.success) {
      setErrors({})
      return true
    }

    const nextErrors: StudentFormErrors = {}

    for (const issue of result.error.issues) {
      const field = issue.path[0]

      if (typeof field === 'string' && !(field in nextErrors)) {
        nextErrors[field as keyof StudentFormValues] = issue.message
      }
    }

    setErrors(nextErrors)
    return false
  }

  async function submit() {
    const isValid = validateForm(values)

    if (!isValid) {
      notify('error', {
        title: mode === 'create' ? 'Unable to add student' : 'Unable to update',
        description: 'Please check the highlighted fields and try again.',
      })
      return
    }

    setIsSubmitting(true)

    try {
      if (mode === 'create') {
        const created = await createStudent(values, { prospectiveStudentId })
        await queryClient.invalidateQueries({ queryKey: studentQueryKeys.all })
        await queryClient.invalidateQueries({
          queryKey: prospectiveStudentQueryKeys.all,
        })
        notify('success', {
          title: 'Student enrolled',
          description: `${created.pin} | ${created.fullName} has been enrolled.`,
        })
        void navigate({
          to: '/students/$studentId',
          params: { studentId: created.id },
        })
        return
      }

      if (!studentId) {
        return
      }

      const updated = await updateStudent(studentId, values, {
        omitIdentityFields: lockIdentityFields,
      })
      await queryClient.invalidateQueries({ queryKey: studentQueryKeys.all })
      notify('success', {
        title: 'Student updated',
        description: `${updated.pin} | ${updated.fullName} has been saved.`,
      })
      void navigate({
        to: '/students/$studentId',
        params: { studentId: updated.id },
      })
    } catch (error) {
      notify('error', {
        title: mode === 'create' ? 'Unable to add student' : 'Unable to update',
        description: getApiErrorMessage(error),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  function cancel() {
    if (mode === 'edit' && studentId) {
      void navigate({
        to: '/students/$studentId',
        params: { studentId },
      })
      return
    }

    if (initialProspectiveStudentId) {
      void navigate({
        to: '/prospective-students/$prospectiveStudentId/edit',
        params: { prospectiveStudentId: initialProspectiveStudentId },
      })
      return
    }

    void navigate({ to: '/students' })
  }

  return {
    values,
    errors,
    isSubmitting,
    prospectiveStudentId,
    selectProspect,
    updateField,
    submit,
    cancel,
  }
}
