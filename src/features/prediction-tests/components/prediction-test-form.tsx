import {
  CircleDollarSign,
  ClipboardCheck,
  ImagePlus,
  Info,
  ListChecks,
  Lock,
  PenLine,
  Users,
  UserRound,
  UserRoundSearch,
  X,
} from 'lucide-react'
import { parseISO } from 'date-fns'
import { useMemo, type FormEvent, type ReactNode } from 'react'

import {
  FormSectionCard,
  ScoreTile,
} from '../../../shared/components/feature-page'
import { EmptyState, FormSaveBar } from '../../../shared/components/page'
import { useObjectUrls } from '../../../shared/hooks/use-object-urls'
import { cn } from '../../../shared/lib/cn'
import { formatCurrencyAmount, parseCurrencyValue } from '../../../shared/lib/currency'
import { CurrencyInput } from '../../../shared/components/ui/currency-input'
import { DatePicker } from '../../../shared/components/ui/date-picker'
import { Input } from '../../../shared/components/ui/input'
import { Label } from '../../../shared/components/ui/label'
import { SearchableSelect } from '../../../shared/components/ui/searchable-select'
import { Select } from '../../../shared/components/ui/select'
import { Textarea } from '../../../shared/components/ui/textarea'
import {
  courseLabel,
  isComputerScienceCourse,
  isGeneralEnglishCourse,
  isNoneCourse,
  isSatCourse,
  isToeflCourse,
} from '../../../shared/api/choices'
import { GENERAL_ENGLISH_SPEAKING_LEVELS, GENERAL_ENGLISH_SPEAKING_COMMENT_MAX_LENGTH } from '../lib/general-english-speaking'
import {
  GENERAL_ENGLISH_WRITING_LEVELS,
  GENERAL_ENGLISH_WRITING_COMMENT_MAX_LENGTH,
} from '../lib/general-english-writing'
import {
  useAuthUser,
  useCanAssignGeneralEnglishTutor,
  useIsCroOnly,
  useCanEditApprovedPayment,
  useIsAcademicLeader,
  useIsProgramReviewer,
  useIsRestrictedMarketing,
  useIsTutorReviewer,
  useLocksPaymentStatus,
  useModulePermissions,
} from '../../auth/hooks/use-permissions'
import { hasAuthRole } from '../../auth/types/auth'
import { useBranchesQuery } from '../../branches/hooks/use-branches-query'
import { useTutorOptionsQuery } from '../../users/hooks/use-user-options'
import { useProspectiveStudentOptionsQuery } from '../hooks/use-prospective-student-options-query'
import { SegmentedChoice } from '../../prospective-students/components/prospective-student-form'
import {
  RETEST_KIND_OPTIONS,
  RETEST_PROGRAM_COURSE,
  RETEST_PROGRAM_OPTIONS,
  isFreeRetest,
  retestKindLabel,
  retestProgramLabel,
  type RetestProgram,
} from '../lib/retest'
import { useStudentsQuery } from '../../students/hooks/use-students-query'
import type {
  PredictionTestAttachment,
  PredictionTestFormErrors,
  PredictionTestFormValues,
  PredictionTestListItem,
} from '../types/prediction-test'
import { PredictionTestStatusPill } from './prediction-test-status-pill'

function parseDateValue(value: string) {
  if (!value) return undefined
  try {
    return parseISO(value)
  } catch {
    return undefined
  }
}

function toDateString(date: Date | undefined) {
  if (!date) return ''
  const year = date.getFullYear()
  const month = String(date.getMonth() + 1).padStart(2, '0')
  const day = String(date.getDate()).padStart(2, '0')
  return `${year}-${month}-${day}`
}

function FieldError({ message }: { message?: string }) {
  if (!message) {
    return null
  }

  return <p className="text-xs text-rose-500">{message}</p>
}

