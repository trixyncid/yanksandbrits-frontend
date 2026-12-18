import { useNavigate, useParams } from '@tanstack/react-router'
import { useQueryClient } from '@tanstack/react-query'
import { ArrowLeft, Inbox } from 'lucide-react'
import { useState, type ReactNode } from 'react'

import { courseLabel } from '../../../shared/api/choices'
import { getApiErrorMessage } from '../../../shared/api/errors'
import {
  EmptyState,
  ListLoadingState,
  PageHeader,
} from '../../../shared/components/page'
import { Button } from '../../../shared/components/ui/button'
import { requestDeleteConfirm } from '../../../shared/lib/delete-confirm-store'
import { notify } from '../../../shared/lib/notify'
import { AdminShell } from '../../admin/components/admin-shell'
import { useModulePermissions } from '../../auth/hooks/use-permissions'
import {
  deleteProspectiveStudent,
  prospectiveStudentToFormValues,
  setProspectiveStudentStatus,
} from '../api/prospective-students-api'
import { prospectiveStudentQueryKeys } from '../api/prospective-student-query-keys'
import { ResponseStudentsPanel } from '../components/extra-students'
import { LeadDetailsCard } from '../components/lead-details-card'
import { LeadJourneyPanel } from '../components/lead-journey-panel'
import { LeadStatusPill } from '../components/lead-status-pill'
import { ProspectiveStudentForm } from '../components/prospective-student-form'
import { useProspectiveStudentForm } from '../hooks/use-prospective-student-form'
import { useProspectiveStudentQuery } from '../hooks/use-prospective-student-query'
import type {
  ProspectiveStudentListItem,
  ProspectiveStudentFormValues,
  ProspectiveStudentStatus,
} from '../types/prospective-student'

export default function ProspectiveStudentEditPage() {
  const navigate = useNavigate()
  const { prospectiveStudentId } = useParams({ strict: false }) as {
    prospectiveStudentId: string
  }
  const studentQuery = useProspectiveStudentQuery(prospectiveStudentId)

  if (studentQuery.isLoading) {
    return (
      <AdminShell mainClassName="px-3 py-4 sm:px-5 sm:py-5">
        <div className="mx-auto max-w-6xl">
          <ListLoadingState rows={6} />
        </div>
      </AdminShell>
    )
  }

  if (studentQuery.isError || !studentQuery.data) {
    return (
      <AdminShell mainClassName="px-3 py-4 sm:px-5 sm:py-5">
        <div className="mx-auto max-w-2xl">
          <EmptyState
            icon={Inbox}
            title="Lead not found"
            description="This student response may have been removed or the link is out of date."
            action={
              <div className="flex flex-wrap justify-center gap-2">
                <Button
                  variant="ink"
                  onClick={() => void navigate({ to: '/prospective-students' })}
                >
                  <ArrowLeft className="size-4" />
                  Back to student responses
                </Button>
                {studentQuery.isError ? (
                  <Button
                    variant="soft"
                    onClick={() => void studentQuery.refetch()}
                  >
                    Try again
                  </Button>
                ) : null}
              </div>
            }
          />
        </div>
      </AdminShell>
    )
  }

  const student = studentQuery.data

  return (
    <ProspectiveStudentEditForm
      lead={student}
      prospectiveStudentId={student.id}
      fullName={student.fullName}
      status={student.status}
      initialValues={prospectiveStudentToFormValues(student)}
      responseId={student.responseId}
      responseStudents={student.responseStudents}
      meta={{
        createdAt: student.createdAt,
        updatedAt: student.updatedAt,
        branch: student.branch,
        referralStudentName: student.referralStudentName,
      }}
    />
  )
}

