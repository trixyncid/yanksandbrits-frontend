import { useQueryClient } from '@tanstack/react-query'
import { useState } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { requestDeleteConfirm } from '../../../shared/lib/delete-confirm-store'
import { notify } from '../../../shared/lib/notify'
import { studentQueryKeys } from '../../students/api/student-query-keys'
import {
  createClassSchedule,
  deleteClassSchedule,
  emptyScheduleFormValues,
  updateClassSchedule,
} from '../api/schedules-api'
import { scheduleQueryKeys } from '../api/schedule-query-keys'
import { scheduleFormSchema } from '../schema/schedule-form-schema'
import type {
  ScheduleFormErrors,
  ScheduleFormValues,
} from '../types/schedule'

type UseScheduleFormOptions = {
  mode: 'create' | 'edit'
  scheduleId?: string
  initialValues?: ScheduleFormValues
  onSuccess?: () => void
  onCancel?: () => void
  /** Names the session in the delete confirmation, e.g. "IELTS · Budi". */
  recordLabel?: string
}

export function useScheduleForm({
  mode,
  scheduleId,
  initialValues = emptyScheduleFormValues(),
  onSuccess,
  onCancel,
  recordLabel,
}: UseScheduleFormOptions) {
  const queryClient = useQueryClient()
  const [values, setValues] = useState<ScheduleFormValues>(initialValues)
  const [errors, setErrors] = useState<ScheduleFormErrors>({})
  const [isSubmitting, setIsSubmitting] = useState(false)

  // Staff day board, tutor portal day/month views and student timetables all read sessions.
  function invalidateScheduleViews() {
    return Promise.all([
      queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.days() }),
      queryClient.invalidateQueries({ queryKey: scheduleQueryKeys.overdue() }),
      queryClient.invalidateQueries({ queryKey: ['tutor-portal', 'schedules'] }),
      queryClient.invalidateQueries({ queryKey: ['student-schedule'] }),
    ])
  }

  function updateField<K extends keyof ScheduleFormValues>(
    field: K,
    value: ScheduleFormValues[K],
  ) {
    setValues((current) => {
      const next = { ...current, [field]: value }

      if (field === 'participantType') {
        if (value === 'student') {
          next.studentGroupId = ''
        } else {
          next.studentId = ''
        }
        next.programId = ''
      }

      if (field === 'studentId' || field === 'studentGroupId') {
        next.programId = ''
      }

      return next
    })
    setErrors((current) => ({
      ...current,
      [field]: undefined,
      ...(field === 'participantType' ||
      field === 'studentId' ||
      field === 'studentGroupId'
        ? { programId: undefined }
        : {}),
    }))
  }

  function validateForm(nextValues: ScheduleFormValues) {
    const result = scheduleFormSchema.safeParse(nextValues)

    if (result.success) {
      setErrors({})
      return true
    }

    const nextErrors: ScheduleFormErrors = {}

    for (const issue of result.error.issues) {
      const field = issue.path[0]

      if (typeof field === 'string' && !(field in nextErrors)) {
        nextErrors[field as keyof ScheduleFormValues] = issue.message
      }
    }

    setErrors(nextErrors)
    return false
  }

  /** ``overrides`` saves with a change on top, e.g. the one-click "Mark as finished". */
  async function submit(overrides: Partial<ScheduleFormValues> = {}) {
    const submitted = { ...values, ...overrides }
    setValues(submitted)
    const isValid = validateForm(submitted)
    if (!isValid) {
      notify('error', {
        title:
          mode === 'create'
            ? 'Unable to book class'
            : 'Unable to save class',
        description: 'Please check the highlighted fields and try again.',
      })
      return
    }

    setIsSubmitting(true)

    try {
      if (mode === 'create') {
        await createClassSchedule(submitted)
        await Promise.all([
          invalidateScheduleViews(),
          queryClient.invalidateQueries({ queryKey: studentQueryKeys.all }),
        ])
        notify('success', {
          title: 'Class booked',
          description: 'It is on the schedule. The tutor and students have been told.',
        })
        onSuccess?.()
        return
      }

      if (!scheduleId) {
        return
      }

      await updateClassSchedule(scheduleId, submitted)
      await Promise.all([
        invalidateScheduleViews(),
        queryClient.invalidateQueries({
          queryKey: scheduleQueryKeys.detail(scheduleId),
        }),
        queryClient.invalidateQueries({ queryKey: studentQueryKeys.all }),
      ])
      notify('success', {
        title:
          submitted.status === 'finished' && values.status !== 'finished'
            ? 'Class marked finished'
            : 'Class saved',
        description:
          submitted.status === 'finished' && values.status !== 'finished'
            ? 'It now counts toward the tutor’s pay and the students’ hours.'
            : 'Your changes have been saved.',
      })
      onSuccess?.()
    } catch (error) {
      notify('error', {
        title:
          mode === 'create'
            ? 'Unable to book class'
            : 'Unable to save class',
        description: getApiErrorMessage(error),
      })
    } finally {
      setIsSubmitting(false)
    }
  }

  function remove() {
    if (!scheduleId) {
      return
    }

    requestDeleteConfirm({
      title: recordLabel
        ? `Delete the session "${recordLabel}"?`
        : 'Delete class session?',
      description: `This permanently removes ${recordLabel ? `"${recordLabel}"` : 'this session'} on ${values.date || 'this day'}, ${values.startTime}–${values.endTime}, from the schedule. This can't be undone.`,
      onConfirm: () => {
        void (async () => {
          try {
            await deleteClassSchedule(scheduleId)
            await Promise.all([
              invalidateScheduleViews(),
              queryClient.invalidateQueries({
                queryKey: studentQueryKeys.all,
              }),
            ])
            notify('success', {
              title: 'Session deleted',
              description: recordLabel
                ? `"${recordLabel}" has been removed from the schedule.`
                : 'The class session has been removed.',
            })
            onSuccess?.()
          } catch (error) {
            notify('error', {
              title: 'Unable to delete session',
              description: getApiErrorMessage(error),
            })
          }
        })()
      },
    })
  }

  function cancel() {
    onCancel?.()
  }

  return {
    values,
    errors,
    isSubmitting,
    updateField,
    submit,
    remove,
    cancel,
  }
}