function Field({
  label,
  htmlFor,
  error,
  children,
  hint,
  required,
}: {
  label: string
  htmlFor: string
  error?: string
  children: ReactNode
  hint?: string
  required?: boolean
}) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={htmlFor}>
        {label}
        {required ? <span className="text-rose-500"> *</span> : null}
      </Label>
      {children}
      {hint ? <p className="text-xs text-slate-400">{hint}</p> : null}
      <FieldError message={error} />
    </div>
  )
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) {
    return `${bytes} B`
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

const TOEFL_SKILL_FIELDS = [
  {
    key: 'listening' as const,
    label: 'Listening',
    hint: 'Listening Comprehension',
    accent: '#253CA1',
  },
  {
    key: 'writing' as const,
    label: 'Writing',
    hint: 'Structure and Written Expression',
    accent: '#1A2A71',
  },
  {
    key: 'reading' as const,
    label: 'Reading',
    hint: 'Reading Comprehension',
    accent: '#5A6FC6',
  },
]

const IELTS_SKILL_FIELDS = [
  { key: 'listening' as const, label: 'Listening', hint: '', accent: '#253CA1' },
  { key: 'writing' as const, label: 'Writing', hint: '', accent: '#1A2A71' },
  { key: 'reading' as const, label: 'Reading', hint: '', accent: '#5A6FC6' },
  { key: 'speaking' as const, label: 'Speaking', hint: '', accent: '#15225A' },
]

const SAT_SKILL_FIELDS = [
  {
    key: 'reading' as const,
    label: 'Reading and Writing',
    hint: '',
    accent: '#253CA1',
  },
  { key: 'math' as const, label: 'Math', hint: '', accent: '#1A2A71' },
]


function skillFieldsForCourse(course: string | null | undefined) {
  if (
    isGeneralEnglishCourse(course) ||
    isComputerScienceCourse(course) ||
    isNoneCourse(course)
  ) {
    return []
  }
  if (isSatCourse(course)) {
    return SAT_SKILL_FIELDS
  }
  if (isToeflCourse(course)) {
    return TOEFL_SKILL_FIELDS
  }
  return IELTS_SKILL_FIELDS
}


type PredictionTestFormProps = {
  mode: 'create' | 'edit'
  values: PredictionTestFormValues
  errors: PredictionTestFormErrors
  isSubmitting: boolean
  meta?: Pick<
    PredictionTestListItem,
    | 'attachments'
    | 'studentCourse'
    | 'status'
  >
  onChange: <K extends keyof PredictionTestFormValues>(
    field: K,
    value: PredictionTestFormValues[K],
  ) => void
  /** Shown in the summary on the edit page. */
  studentName?: string
  onSubmit: (course: string | null) => void | Promise<void>
  onCancel: () => void
  onDelete?: () => void
}

/** Splits the form into its two jobs: the test fee and the scores. */
function PartHeading({ title, description }: { title: string; description: string }) {
  return (
    <div className="px-1 pt-2">
      <h2 className="text-sm font-bold tracking-wide text-ink uppercase">{title}</h2>
      <p className="text-xs text-slate-500">{description}</p>
    </div>
  )
}

function SummaryRow({ label, children }: { label: string; children: ReactNode }) {
  // min-w-0: a grid row otherwise grows to its longest value and spills out of the card.
  return (
    <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl bg-canvas px-3.5 py-2.5">
      <dt className="shrink-0 text-xs text-slate-500">{label}</dt>
      <dd className="min-w-0 text-right text-sm font-semibold break-words text-ink">
        {children}
      </dd>
    </div>
  )
}

type ChecklistLevel = {
  code: string
  label: string
  criteria: readonly { key: string; label: string }[]
}

type ChecklistValue = {
  notes: string
  criteria: Record<string, { checked: boolean; comment: string }>
}

function GeneralEnglishChecklist({
  idPrefix,
  levels,
  value,
  readOnly,
  commentMaxLength,
  notesHint,
  notesPlaceholder,
  onChange,
}: {
  idPrefix: string
  levels: readonly ChecklistLevel[]
  value: ChecklistValue
  readOnly: boolean
  commentMaxLength: number
  notesHint: string
  notesPlaceholder: string
  onChange: (next: ChecklistValue) => void
}) {
  return (
    <div className="space-y-5">
      {levels.map((level) => (
        <fieldset key={level.code} className="space-y-2">
          <legend className="mb-1 text-sm font-bold text-ink">
            {level.label}
          </legend>
          <div className="space-y-2">
            {level.criteria.map((criterion) => {
              const current = value.criteria[criterion.key]
              const checked = Boolean(current?.checked)
              const comment = current?.comment ?? ''
              return (
                <div
                  key={criterion.key}
                  className={cn(
                    'space-y-2 rounded-2xl px-3.5 py-3 transition',
                    checked
                      ? 'bg-brand-50 ring-1 ring-brand-200'
                      : 'bg-canvas',
                  )}
                >
                  <label
                    htmlFor={`${idPrefix}-${criterion.key}`}
                    className={cn(
                      'flex items-start gap-2.5 text-sm leading-snug',
                      readOnly ? 'cursor-default' : 'cursor-pointer',
                      checked ? 'text-slate-800' : 'text-slate-600',
                    )}
                  >
                    <input
                      id={`${idPrefix}-${criterion.key}`}
                      type="checkbox"
                      className="mt-0.5 size-4 shrink-0 rounded border-slate-300 text-brand-500 focus:ring-brand-500/40 disabled:opacity-70"
                      checked={checked}
                      disabled={readOnly}
                      onChange={(event) =>
                        onChange({
                          ...value,
                          criteria: {
                            ...value.criteria,
                            [criterion.key]: {
                              checked: event.target.checked,
                              comment,
                            },
                          },
                        })
                      }
                    />
                    <span>{criterion.label}</span>
                  </label>
                  {readOnly ? (
                    comment.trim() ? (
                      <p className="pl-6 text-xs leading-relaxed text-slate-600">
                        {comment}
                      </p>
                    ) : null
                  ) : (
                    <Input
                      id={`${idPrefix}-${criterion.key}-comment`}
                      value={comment}
                      maxLength={commentMaxLength}
                      onChange={(event) =>
                        onChange({
                          ...value,
                          criteria: {
                            ...value.criteria,
                            [criterion.key]: {
                              checked,
                              comment: event.target.value,
                            },
                          },
                        })
                      }
                      placeholder="Optional comment"
                      aria-label={`Comment for ${criterion.label}`}
                      className="ml-6 w-[calc(100%-1.5rem)] bg-white"
                    />
                  )}
                </div>
              )
            })}
          </div>
        </fieldset>
      ))}
      <Field
        label="Additional notes"
        htmlFor={`${idPrefix}-notes`}
        hint={readOnly ? undefined : notesHint}
      >
        {readOnly ? (
          <p className="whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
            {value.notes.trim() || '—'}
          </p>
        ) : (
          <Textarea
            id={`${idPrefix}-notes`}
            value={value.notes}
            onChange={(event) =>
              onChange({
                ...value,
                notes: event.target.value,
              })
            }
            placeholder={notesPlaceholder}
          />
        )}
      </Field>
    </div>
  )
}

export function PredictionTestForm({
  mode,
  values,
  errors,
  isSubmitting,
  meta,
  studentName,
  onChange,
  onSubmit,
  onCancel,
  onDelete,
}: PredictionTestFormProps) {
  const studentsQuery = useProspectiveStudentOptionsQuery()
  const isEnrolled = mode === 'create' && values.studentSource === 'enrolled'
  const enrolledStudentsQuery = useStudentsQuery(
    { status: 'active' },
    { enabled: isEnrolled },
  )
  const branchesQuery = useBranchesQuery()
  const canEditApprovedPayment = useCanEditApprovedPayment()
  // Approved fees are view-only outside Finance, branch manager, and system admin.
  const paymentLocked =
    mode === 'edit' && meta?.status === 'approved' && !canEditApprovedPayment
  const lockPaymentStatus = useLocksPaymentStatus() || paymentLocked
  const isAcademicLeader = useIsAcademicLeader()
  const isEducationCounsellor = useIsRestrictedMarketing()
  const isProgramReviewer = useIsProgramReviewer()
  const isTutorReviewer = useIsTutorReviewer()
  const authUser = useAuthUser()
  const isAssignedPredictionTutor =
    isTutorReviewer &&
    authUser != null &&
    values.generalEnglishTutorId !== '' &&
    values.generalEnglishTutorId === String(authUser.id)
  const canAssignGeneralEnglishTutor = useCanAssignGeneralEnglishTutor()
  // A CRO only picks the General English test tutor; the rest is read-only.
  const isCroOnly = useIsCroOnly()
  const hidePayment = isProgramReviewer || isCroOnly
  // Mid and Final tests are covered by the program the student already paid for.
  const freeTest = isFreeRetest(values.retestKind)
  const stagedPreviewUrls = useObjectUrls(values.paymentProofFiles)

  const selectedStudentCourse = useMemo(() => {
    if (mode === 'edit') {
      return meta?.studentCourse ?? null
    }
    if (isEnrolled) {
      return values.retestProgram ? RETEST_PROGRAM_COURSE[values.retestProgram] : null
    }
    return (
      (studentsQuery.data ?? []).find(
        (student) => student.id === values.studentId,
      )?.course ?? null
    )
  }, [isEnrolled, meta?.studentCourse, mode, studentsQuery.data, values.retestProgram, values.studentId])

  const isBranchManager =
    !authUser?.is_superuser &&
    (hasAuthRole(authUser, 'branch-manager') || hasAuthRole(authUser, 'manager'))
  const generalEnglishScoresViewOnly =
    isGeneralEnglishCourse(selectedStudentCourse) &&
    !isAcademicLeader &&
    (isEducationCounsellor || isBranchManager)
  const scoresReadOnly =
    isCroOnly ||
    generalEnglishScoresViewOnly ||
    (isProgramReviewer &&
      !isAssignedPredictionTutor &&
      !(isAcademicLeader && isGeneralEnglishCourse(selectedStudentCourse)))

  const showGeneralEnglishTutor =
    isGeneralEnglishCourse(selectedStudentCourse) && canAssignGeneralEnglishTutor

  const generalEnglishTutorsQuery = useTutorOptionsQuery({
    staffType: 'English',
    enabled: showGeneralEnglishTutor,
  })

  const studentOptions = useMemo(
    () =>
      (studentsQuery.data ?? []).map((student) => ({
        value: student.id,
        label: `${student.fullName} | ${student.phone}`,
        keywords: `${student.fullName} ${courseLabel(student.course)}`,
      })),
    [studentsQuery.data],
  )

  const enrolledStudentOptions = useMemo(
    () =>
      (enrolledStudentsQuery.data?.data ?? []).map((student) => ({
        value: student.id,
        label: `${student.pin} | ${student.fullName}`,
        keywords: `${student.pin} ${student.fullName} ${student.grn}`,
      })),
    [enrolledStudentsQuery.data],
  )

  const generalEnglishTutorOptions = useMemo(
    () =>
      (generalEnglishTutorsQuery.data ?? []).map((tutor) => ({
        value: tutor.id,
        label: `${tutor.pin} | ${tutor.fullName}`,
        keywords: `${tutor.pin} ${tutor.fullName} ${tutor.email}`,
      })),
    [generalEnglishTutorsQuery.data],
  )

  const skillFields = useMemo(
    () => skillFieldsForCourse(selectedStudentCourse),
    [selectedStudentCourse],
  )

  const hasStudent =
    mode === 'edit' ||
    (Boolean(values.studentId) && (!isEnrolled || Boolean(values.retestProgram)))

  const selectedStudent = useMemo(
    () =>
      isEnrolled
        ? null
        : (studentsQuery.data ?? []).find(
            (student) => student.id === values.studentId,
          ) ?? null,
    [isEnrolled, studentsQuery.data, values.studentId],
  )

  const selectedEnrolledStudent = useMemo(
    () =>
      isEnrolled
        ? (enrolledStudentsQuery.data?.data ?? []).find(
            (student) => student.id === values.studentId,
          ) ?? null
        : null,
    [enrolledStudentsQuery.data, isEnrolled, values.studentId],
  )

  const scoreGridClass = isSatCourse(selectedStudentCourse)
    ? 'sm:grid-cols-2'
    : isToeflCourse(selectedStudentCourse)
      ? 'sm:grid-cols-3'
      : 'sm:grid-cols-2 xl:grid-cols-4'

  function handleSourceChange(next: PredictionTestFormValues['studentSource']) {
    onChange('studentSource', next)
    onChange('studentId', '')
    onChange('retestKind', '')
    onChange('retestProgram', '')
  }

  function handleEnrolledStudentChange(nextStudentId: string) {
    onChange('studentId', nextStudentId)
    const selected = (enrolledStudentsQuery.data?.data ?? []).find(
      (student) => student.id === nextStudentId,
    )
    if (selected?.branchId) {
      onChange('branchId', selected.branchId)
    }
  }

  function handleRetestProgramChange(program: '' | RetestProgram) {
    onChange('retestProgram', program)
    clearScoresForCourse(program ? RETEST_PROGRAM_COURSE[program] : null)
  }

  function handleStudentChange(nextStudentId: string) {
    onChange('studentId', nextStudentId)
    const selected = (studentsQuery.data ?? []).find(
      (student) => student.id === nextStudentId,
    )
    if (selected?.branchId) {
      onChange('branchId', selected.branchId)
    }
    clearScoresForCourse(selected?.course)
  }

  // Keeps only the score fields the course uses.
  function clearScoresForCourse(course: string | null | undefined) {
    if (isSatCourse(course)) {
      onChange('listening', '')
      onChange('writing', '')
      onChange('speaking', '')
    } else if (
      isGeneralEnglishCourse(course) ||
      isComputerScienceCourse(course) ||
      isNoneCourse(course)
    ) {
      onChange('listening', '')
      onChange('reading', '')
      onChange('writing', '')
      onChange('speaking', '')
      onChange('math', '')
    } else {
      onChange('math', '')
      onChange('writtenTestScore', '')
      if (isToeflCourse(course)) {
        onChange('speaking', '')
      }
    }
  }

  const { canChange } = useModulePermissions('predictionTests')
  const readOnly = mode === 'edit' && !canChange

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    await onSubmit(selectedStudentCourse)
  }

  function addFiles(fileList: FileList | null) {
    if (!fileList?.length) {
      return
    }
    const incoming = Array.from(fileList)
    onChange('paymentProofFiles', [...values.paymentProofFiles, ...incoming])
  }

  function removeStagedFile(index: number) {
    onChange(
      'paymentProofFiles',
      values.paymentProofFiles.filter((_, fileIndex) => fileIndex !== index),
    )
  }

  const existingAttachments: PredictionTestAttachment[] = meta?.attachments ?? []

  const showReadOnlyNotes =
    !isEducationCounsellor &&
    !isAssignedPredictionTutor &&
    values.description.trim().length > 0 &&
    (scoresReadOnly || isAcademicLeader)

  const paymentSection = hidePayment || freeTest ? null : (
        <FormSectionCard
          icon={CircleDollarSign}
          title="Fee and proof"
          description={
            paymentLocked
              ? 'This payment has been approved, so it can no longer be changed. Contact Finance if something needs fixing.'
              : 'How much was paid, the branch that received it, and proof.'
          }
          delayClassName="delay-75"
        >
          {paymentLocked ? (
            <div className="flex items-start gap-2.5 rounded-2xl bg-amber-50 px-3.5 py-3 text-xs text-amber-900">
              <Lock className="mt-0.5 size-3.5 shrink-0" />
              <p>
                Approved by Finance — amount, payment date, branch and proof are locked. Ask
                Finance if anything needs to change.
              </p>
            </div>
          ) : null}
          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Amount"
              htmlFor="amount"
              error={errors.amount}
              required
            >
              <CurrencyInput
                id="amount"
                value={values.amount}
                onValueChange={(digits) => onChange('amount', digits)}
                placeholder="0"
                disabled={paymentLocked}
              />
            </Field>

            <Field
              label="Payment status"
              htmlFor="status"
              error={errors.status}
              hint={
                paymentLocked
                  ? undefined
                  : lockPaymentStatus
                    ? 'You can see this status. Finance updates it. New payments start as pending.'
                    : undefined
              }
            >
              <Select
                id="status"
                containerClassName="w-full sm:w-full"
                value={values.status}
                disabled={lockPaymentStatus}
                onChange={(event) =>
                  onChange(
                    'status',
                    event.target.value as PredictionTestFormValues['status'],
                  )
                }
              >
                <option value="pending">Pending</option>
                <option value="approved">Approved</option>
                <option value="void">Void</option>
              </Select>
            </Field>
          </div>

          <div className="grid gap-3 sm:grid-cols-2">
            <Field
              label="Payment date"
              htmlFor="paymentDate"
              error={errors.paymentDate}
              hint="The day the fee was paid."
            >
              <DatePicker
                value={parseDateValue(values.paymentDate)}
                onChange={(date) => onChange('paymentDate', toDateString(date))}
                placeholder="Pick payment date"
                title="Payment date"
                className="h-11 w-full justify-start rounded-full px-4 font-medium"
                align="start"
                disabled={paymentLocked}
                disabledDays={{ after: new Date() }}
              />
            </Field>

            <Field
              label="Payment branch"
              htmlFor="branchId"
              error={errors.branchId}
              required
              hint="Where this payment was received. Used for commission."
            >
              <Select
                id="branchId"
                value={values.branchId}
                onChange={(event) => onChange('branchId', event.target.value)}
                disabled={branchesQuery.isLoading || paymentLocked}
              >
                <option value="">Select branch...</option>
                {(branchesQuery.data?.data ?? []).map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </Select>
            </Field>
          </div>

          <div className="space-y-2">
            <Label htmlFor="paymentProof">Payment proof</Label>
            {paymentLocked ? null : (
            <label
              htmlFor="paymentProof"
              className="group flex cursor-pointer flex-col items-center justify-center gap-1.5 rounded-3xl border-2 border-dashed border-brand-200 bg-brand-50/50 px-4 py-6 text-center transition hover:border-brand-500 hover:bg-brand-50"
              onDragOver={(event) => event.preventDefault()}
              onDrop={(event) => {
                event.preventDefault()
                addFiles(event.dataTransfer.files)
              }}
            >
              <span className="inline-flex size-11 items-center justify-center rounded-full bg-white text-brand-600 shadow-sm transition group-hover:scale-105">
                <ImagePlus className="size-4" />
              </span>
              <span className="text-sm font-semibold text-slate-700">
                Drop photos here, or click to choose
              </span>
              <span className="text-xs text-slate-400">
                JPG, PNG, or WEBP · max 5 MB each
              </span>
              <input
                id="paymentProof"
                type="file"
                accept="image/*"
                multiple
                className="sr-only"
                onChange={(event) => {
                  addFiles(event.target.files)
                  event.target.value = ''
                }}
              />
            </label>
            )}
            <FieldError message={errors.paymentProofFiles} />

            {values.paymentProofFiles.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                  Ready to upload ({values.paymentProofFiles.length})
                </p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {values.paymentProofFiles.map((file, index) => (
                    <li
                      key={`${file.name}-${file.lastModified}-${index}`}
                      className="relative overflow-hidden rounded-2xl bg-canvas"
                    >
                      <div className="aspect-[4/3] bg-canvas-deep">
                        {stagedPreviewUrls[index] ? (
                          <img
                            src={stagedPreviewUrls[index]}
                            alt={file.name}
                            className="size-full object-cover"
                          />
                        ) : null}
                      </div>
                      <div className="flex items-start justify-between gap-2 p-3">
                        <div className="min-w-0">
                          <p className="truncate text-xs font-semibold text-slate-800">
                            {file.name}
                          </p>
                          <p className="mt-0.5 text-[11px] text-slate-400">
                            {formatFileSize(file.size)}
                          </p>
                        </div>
                        <button
                          type="button"
                          aria-label={`Remove ${file.name}`}
                          title={`Remove ${file.name}`}
                          className="inline-flex size-8 shrink-0 items-center justify-center rounded-full bg-white text-rose-500 transition hover:bg-rose-500 hover:text-white"
                          onClick={() => removeStagedFile(index)}
                          disabled={isSubmitting}
                        >
                          <X className="size-3.5" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}

            {existingAttachments.length > 0 ? (
              <div className="space-y-2">
                <p className="text-[11px] font-semibold tracking-[0.12em] text-slate-400 uppercase">
                  Uploaded proofs ({existingAttachments.length})
                </p>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {existingAttachments.map((attachment) => (
                    <li
                      key={attachment.id}
                      className="overflow-hidden rounded-2xl bg-canvas"
                    >
                      <a
                        href={attachment.fileUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="block aspect-[4/3] bg-canvas-deep"
                      >
                        <img
                          src={attachment.fileUrl}
                          alt="Payment proof"
                          className="size-full object-cover"
                        />
                      </a>
                      <div className="p-3">
                        <a
                          href={attachment.fileUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="text-xs font-semibold text-brand-600 hover:underline"
                        >
                          Open proof
                        </a>
                        <p className="mt-0.5 text-[11px] text-slate-400">
                          {formatFileSize(attachment.fileSize)}
                        </p>
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            ) : null}
          </div>
        </FormSectionCard>
  )


  const saveHint = hasStudent
    ? hidePayment
      ? isAcademicLeader
        ? isGeneralEnglishCourse(selectedStudentCourse)
          ? 'Speaking, writing, and the written test save together.'
          : 'Scores on this prediction test are read only.'
        : isAssignedPredictionTutor
          ? 'Speaking and writing save together.'
          : 'Scores on this prediction test are read only.'
      : freeTest
        ? 'Scores save here. Mid and Final tests have no fee.'
        : 'Scores and payment save together.'
    : 'Select a student to continue.'

  const summaryName =
    mode === 'edit'
      ? studentName || '—'
      : selectedStudent?.fullName ||
        (selectedEnrolledStudent
          ? [
              selectedEnrolledStudent.fullName,
              retestKindLabel(values.retestKind),
              retestProgramLabel(values.retestProgram),
            ]
              .filter(Boolean)
              .join(' · ')
          : 'Not chosen yet')
  const scoredCount = skillFields.filter(
    (skill) => values[skill.key].trim() !== '',
  ).length
  const amountValue = parseCurrencyValue(values.amount)
  const proofCount = existingAttachments.length + values.paymentProofFiles.length

  const summaryCard = (
    <FormSectionCard
      icon={ListChecks}
      title="Summary"
      description="Updates as you fill in the form."
      delayClassName="delay-75"
    >
      <dl className="grid gap-2">
        <SummaryRow label="Student">{summaryName}</SummaryRow>
        <SummaryRow label="Test type">
          {hasStudent
            ? selectedStudentCourse
              ? courseLabel(selectedStudentCourse)
              : 'No test type'
            : '—'}
        </SummaryRow>
        {hasStudent && skillFields.length > 0 ? (
          <SummaryRow label="Scores entered">
            {scoredCount} of {skillFields.length}
          </SummaryRow>
        ) : null}
        {hasStudent && isGeneralEnglishCourse(selectedStudentCourse) && !isTutorReviewer ? (
          <SummaryRow label="Written test">
            {values.writtenTestScore.trim() || '—'}
          </SummaryRow>
        ) : null}
        {hidePayment ? null : freeTest ? (
          <SummaryRow label="Fee">No fee</SummaryRow>
        ) : (
          <>
            <SummaryRow label="Amount">
              {amountValue > 0 ? formatCurrencyAmount(amountValue) : '—'}
            </SummaryRow>
            <div className="flex items-center justify-between gap-3 rounded-2xl bg-canvas px-3.5 py-2.5">
              <dt className="text-xs text-slate-500">Payment</dt>
              <dd>
                <PredictionTestStatusPill
                  status={values.status}
                  className="bg-white"
                />
              </dd>
            </div>
            <SummaryRow label="Proof photos">{proofCount}</SummaryRow>
          </>
        )}
      </dl>
    </FormSectionCard>
  )

  const scoresPart = (
    <>
      <PartHeading
        title="Scores"
        description="Entered after the student finishes the test, by the counsellor or the assigned test tutor."
      />
          {showGeneralEnglishTutor ? (
            <FormSectionCard
              icon={Users}
              title="Tutor"
              description="This tutor can see and edit the General English prediction test once they are assigned."
            >
              <Field
                label="General English Prediction Test Tutor (Speaking & Writing)"
                htmlFor="generalEnglishTutorId"
                error={errors.generalEnglishTutorId}
              >
                <SearchableSelect
                  id="generalEnglishTutorId"
                  value={values.generalEnglishTutorId}
                  options={generalEnglishTutorOptions}
                  onChange={(next) => onChange('generalEnglishTutorId', next)}
                  placeholder="Select tutor..."
                  searchPlaceholder="Search tutors..."
                  disabled={generalEnglishTutorsQuery.isLoading}
                  clearable
                  emptyMessage="No English tutors found"
                />
              </Field>
            </FormSectionCard>
          ) : null}
          <FormSectionCard
            icon={ClipboardCheck}
            title={
              isGeneralEnglishCourse(selectedStudentCourse)
                ? 'Speaking'
                : 'Prediction Test Score'
            }
            description={
              isNoneCourse(selectedStudentCourse)
                ? 'No scores are recorded when the prediction test is None.'
                : isComputerScienceCourse(selectedStudentCourse)
                  ? 'This placement test does not use language skill scores.'
                  : isGeneralEnglishCourse(selectedStudentCourse)
                    ? scoresReadOnly
                      ? 'Recorded after the student finishes the test.'
                      : "Tick each descriptor that matches this student's speaking. Comments and notes are optional."
                    : scoresReadOnly
                      ? 'Recorded after the student finishes the test.'
                      : 'Optional. Leave any skill blank until the student finishes the test.'
            }
          >
            {isGeneralEnglishCourse(selectedStudentCourse) ? (
              <GeneralEnglishChecklist
                idPrefix="speaking"
                levels={GENERAL_ENGLISH_SPEAKING_LEVELS}
                value={values.generalEnglishSpeaking}
                readOnly={scoresReadOnly}
                commentMaxLength={GENERAL_ENGLISH_SPEAKING_COMMENT_MAX_LENGTH}
                notesHint="Optional. Anything else about this speaking assessment."
                notesPlaceholder="Optional notes about this speaking assessment"
                onChange={(next) =>
                  onChange(
                    'generalEnglishSpeaking',
                    next as PredictionTestFormValues['generalEnglishSpeaking'],
                  )
                }
              />
            ) : isNoneCourse(selectedStudentCourse) ||
              isComputerScienceCourse(selectedStudentCourse) ? (
              <p className="text-sm text-slate-600">
                {isNoneCourse(selectedStudentCourse)
                  ? 'This student has no prediction test, so there are no scores to record.'
                  : 'Computer Science / IT Placement Test does not use language skill scores.'}
              </p>
            ) : (
              <>
            {!selectedStudentCourse ? (
              <p className="text-xs text-slate-500">
                This student has no prediction test type yet, so the IELTS score
                set is shown.
              </p>
            ) : null}
            <div className={cn('grid gap-3', scoreGridClass)}>
              {skillFields.map((skill) => (
                <ScoreTile
                  key={skill.key}
                  label={skill.label}
                  htmlFor={skill.key}
                  error={errors[skill.key]}
                  accent={skill.accent}
                >
                  {skill.hint ? (
                    <p className="-mt-1 mb-1 text-[11px] leading-snug text-slate-400">
                      {skill.hint}
                    </p>
                  ) : null}
                  {scoresReadOnly ? (
                    <p className="pl-2.5 text-lg font-semibold text-slate-900 tabular-nums">
                      {values[skill.key].trim() || '—'}
                    </p>
                  ) : (
                    <Input
                      id={skill.key}
                      inputMode="decimal"
                      value={values[skill.key]}
                      onChange={(event) => onChange(skill.key, event.target.value)}
                      placeholder={
                        isSatCourse(selectedStudentCourse) ? '600' : '6.5'
                      }
                      className="border-transparent bg-transparent pl-2.5 pr-1 text-lg font-semibold tabular-nums shadow-none focus-visible:ring-0"
                    />
                  )}
                </ScoreTile>
              ))}
            </div>
              </>
            )}
            {!isProgramReviewer && !isCroOnly ? (
              <div className="border-t border-slate-100 pt-4">
                <Field
                  label="Notes"
                  htmlFor="description"
                  error={errors.description}
                  hint="Optional. Anything the reviewer should know about these scores."
                >
                  <Textarea
                    id="description"
                    value={values.description}
                    onChange={(event) => onChange('description', event.target.value)}
                    placeholder="Optional notes about this prediction test"
                  />
                </Field>
              </div>
            ) : showReadOnlyNotes ? (
              <div className="border-t border-slate-100 pt-4">
                <p className="text-xs font-semibold text-slate-500">
                  Counsellor notes
                </p>
                <p className="mt-1.5 whitespace-pre-wrap text-sm leading-relaxed text-slate-700">
                  {values.description}
                </p>
              </div>
            ) : null}
          </FormSectionCard>

          {isGeneralEnglishCourse(selectedStudentCourse) ? (
            <>
              <FormSectionCard
                icon={PenLine}
                title="Writing"
                description={
                  scoresReadOnly
                    ? 'Recorded after the student finishes the test.'
                    : 'Tick each descriptor that matches this student\'s writing. Comments and notes are optional.'
                }
              >
                <GeneralEnglishChecklist
                  idPrefix="writing"
                  levels={GENERAL_ENGLISH_WRITING_LEVELS}
                  value={values.generalEnglishWriting}
                  readOnly={scoresReadOnly}
                  commentMaxLength={GENERAL_ENGLISH_WRITING_COMMENT_MAX_LENGTH}
                  notesHint="Optional. Anything else about this writing assessment."
                  notesPlaceholder="Optional notes about this writing assessment"
                  onChange={(next) =>
                    onChange(
                      'generalEnglishWriting',
                      next as PredictionTestFormValues['generalEnglishWriting'],
                    )
                  }
                />
              </FormSectionCard>
              {isTutorReviewer ? null : (
              <FormSectionCard
                icon={ClipboardCheck}
                title="Written Test"
                description={
                  scoresReadOnly
                    ? 'Recorded after the student finishes the test.'
                    : 'Enter the written test score.'
                }
              >
                <Field
                  label="Score"
                  htmlFor="writtenTestScore"
                  error={errors.writtenTestScore}
                >
                  {scoresReadOnly ? (
                    <p className="text-lg font-semibold text-slate-900 tabular-nums">
                      {values.writtenTestScore.trim() || '—'}
                    </p>
                  ) : (
                    <Input
                      id="writtenTestScore"
                      inputMode="decimal"
                      value={values.writtenTestScore}
                      onChange={(event) =>
                        onChange('writtenTestScore', event.target.value)
                      }
                      placeholder="6.5"
                    />
                  )}
                </Field>
              </FormSectionCard>
              )}
            </>
          ) : null}
    </>
  )

  const feePart = paymentSection ? (
    <>
      <PartHeading
        title="Test fee"
        description="Recorded when the test is booked. Once Finance approves it, it comes off the course payment."
      />
      {paymentSection}
    </>
  ) : freeTest && !hidePayment ? (
    <div className="rounded-3xl bg-white px-5 py-4 text-sm text-slate-600">
      <p className="font-semibold text-ink">No fee</p>
      <p className="mt-0.5">
        {retestKindLabel(values.retestKind)}s are covered by the student&apos;s program, so there is
        nothing to pay or for Finance to approve.
      </p>
    </div>
  ) : null

  // Booking and Finance start with the fee; everyone else comes to score.
  const feeFirst = mode === 'create' || hasAuthRole(authUser, 'finance')

  return (
    <form onSubmit={handleSubmit} noValidate>
      {/* View-only users see everything but cannot change or save it. */}
      <fieldset disabled={readOnly} className="m-0 min-w-0 space-y-3 border-0 p-0">
      {isCroOnly ? (
        <p className="flex items-start gap-2 rounded-[1.75rem] bg-brand-50 px-5 py-4 text-sm text-brand-900">
          <Info className="mt-0.5 size-4 shrink-0" aria-hidden />
          {isGeneralEnglishCourse(selectedStudentCourse)
            ? 'Your part here is choosing the General English test tutor. Scores, notes and the fee are handled by the counsellor and Finance.'
            : 'You can view this test. Only General English tests need you: there you choose the test tutor.'}
        </p>
      ) : null}
      <div className="grid items-start gap-3 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-3">
      {mode === 'create' ? (
        <FormSectionCard
          icon={UserRound}
          title="Student"
          description="Start here. The fee follows the student’s test type. Scores can wait until they finish the test."
        >
          <Field
            label="Who is taking the test?"
            htmlFor="studentSource"
            hint="Tests for existing students don't count toward marketing numbers."
          >
            <SegmentedChoice
              id="studentSource"
              label="Who is taking the test?"
              value={values.studentSource}
              disabled={isProgramReviewer || isCroOnly}
              options={[
                { value: 'prospect', label: 'Prospective student' },
                { value: 'enrolled', label: 'Existing student' },
              ]}
              onChange={handleSourceChange}
            />
          </Field>
          {isEnrolled ? (
            <>
              <Field
                label="Student"
                htmlFor="studentId"
                error={errors.studentId}
                required
                hint="Search by PIN, name or GRN. Their branch is filled in for the payment."
              >
                <SearchableSelect
                  id="studentId"
                  value={values.studentId}
                  options={enrolledStudentOptions}
                  onChange={handleEnrolledStudentChange}
                  placeholder="Select student..."
                  searchPlaceholder="Search by PIN, name or GRN..."
                  disabled={enrolledStudentsQuery.isLoading || isProgramReviewer || isCroOnly}
                  emptyMessage="No active students found"
                />
              </Field>
              <Field
                label="Program"
                htmlFor="retestProgram"
                error={errors.retestProgram}
                required
                hint="The score fields follow this program's test."
              >
                <SegmentedChoice
                  id="retestProgram"
                  label="Program"
                  columns={4}
                  value={values.retestProgram}
                  disabled={isProgramReviewer || isCroOnly}
                  options={RETEST_PROGRAM_OPTIONS}
                  onChange={handleRetestProgramChange}
                />
              </Field>
              <Field
                label="Test"
                htmlFor="retestKind"
                error={errors.retestKind}
                required
              >
                <SegmentedChoice
                  id="retestKind"
                  label="Test"
                  columns={3}
                  value={values.retestKind}
                  disabled={isProgramReviewer || isCroOnly}
                  options={RETEST_KIND_OPTIONS}
                  onChange={(next) => {
                    onChange('retestKind', next)
                    if (next === 'MID' || next === 'FIN') {
                      // No fee: fill the hidden fee fields so validation doesn't wait on them.
                      onChange('amount', '0')
                      onChange('paymentDate', '')
                      onChange('status', 'approved')
                      onChange('paymentProofFiles', [])
                    } else if (freeTest) {
                      // Back to a paid Pre Test: the fee needs entering again.
                      onChange('amount', '')
                      onChange('status', 'pending')
                    }
                  }}
                />
              </Field>
              {selectedEnrolledStudent ? (
                <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand-50 px-3.5 py-3">
                  <span className="text-sm font-semibold text-ink">
                    {selectedEnrolledStudent.fullName}
                  </span>
                  <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                    {[retestKindLabel(values.retestKind), retestProgramLabel(values.retestProgram)]
                      .filter(Boolean)
                      .join(' · ') || 'Pick a program and test'}
                  </span>
                  {selectedEnrolledStudent.grn ? (
                    <span className="text-xs text-slate-500">GRN {selectedEnrolledStudent.grn}</span>
                  ) : null}
                </div>
              ) : null}
            </>
          ) : (
          <Field
            label="Student"
            htmlFor="studentId"
            error={errors.studentId}
            required
            hint="Search by name. Their branch is filled in for the payment."
          >
            <SearchableSelect
              id="studentId"
              value={values.studentId}
              options={studentOptions}
              onChange={handleStudentChange}
              placeholder="Select student..."
              searchPlaceholder="Search by student name..."
              disabled={studentsQuery.isLoading || isProgramReviewer || isCroOnly}
              emptyMessage="No prospective students found"
            />
          </Field>
          )}
          {selectedStudent ? (
            <div className="flex flex-wrap items-center gap-2 rounded-2xl bg-brand-50 px-3.5 py-3">
              <span className="text-sm font-semibold text-ink">
                {selectedStudent.fullName}
              </span>
              <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-semibold text-brand-700">
                {selectedStudent.course
                  ? courseLabel(selectedStudent.course)
                  : 'No test type'}
              </span>
              {selectedStudent.phone ? (
                <span className="text-xs text-slate-500">
                  {selectedStudent.phone}
                </span>
              ) : null}
            </div>
          ) : null}
        </FormSectionCard>
      ) : null}

      {hasStudent ? (
        <>
          {feeFirst ? feePart : scoresPart}
          {feeFirst ? scoresPart : feePart}
        </>
      ) : (
        <EmptyState
          icon={UserRoundSearch}
          title="Choose a student first"
          description="Then record the test fee. Score fields match their prediction test and can be filled in after they finish."
          className="py-10"
        />
      )}
        </div>

        <div className="space-y-3 lg:sticky lg:top-4">{summaryCard}</div>
      </div>

      </fieldset>
      {readOnly ? (
        <p className="mt-3 rounded-2xl bg-canvas px-4 py-3 text-sm text-slate-600">
          You can view this prediction test, but not change it.
        </p>
      ) : (
        <div className="mt-3">
          <FormSaveBar
            mode={mode}
            isSubmitting={isSubmitting}
            onCancel={onCancel}
            onDelete={mode === 'edit' && onDelete && !paymentLocked ? onDelete : undefined}
            deleteLabel="Delete prediction test"
            submitLabel={mode === 'create' ? 'Create prediction test' : 'Save changes'}
            hint={saveHint}
          />
        </div>
      )}
    </form>
  )
}