function ProspectiveStudentEditForm({
  lead,
  prospectiveStudentId,
  fullName,
  status,
  initialValues,
  responseId,
  responseStudents,
  meta,
}: {
  lead: ProspectiveStudentListItem
  prospectiveStudentId: string
  fullName: string
  status: ProspectiveStudentStatus
  initialValues: ProspectiveStudentFormValues
  responseId: string | null
  responseStudents: { id: string; fullName: string; status: ProspectiveStudentStatus }[]
  meta: {
    createdAt: string
    updatedAt: string
    branch: string
    referralStudentName: string
  }
}) {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  // View first; the full form only opens when someone edits.
  const [editing, setEditing] = useState(false)
  // Counsellors can't delete leads, so they don't get the button.
  const { canDelete } = useModulePermissions('prospectiveStudents')

  function handleDelete() {
    requestDeleteConfirm({
      title: `Delete ${fullName}?`,
      description: `This permanently removes the student response for ${fullName}, including their contact and consult details. This cannot be undone.`,
      confirmLabel: 'Delete student response',
      onConfirm: () => {
        void deleteProspectiveStudent(prospectiveStudentId)
          .then(async () => {
            await queryClient.invalidateQueries({
              queryKey: prospectiveStudentQueryKeys.all,
            })
            notify('success', {
              title: 'Student response deleted',
              description: `${fullName} has been removed.`,
            })
            void navigate({ to: '/prospective-students' })
          })
          .catch((error) => {
            notify('error', {
              title: 'Unable to delete student response',
              description: getApiErrorMessage(error),
            })
          })
      },
    })
  }

  function setStatus(next: 'consult' | 'prediction_test' | 'cancelled', done: string) {
    void setProspectiveStudentStatus(prospectiveStudentId, next)
      .then(async () => {
        await queryClient.invalidateQueries({ queryKey: prospectiveStudentQueryKeys.all })
        notify('success', { title: done, description: fullName })
      })
      .catch((error) => {
        notify('error', { title: 'Unable to update student response', description: getApiErrorMessage(error) })
      })
  }

  const isOpen = status === 'consult' || status === 'prediction_test'
  // No confirm step: nothing is deleted and Reopen undoes it.
  const handleCancelLead = () => setStatus('cancelled', 'Marked as cancelled. You can reopen it any time.')
  // Back to where they were: Prediction Test if a test exists, else Consult.
  const handleReopen = () =>
    setStatus(lead.journey?.predictionTest ? 'prediction_test' : 'consult', 'Student response reopened')

  const responsePanel = (
    <ResponseStudentsPanel
      currentId={prospectiveStudentId}
      responseId={responseId}
      students={responseStudents}
      defaults={{ phone: initialValues.phone, address: initialValues.address }}
    />
  )

  return (
    <AdminShell mainClassName="px-3 py-4 sm:px-5 sm:py-5">
      <div className="mx-auto max-w-6xl space-y-3">
        <PageHeader
          backTo="/prospective-students"
          backLabel="Student Responses"
          title={fullName}
          description={[
            editing ? 'Editing details' : null,
            lead.phone || null,
            lead.course ? courseLabel(lead.course) : null,
            meta.branch && meta.branch !== '—' ? meta.branch : null,
          ]
            .filter(Boolean)
            .join(' · ')}
          icon={Inbox}
          theme="sky"
          pattern="ribbons"
          badge={<LeadStatusPill status={status} className="bg-white" />}
        />

        {editing ? (
          <LeadEditSection
            prospectiveStudentId={prospectiveStudentId}
            initialValues={initialValues}
            meta={meta}
            onDone={() => setEditing(false)}
            onDelete={canDelete ? handleDelete : undefined}
            afterStudentSection={responsePanel}
          />
        ) : (
          <>
            <LeadJourneyPanel
              lead={lead}
              onReopen={status === 'cancelled' && !lead.isStudent ? handleReopen : undefined}
            />
            <LeadDetailsCard
              lead={lead}
              onEdit={() => setEditing(true)}
              onCancelLead={isOpen && !lead.isStudent ? handleCancelLead : undefined}
            />
            {responsePanel}
          </>
        )}
      </div>
    </AdminShell>
  )
}

/** Mounted only while editing, so a cancelled edit starts fresh next time. */
function LeadEditSection({
  prospectiveStudentId,
  initialValues,
  meta,
  onDone,
  onDelete,
  afterStudentSection,
}: {
  prospectiveStudentId: string
  initialValues: ProspectiveStudentFormValues
  meta: {
    createdAt: string
    updatedAt: string
    branch: string
    referralStudentName: string
  }
  onDone: () => void
  onDelete?: () => void
  afterStudentSection: ReactNode
}) {
  const form = useProspectiveStudentForm({
    mode: 'edit',
    prospectiveStudentId,
    initialValues,
    onSaved: onDone,
  })

  return (
    <ProspectiveStudentForm
      mode="edit"
      values={form.values}
      errors={form.errors}
      isSubmitting={form.isSubmitting}
      meta={meta}
      onChange={form.updateField}
      onSubmit={form.submit}
      onCancel={onDone}
      onDelete={onDelete}
      afterStudentSection={afterStudentSection}
    />
  )
}
