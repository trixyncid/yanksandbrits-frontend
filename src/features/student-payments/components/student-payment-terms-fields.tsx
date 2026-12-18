import { useQueryClient } from '@tanstack/react-query'
import {
  ChevronDown,
  ImagePlus,
  Lock,
  Plus,
  Trash2,
  X,
} from 'lucide-react'
import { parseISO } from 'date-fns'
import { useState, type ReactNode } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { Button } from '../../../shared/components/ui/button'
import { CurrencyInput } from '../../../shared/components/ui/currency-input'
import { DatePicker } from '../../../shared/components/ui/date-picker'
import { Label } from '../../../shared/components/ui/label'
import { Select } from '../../../shared/components/ui/select'
import { Textarea } from '../../../shared/components/ui/textarea'
import {
  formatCurrencyAmount,
  parseCurrencyValue,
} from '../../../shared/lib/currency'
import { cn } from '../../../shared/lib/cn'
import { requestDeleteConfirm } from '../../../shared/lib/delete-confirm-store'
import { notify } from '../../../shared/lib/notify'
import { useBranchesQuery } from '../../branches/hooks/use-branches-query'
import { useInvalidateNavBadges } from '../../admin/hooks/use-nav-badges-query'
import { studentPaymentQueryKeys } from '../api/student-payment-query-keys'
import { deleteStudentPaymentTerm } from '../api/student-payments-api'
import {
  emptyTermFormValues,
  installmentExceedsRemaining,
  isUnpaidTerm,
  shiftIsoDate,
  splitCurrencyAmount,
  summarizeFormCollection,
  termStatusLabel,
  termStatusTone,
  todayIsoDate,
  unallocatedPlanAmount,
} from '../lib/payment-display'
import { useObjectUrls } from '../../../shared/hooks/use-object-urls'
import { pillToneFor } from '../lib/payment-ui'
import type {
  StudentPaymentFormErrors,
  StudentPaymentListItem,
  StudentPaymentTerm,
  StudentPaymentTermFormValues,
  StudentPaymentTermStatus,
} from '../types/student-payment'
import { StatusPill } from './payment-ui'

const MAX_PROOF_BYTES = 5 * 1024 * 1024
const CHECKBOX_CLASS =
  'size-4 rounded border-slate-300 text-brand-500 focus:ring-brand-500/40'
const EMPTY_FILES: File[] = []
const SPLIT_PARTS = [1, 2] as const

const STATUS_OPTIONS: {
  value: StudentPaymentTermStatus
  label: string
  activeClass: string
}[] = [
  { value: 'pending', label: 'Pending', activeClass: 'bg-brand-500 text-white shadow-sm' },
  {
    value: 'approved',
    label: 'Approved',
    activeClass: 'bg-emerald-600 text-white shadow-sm',
  },
  { value: 'void', label: 'Void', activeClass: 'bg-rose-600 text-white shadow-sm' },
]

function FieldError({ message }: { message?: string }) {
  if (!message) return null
  return <p className="text-xs text-rose-500">{message}</p>
}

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

function formatDisplayDate(value?: string) {
  if (!value) return 'No date'
  return new Intl.DateTimeFormat('en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  }).format(new Date(`${value}T00:00:00`))
}

function formatFileSize(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function splitHint(total: number, parts: number) {
  if (parts === 2) return 'One now, one later. Amounts can differ.'
  const amounts = splitCurrencyAmount(total, parts)
  if (amounts.length === 0) return 'Amount due is zero'
  const first = amounts[0] ?? 0
  return formatCurrencyAmount(first)
}

function splitLabel(parts: number) {
  return parts === 1 ? 'Pay in full' : '2 payments'
}

export function StudentPaymentTermsFields({
  terms,
  errors,
  lockStatus,
  savedTerms,
  plannedAmount,
  zeroIsCapped = false,
  paymentId,
  defaultBranchId = '',
  installmentPlan = '',
  onInstallmentPlanChange,
  canEditApprovedPayment = true,
  onAdd,
  onReplace,
  onRemove,
  onChange,
  onProofUploaded,
}: {
  terms: StudentPaymentTermFormValues[]
  errors: StudentPaymentFormErrors
  lockStatus: boolean
  savedTerms?: StudentPaymentListItem['terms']
  plannedAmount: string
  zeroIsCapped?: boolean
  paymentId?: string
  defaultBranchId?: string
  installmentPlan?: 'full' | 'two' | ''
  onInstallmentPlanChange?: (plan: 'full' | 'two') => void
  /** False for counsellors: approved installments and the plan choice turn read-only. */
  canEditApprovedPayment?: boolean
  onAdd: (initial?: Partial<StudentPaymentTermFormValues>) => void | string
  onReplace: (terms: StudentPaymentTermFormValues[]) => void
  onRemove: (key: string) => void
  onChange: (key: string, patch: Partial<StudentPaymentTermFormValues>) => void
  onProofUploaded?: (payment: StudentPaymentListItem) => void
}) {
  const queryClient = useQueryClient()
  const invalidateNavBadges = useInvalidateNavBadges()
  const branchesQuery = useBranchesQuery()
  const branches = branchesQuery.data?.data ?? []
  const planned = parseCurrencyValue(plannedAmount)
  const canReplaceSchedule = terms.every((term) => !term.id)
  const scheduleDirty = terms.some(
    (term) =>
      parseCurrencyValue(term.amount) > 0 ||
      term.description.trim().length > 0 ||
      (term.proofFiles?.length ?? 0) > 0,
  )
  const [openKey, setOpenKey] = useState<string | null>(null)
  const [pendingSplit, setPendingSplit] = useState<number | null>(null)
  const [explicitPlan, setExplicitPlan] = useState<1 | 2 | null>(null)
  const [selectedKeys, setSelectedKeys] = useState<string[]>([])
  const [isBulkSubmitting, setIsBulkSubmitting] = useState(false)
  const isApprovedLocked = (term: StudentPaymentTermFormValues) =>
    !canEditApprovedPayment &&
    savedTerms?.find((item) => item.id === term.id)?.status === 'approved'
  // Once anything on the plan is approved, its shape is fixed for counsellors.
  const planLocked = terms.some(isApprovedLocked)
  const planChoice: 1 | 2 | null =
    installmentPlan === 'two'
      ? 2
      : installmentPlan === 'full'
        ? 1
        : explicitPlan

  const allSelected =
    terms.length > 0 && terms.every((term) => selectedKeys.includes(term.key))

  // When terms or errors change: drop selections for removed terms and open
  // the first term that failed validation.
  const [syncedTerms, setSyncedTerms] = useState<typeof terms | null>(null)
  const [syncedErrors, setSyncedErrors] = useState<typeof errors | null>(null)
  if (syncedTerms !== terms || syncedErrors !== errors) {
    setSyncedTerms(terms)
    setSyncedErrors(errors)
    if (syncedTerms !== terms) {
      const liveKeys = selectedKeys.filter((key) =>
        terms.some((term) => term.key === key),
      )
      if (liveKeys.length !== selectedKeys.length) setSelectedKeys(liveKeys)
    }
    const failed = terms.find((term) => errors.termErrors?.[term.key])
    if (failed) setOpenKey(failed.key)
  }

  function branchName(term: StudentPaymentTermFormValues) {
    return (
      branches.find((branch) => branch.id === term.branchId)?.name ??
      savedTerms?.find((item) => item.id === term.id)?.branch ??
      ''
    )
  }

  // Voided payments stay on record but no longer count toward the plan.
  const liveTerms = terms.filter((term) => term.status !== 'void')
  const missingPayments = Math.max(0, (planChoice ?? 1) - liveTerms.length)

  /** The second payment of a plan, or the replacement for a voided one, for what is left. */
  function addMissingPayment() {
    if (missingPayments === 0) return
    const left = Math.max(0, unallocatedPlanAmount(plannedAmount, terms))
    const key = onAdd({
      amount: left > 0 ? String(left) : '',
      status: 'pending',
      branchId: defaultBranchId,
      // A later payment starts as "not paid yet", due in a month.
      dueDate: liveTerms.length > 0 ? shiftIsoDate(todayIsoDate(), 1) : '',
    })
    if (typeof key === 'string') setOpenKey(key)
    setPendingSplit(null)
  }

  /** In a 2-payment plan the second amount follows the first until someone sets it. */
  function changeTerm(key: string, patch: Partial<StudentPaymentTermFormValues>) {
    onChange(key, patch)
    if (patch.amount === undefined || liveTerms.length !== 2) return
    const edited = liveTerms.find((term) => term.key === key)
    const other = liveTerms.find((term) => term.key !== key)
    if (!edited || !other || other.status !== 'pending' || isApprovedLocked(other)) return
    const before = Math.max(0, planned - parseCurrencyValue(edited.amount))
    const otherAmount = parseCurrencyValue(other.amount)
    if (other.amount === '' || otherAmount === before) {
      const rest = Math.max(0, planned - parseCurrencyValue(patch.amount))
      onChange(other.key, { amount: rest > 0 ? String(rest) : '' })
    }
  }

  function applySplit(parts: number) {
    if (planned <= 0 || !canReplaceSchedule) return
    const start = todayIsoDate()
    const next = [
      {
        ...emptyTermFormValues('pending', defaultBranchId),
        amount: parts === 1 ? String(planned) : '',
        paymentDate: start,
      },
      // Both payments are on the plan from the start; the second is not paid yet.
      ...(parts === 2
        ? [
            {
              ...emptyTermFormValues('pending', defaultBranchId),
              paymentDate: start,
              dueDate: shiftIsoDate(start, 1),
            },
          ]
        : []),
    ]
    onReplace(next)
    onInstallmentPlanChange?.(parts === 1 ? 'full' : 'two')
    setExplicitPlan(parts === 1 ? 1 : 2)
    setOpenKey(defaultBranchId ? null : (next[0]?.key ?? null))
    setPendingSplit(null)
    setSelectedKeys([])
  }

  function requestSplit(parts: number) {
    if (planned <= 0) return
    if (terms.length > 0 && scheduleDirty) {
      setPendingSplit(parts)
      return
    }
    applySplit(parts)
  }

  function selectPlan(parts: 1 | 2) {
    if (planned <= 0 || parts === planChoice) return
    if (!canReplaceSchedule && parts === 1 && terms.length > 1) return
    if (!canReplaceSchedule) {
      onInstallmentPlanChange?.(parts === 1 ? 'full' : 'two')
      setExplicitPlan(parts)
      if (parts === 2 && terms[0]) {
        const firstAmount = parseCurrencyValue(terms[0].amount)
        const holdsEntirePlan =
          terms.length === 1 && firstAmount > 0 && firstAmount >= planned
        if (holdsEntirePlan && terms[0].status !== 'approved') {
          onChange(terms[0].key, { amount: '' })
        }
      }
      return
    }
    requestSplit(parts)
  }

  function toggleTermSelected(key: string) {
    setSelectedKeys((current) =>
      current.includes(key)
        ? current.filter((item) => item !== key)
        : [...current, key],
    )
  }

  function applyBulkStatus(status: StudentPaymentTermStatus) {
    if (selectedKeys.length === 0 || isBulkSubmitting || lockStatus) return
    setIsBulkSubmitting(true)
    try {
      for (const term of terms) {
        if (
          !selectedKeys.includes(term.key) ||
          term.status === status ||
          isApprovedLocked(term)
        ) {
          continue
        }
        onChange(term.key, { status })
      }
      const label =
        STATUS_OPTIONS.find((option) => option.value === status)?.label ??
        status
      notify('success', {
        title: 'Status updated',
        description: `${selectedKeys.length} installment${selectedKeys.length === 1 ? '' : 's'} marked ${label.toLowerCase()}. Save the plan to keep it.`,
      })
      setSelectedKeys([])
    } finally {
      setIsBulkSubmitting(false)
    }
  }

  function handleDeleteTerm(term: StudentPaymentTermFormValues, index: number) {
    if (terms.length <= 1) {
      notify('error', {
        title: 'Cannot delete installment',
        description:
          'Add another installment first. A payment plan keeps at least one.',
      })
      return
    }

    requestDeleteConfirm({
      title: 'Delete installment?',
      description: `This removes installment ${index + 1}${
        term.amount
          ? ` (${formatCurrencyAmount(parseCurrencyValue(term.amount))})`
          : ''
      } and any attached proofs.`,
      onConfirm: () => {
        void (async () => {
          try {
            if (paymentId && term.id) {
              const payment = await deleteStudentPaymentTerm(paymentId, term.id)
              await queryClient.invalidateQueries({
                queryKey: studentPaymentQueryKeys.all,
              })
              invalidateNavBadges()
              onRemove(term.key)
              onProofUploaded?.(payment)
            } else {
              onRemove(term.key)
            }
            if (openKey === term.key) setOpenKey(null)
            notify('success', {
              title: 'Installment deleted',
              description: `Installment ${index + 1} has been removed.`,
            })
          } catch (error) {
            notify('error', {
              title: 'Unable to delete installment',
              description: getApiErrorMessage(error),
            })
          }
        })()
      },
    })
  }

  return (
    <div className="space-y-4">
      {errors.terms ? <FieldError message={errors.terms} /> : null}

      {planned > 0 || terms.length > 0 ? (
        <div className="space-y-3">
          <div className="grid grid-cols-2 gap-2" role="group" aria-label="Payment plan">
            {SPLIT_PARTS.map((parts) => {
              const isActive = planChoice === parts
              const lockedFull =
                parts === 1 && !canReplaceSchedule && terms.length > 1
              return (
                <button
                  key={parts}
                  type="button"
                  aria-pressed={isActive}
                  data-active={isActive ? 'true' : 'false'}
                  disabled={planned <= 0 || lockedFull || planLocked}
                  onClick={() => selectPlan(parts)}
                  className={cn(
                    'rounded-2xl px-4 py-3 text-left transition',
                    isActive
                      ? 'bg-ink text-white shadow-[0_12px_24px_-14px_rgba(20,27,58,0.7)]'
                      : 'bg-canvas hover:bg-canvas-deep',
                    'disabled:cursor-not-allowed disabled:opacity-50',
                  )}
                >
                  <span className="flex items-center justify-between gap-2">
                    <span
                      className={cn(
                        'block text-sm font-semibold',
                        isActive ? 'text-white' : 'text-ink',
                      )}
                    >
                      {splitLabel(parts)}
                    </span>
                    {isActive ? (
                      <span className="rounded-full bg-white/15 px-2 py-0.5 text-[10px] font-semibold tracking-wide text-white uppercase">
                        Selected
                      </span>
                    ) : null}
                  </span>
                  <span
                    className={cn(
                      'mt-0.5 block text-[11px]',
                      isActive ? 'text-white/70' : 'text-slate-500',
                    )}
                  >
                    {splitHint(planned, parts)}
                  </span>
                </button>
              )
            })}
          </div>
          {pendingSplit ? (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-2xl bg-amber-50 px-4 py-3">
              <p className="text-sm text-amber-900">
                Replace this schedule with {splitLabel(pendingSplit).toLowerCase()}?
              </p>
              <div className="flex gap-2">
                <Button
                  type="button"
                  size="sm"
                  variant="soft"
                  onClick={() => setPendingSplit(null)}
                >
                  Keep current
                </Button>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => applySplit(pendingSplit)}
                >
                  Replace
                </Button>
              </div>
            </div>
          ) : null}
        </div>
      ) : null}

      {!lockStatus && selectedKeys.length > 0 ? (
        <div className="flex flex-col gap-3 rounded-2xl bg-ink px-4 py-3 text-white sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm font-medium text-white/80">
            <span className="font-bold text-white">{selectedKeys.length}</span>{' '}
            selected · mark as
          </p>
          <div className="flex flex-wrap gap-2">
            {STATUS_OPTIONS.map((option) => (
              <Button
                key={option.value}
                type="button"
                size="sm"
                variant="secondary"
                className="border-transparent"
                disabled={isBulkSubmitting}
                onClick={() => applyBulkStatus(option.value)}
              >
                {option.label}
              </Button>
            ))}
            <Button
              type="button"
              size="sm"
              variant="ghost"
              className="text-white hover:bg-white/15 hover:text-white"
              disabled={isBulkSubmitting}
              onClick={() => setSelectedKeys([])}
            >
              Clear
            </Button>
          </div>
        </div>
      ) : null}

      {terms.length === 0 ? (
        <div className="rounded-3xl bg-canvas px-4 py-8 text-center">
          <p className="text-sm font-semibold text-ink">
            No installments yet
          </p>
          <p className="mx-auto mt-1 max-w-sm text-sm text-slate-500">
            {planned > 0
              ? 'Choose pay in full or 2 payments above.'
              : 'The amount due is zero, so this plan can be saved without installments.'}
          </p>
        </div>
      ) : (
        <ol className="space-y-3">
          {terms.map((term, index) => (
            <InstallmentCard
              key={term.key}
              index={index}
              term={term}
              saved={savedTerms?.find((item) => item.id === term.id)}
              errors={errors.termErrors?.[term.key]}
              open={openKey === term.key}
              selected={selectedKeys.includes(term.key)}
              lockStatus={lockStatus}
              readOnly={isApprovedLocked(term)}
              hideFillAmount={planChoice === 2 && index === 0}
              showSelection={!lockStatus && terms.length > 1}
              canDelete={terms.length > 1 && !isApprovedLocked(term)}
              plannedAmount={plannedAmount}
              zeroIsCapped={zeroIsCapped}
              terms={terms}
              branches={branches}
              branchesLoading={branchesQuery.isLoading}
              branchLabel={branchName(term)}
              onToggle={() =>
                setOpenKey((current) => (current === term.key ? null : term.key))
              }
              onToggleSelected={() => toggleTermSelected(term.key)}
              onChange={(patch) => changeTerm(term.key, patch)}
              onDelete={() => handleDeleteTerm(term, index)}
            />
          ))}
        </ol>
      )}

      {terms.length > 0 ? (
        <div className="flex flex-wrap items-center gap-2">
          {missingPayments > 0 && !planLocked ? (
            <Button
              type="button"
              variant="soft"
              size="sm"
              onClick={addMissingPayment}
            >
              <Plus className="size-3.5" />
              {terms.length > liveTerms.length
                ? 'Add replacement payment'
                : liveTerms.length === 0
                  ? 'Add payment'
                  : 'Add second payment'}
            </Button>
          ) : null}
          {!lockStatus && terms.length > 1 ? (
            <button
              type="button"
              onClick={() =>
                setSelectedKeys(
                  allSelected ? [] : terms.map((term) => term.key),
                )
              }
              className="ml-auto text-xs font-semibold text-brand-500 hover:underline"
            >
              {allSelected ? 'Clear selection' : 'Select all'}
            </button>
          ) : null}
        </div>
      ) : null}
    </div>
  )
}

function InstallmentCard({
  index,
  term,
  saved,
  errors,
  open,
  selected,
  lockStatus,
  readOnly = false,
  hideFillAmount = false,
  showSelection,
  canDelete,
  plannedAmount,
  zeroIsCapped = false,
  terms,
  branches,
  branchesLoading,
  branchLabel,
  onToggle,
  onToggleSelected,
  onChange,
  onDelete,
}: {
  index: number
  term: StudentPaymentTermFormValues
  saved?: StudentPaymentTerm
  errors?: Partial<
    Record<'amount' | 'status' | 'description' | 'paymentDate' | 'branchId', string>
  >
  open: boolean
  selected: boolean
  lockStatus: boolean
  /** Approved installment viewed by someone who cannot edit approved payments. */
  readOnly?: boolean
  hideFillAmount?: boolean
  showSelection: boolean
  canDelete: boolean
  plannedAmount: string
  zeroIsCapped?: boolean
  terms: StudentPaymentTermFormValues[]
  branches: Array<{ id: string; name: string }>
  branchesLoading: boolean
  branchLabel: string
  onToggle: () => void
  onToggleSelected: () => void
  onChange: (patch: Partial<StudentPaymentTermFormValues>) => void
  onDelete: () => void
}) {
  const amountValue = parseCurrencyValue(term.amount)
  const exceeds = installmentExceedsRemaining({
    plannedAmount,
    zeroIsCapped,
    terms,
    editingKey: term.key,
    editingId: term.id,
    nextStatus: term.status,
    nextAmount: term.amount,
  })
  const room = Math.max(
    0,
    unallocatedPlanAmount(plannedAmount, terms) +
      (term.status === 'void' ? 0 : amountValue),
  )
  const hasError = Boolean(
    errors?.amount ||
      errors?.paymentDate ||
      errors?.status ||
      errors?.description ||
      errors?.branchId,
  )
  const proofCount =
    (saved?.attachments.length ?? 0) + (term.proofFiles?.length ?? 0)
  const unpaid = isUnpaidTerm(term)

  return (
    <li
      className={cn(
        'overflow-hidden rounded-3xl bg-canvas transition',
        open && 'bg-white ring-1 ring-slate-200/80',
        term.status === 'void' && !open && 'bg-rose-50/60',
        selected && 'ring-2 ring-brand-500/40',
        hasError && 'ring-2 ring-rose-300',
      )}
    >
      <div className="flex items-start gap-3 px-3 py-3 sm:px-4">
        {showSelection ? (
          <input
            type="checkbox"
            className={cn(CHECKBOX_CLASS, 'mt-1')}
            checked={selected}
            onChange={onToggleSelected}
            aria-label={`Select installment ${index + 1}`}
          />
        ) : null}
        <button
          type="button"
          onClick={onToggle}
          aria-expanded={open}
          className="flex min-w-0 flex-1 items-start gap-3 text-left"
        >
          <span
            className={cn(
              'inline-flex size-9 shrink-0 items-center justify-center rounded-full text-xs font-bold text-white',
              term.status === 'approved'
                ? 'bg-emerald-600'
                : term.status === 'void'
                  ? 'bg-rose-400'
                  : 'bg-brand-500',
            )}
          >
            {readOnly ? <Lock className="size-3.5" /> : index + 1}
          </span>
          <span className="min-w-0 flex-1">
            <span className="flex flex-wrap items-center gap-2">
              <span
                className={cn(
                  'text-base font-bold tabular-nums text-ink',
                  term.status === 'void' && 'text-slate-400 line-through',
                )}
              >
                {term.amount ? formatCurrencyAmount(amountValue) : 'Amount not set'}
              </span>
              {!open ? (
                <StatusPill tone={pillToneFor(termStatusTone(term.status, term.dueDate))}>
                  {termStatusLabel(term.status, term.dueDate)}
                </StatusPill>
              ) : null}
              {!term.id ? (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                  New · not saved
                </span>
              ) : null}
              {readOnly ? (
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold tracking-wide text-slate-500 uppercase">
                  Read-only
                </span>
              ) : null}
            </span>
            <span className="mt-0.5 block truncate text-xs text-slate-500">
              {unpaid
                ? `Due ${formatDisplayDate(term.dueDate)}`
                : formatDisplayDate(term.paymentDate)}
              {branchLabel ? ` · ${branchLabel}` : ''}
              {proofCount > 0
                ? ` · ${proofCount} proof${proofCount === 1 ? '' : 's'}`
                : ''}
              {term.description.trim() ? ` · ${term.description.trim()}` : ''}
            </span>
            {hasError && !open ? (
              <span className="mt-1 block text-xs text-rose-500">
                {errors?.amount ||
                  errors?.paymentDate ||
                  errors?.branchId ||
                  errors?.status ||
                  errors?.description}
              </span>
            ) : null}
          </span>
          <ChevronDown
            className={cn(
              'mt-1 size-4 shrink-0 text-slate-400 transition',
              open && 'rotate-180',
            )}
          />
        </button>
        <button
          type="button"
          aria-label={`Delete installment ${index + 1}`}
          title={
            canDelete
              ? `Delete installment ${index + 1}`
              : readOnly
                ? 'This payment has been approved and can no longer be deleted'
                : 'Add another installment before deleting this one'
          }
          disabled={!canDelete}
          onClick={onDelete}
          className="inline-flex size-9 shrink-0 items-center justify-center rounded-full bg-white text-rose-500 transition hover:bg-rose-500 hover:text-white disabled:cursor-not-allowed disabled:opacity-40 disabled:hover:bg-white disabled:hover:text-rose-500"
        >
          <Trash2 className="size-3.5" />
        </button>
      </div>

      {open ? (
        <div className="space-y-4 border-t border-slate-100 px-3 py-4 sm:px-5">
          {term.status === 'pending' && !readOnly ? (
            <div className="space-y-1.5">
              <div
                role="radiogroup"
                aria-label="Has the student paid this?"
                className="grid h-11 grid-cols-2 gap-1 rounded-full bg-canvas p-1"
              >
                {[
                  { paid: true, label: 'Paid already' },
                  { paid: false, label: 'Not paid yet' },
                ].map((option) => {
                  const active = option.paid === !unpaid
                  return (
                    <button
                      key={option.label}
                      type="button"
                      role="radio"
                      aria-checked={active}
                      onClick={() =>
                        onChange(
                          option.paid
                            ? { dueDate: '', paymentDate: todayIsoDate() }
                            : { dueDate: term.dueDate || shiftIsoDate(todayIsoDate(), 1) },
                        )
                      }
                      className={cn(
                        'rounded-full px-2 text-sm font-semibold transition',
                        active ? 'bg-ink text-white shadow-sm' : 'text-slate-500 hover:bg-white/70 hover:text-ink',
                      )}
                    >
                      {option.label}
                    </button>
                  )
                })}
              </div>
              <p className="text-xs text-slate-500">
                {unpaid
                  ? 'Finance is not asked to approve this until you mark it as paid.'
                  : 'Finance will check this payment and approve it.'}
              </p>
            </div>
          ) : null}
          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <div className="flex items-center justify-between gap-2">
                <Label htmlFor={`installment-amount-${term.key}`}>Amount</Label>
                {!readOnly &&
                !hideFillAmount &&
                term.status !== 'void' &&
                room > 0 &&
                amountValue !== room ? (
                  <button
                    type="button"
                    className="text-xs font-semibold text-brand-500 hover:underline"
                    onClick={() => onChange({ amount: String(room) })}
                  >
                    Fill {formatCurrencyAmount(room)}
                  </button>
                ) : null}
              </div>
              <CurrencyInput
                id={`installment-amount-${term.key}`}
                value={term.amount}
                onValueChange={(digits) => onChange({ amount: digits })}
                placeholder="0"
                disabled={readOnly}
                aria-invalid={Boolean(errors?.amount) || exceeds}
              />
              {exceeds ? (
                <p className="text-xs font-medium text-rose-600">
                  {errors?.amount ||
                    'This amount is above what is left on the plan.'}
                </p>
              ) : (
                <FieldError message={errors?.amount} />
              )}
            </div>
            <div className="space-y-2">
              <Label>{unpaid ? 'Due date' : 'Payment date'}</Label>
              <DatePicker
                value={parseDateValue(unpaid ? term.dueDate : term.paymentDate)}
                onChange={(date) =>
                  onChange(
                    unpaid
                      ? // Clearing the date would silently mark it as paid.
                        { dueDate: toDateString(date) || term.dueDate }
                      : { paymentDate: toDateString(date) },
                  )
                }
                placeholder={unpaid ? 'Pick due date' : 'Pick payment date'}
                title={unpaid ? 'Due date' : 'Payment date'}
                className="h-11 w-full justify-start rounded-full px-4 font-medium"
                align="start"
                disabled={readOnly}
              />
              <FieldError message={errors?.paymentDate} />
            </div>
          </div>

          <div className="grid gap-4 sm:grid-cols-2">
            <div className="space-y-2">
              <Label htmlFor={`installment-branch-${term.key}`}>
                Payment branch
              </Label>
              <Select
                id={`installment-branch-${term.key}`}
                containerClassName="w-full"
                value={term.branchId}
                disabled={branchesLoading || readOnly}
                onChange={(event) => onChange({ branchId: event.target.value })}
              >
                <option value="">Select branch...</option>
                {branches.map((branch) => (
                  <option key={branch.id} value={branch.id}>
                    {branch.name}
                  </option>
                ))}
              </Select>
              <FieldError message={errors?.branchId} />
            </div>
            <div className="space-y-2">
              <p
                id={`installment-status-${term.key}`}
                className="text-sm font-medium text-slate-700"
              >
                Status
              </p>
              <StatusPicker
                value={term.status}
                // Nothing for Finance to decide until the student has paid.
                disabled={lockStatus || readOnly || unpaid}
                labelledBy={`installment-status-${term.key}`}
                onChange={(status) => onChange({ status })}
              />
              {readOnly ? (
                <p className="text-xs text-slate-400">
                  This payment has been approved, so it can no longer be
                  changed. Contact Finance if something needs fixing.
                </p>
              ) : lockStatus ? (
                <p className="text-xs text-slate-400">
                  You can view this status. Finance updates it.
                </p>
              ) : null}
              <FieldError message={errors?.status} />
            </div>
          </div>

          <div className="space-y-2">
            <Label htmlFor={`installment-notes-${term.key}`}>Notes</Label>
            <Textarea
              id={`installment-notes-${term.key}`}
              className="min-h-20"
              value={term.description}
              disabled={readOnly}
              onChange={(event) => onChange({ description: event.target.value })}
              placeholder="Optional note, such as transfer reference"
            />
            <FieldError message={errors?.description} />
          </div>

          {unpaid ? null : (
          <ProofEditor
            termKey={term.key}
            status={term.status}
            files={term.proofFiles}
            savedAttachments={saved?.attachments ?? []}
            onAddFiles={(files) =>
              onChange({ proofFiles: [...(term.proofFiles ?? []), ...files] })
            }
            onRemoveFile={(fileIndex) =>
              onChange({
                proofFiles: (term.proofFiles ?? []).filter(
                  (_, proofIndex) => proofIndex !== fileIndex,
                ),
              })
            }
          />
          )}
        </div>
      ) : null}
    </li>
  )
}

function StatusPicker({
  value,
  disabled,
  labelledBy,
  onChange,
}: {
  value: StudentPaymentTermStatus
  disabled: boolean
  labelledBy: string
  onChange: (status: StudentPaymentTermStatus) => void
}) {
  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      className="grid grid-cols-3 gap-1 rounded-full bg-canvas p-1"
    >
      {STATUS_OPTIONS.map((option) => {
        const selected = value === option.value
        return (
          <button
            key={option.value}
            type="button"
            role="radio"
            aria-checked={selected}
            disabled={disabled}
            onClick={() => onChange(option.value)}
            className={cn(
              'h-8 rounded-full text-xs font-semibold transition disabled:cursor-not-allowed disabled:opacity-60',
              selected ? option.activeClass : 'text-slate-500 hover:text-slate-800',
            )}
          >
            {option.label}
          </button>
        )
      })}
    </div>
  )
}

function ProofEditor({
  termKey,
  status,
  files,
  savedAttachments,
  onAddFiles,
  onRemoveFile,
}: {
  termKey: string
  status: StudentPaymentTermStatus
  files: File[] | undefined
  savedAttachments: StudentPaymentTerm['attachments']
  onAddFiles: (files: File[]) => void
  onRemoveFile: (index: number) => void
}) {
  const previewUrls = useObjectUrls(files)
  const pending = files ?? EMPTY_FILES

  function addProofFiles(fileList: FileList | null) {
    if (!fileList?.length) return
    const next: File[] = []
    for (const file of Array.from(fileList)) {
      if (file.size > MAX_PROOF_BYTES) {
        notify('error', {
          title: 'File too large',
          description: `${file.name} must be 5 MB or smaller.`,
        })
        continue
      }
      next.push(file)
    }
    if (next.length > 0) onAddFiles(next)
  }

  return (
    <div className="space-y-3">
      <p className="text-sm font-medium text-slate-900">Payment proof</p>
      {savedAttachments.length > 0 ? (
        <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
          {savedAttachments.map((attachment, fileIndex) => (
            <li key={attachment.id}>
              <a
                href={attachment.fileUrl}
                target="_blank"
                rel="noreferrer"
                title="Open proof in a new tab"
                className="block aspect-square overflow-hidden rounded-2xl bg-canvas ring-1 ring-slate-200/70 transition hover:ring-2 hover:ring-brand-400"
              >
                <img
                  src={attachment.fileUrl}
                  alt={`Proof ${fileIndex + 1}`}
                  className="size-full object-cover"
                />
              </a>
            </li>
          ))}
        </ul>
      ) : null}

      {status === 'pending' ? (
        <>
          <label
            htmlFor={`installment-proof-${termKey}`}
            className="flex h-11 cursor-pointer items-center gap-3 rounded-full border border-dashed border-slate-300 bg-canvas px-4 text-sm font-medium text-slate-600 transition hover:border-brand-300 hover:bg-brand-50"
          >
            <ImagePlus className="size-4 shrink-0 text-brand-500" />
            <span className="flex-1 truncate">Add proof images</span>
            <input
              id={`installment-proof-${termKey}`}
              type="file"
              accept="image/*"
              multiple
              className="sr-only"
              onChange={(event) => {
                addProofFiles(event.target.files)
                event.target.value = ''
              }}
            />
          </label>
          {pending.length > 0 ? (
            <ul className="grid grid-cols-3 gap-2 sm:grid-cols-5">
              {pending.map((file, fileIndex) => (
                <li
                  key={`${file.name}-${file.size}-${file.lastModified}-${fileIndex}`}
                  className="relative overflow-hidden rounded-2xl bg-canvas"
                >
                  <div className="aspect-square bg-canvas">
                    {previewUrls[fileIndex] ? (
                      <img
                        src={previewUrls[fileIndex]}
                        alt={file.name}
                        className="size-full object-cover"
                      />
                    ) : null}
                  </div>
                  <button
                    type="button"
                    aria-label={`Remove ${file.name}`}
                    onClick={() => onRemoveFile(fileIndex)}
                    title={`Remove ${file.name}`}
                    className="absolute top-1.5 right-1.5 inline-flex size-6 items-center justify-center rounded-full bg-white/95 text-slate-500 shadow-sm hover:bg-rose-500 hover:text-white"
                  >
                    <X className="size-3" />
                  </button>
                  <p className="truncate px-1.5 py-1 text-[10px] text-slate-500">
                    {formatFileSize(file.size)}
                  </p>
                </li>
              ))}
            </ul>
          ) : null}
          <p className="text-xs text-slate-400">
            {pending.length > 0
              ? 'These images upload when you save the plan.'
              : 'Images up to 5 MB, while the installment is pending.'}
          </p>
        </>
      ) : (
        <p className="text-xs text-slate-400">
          Switch this installment back to pending to attach proof.
        </p>
      )}
    </div>
  )
}

export function PaymentCollectionSummary({
  plannedAmount,
  courseFee = 0,
  terms,
}: {
  plannedAmount: string
  courseFee?: number
  terms: StudentPaymentTermFormValues[]
}) {
  const summary = summarizeFormCollection(plannedAmount, terms)
  const scheduled = summary.approved + summary.pending
  const unscheduled = Math.max(0, summary.planned - scheduled)
  const overScheduled = Math.max(0, scheduled - summary.planned)
  const scale = Math.max(summary.planned, scheduled, 1)
  const approvedPct = (summary.approved / scale) * 100
  const pendingPct = (summary.pending / scale) * 100

  const message =
    courseFee <= 0
      ? 'Enter a course fee to see whether the schedule covers what is owed.'
      : summary.planned <= 0
        ? 'The discount and test fee credit cover the course fee. Nothing is left to collect.'
        : overScheduled > 0
          ? `This schedule is ${formatCurrencyAmount(overScheduled)} over the amount due.`
          : unscheduled > 0
            ? `${formatCurrencyAmount(unscheduled)} of the amount due is still not on the schedule.`
            : summary.remaining > 0
              ? `The schedule covers the amount due. ${formatCurrencyAmount(summary.remaining)} still needs approval.`
              : summary.remaining < 0
                ? `Approved installments are ${formatCurrencyAmount(Math.abs(summary.remaining))} over the amount due.`
                : 'Approved installments cover the amount due.'

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-end justify-between gap-2">
        <div>
          <p className="text-[11px] font-bold tracking-[0.14em] text-white/70 uppercase">
            Collected
          </p>
          <p className="mt-0.5 text-xl font-bold tabular-nums text-white">
            {formatCurrencyAmount(summary.approved)}
          </p>
        </div>
        <p className="rounded-full bg-white/15 px-2.5 py-1 text-xs font-semibold tabular-nums text-white">
          {summary.percent}% approved
        </p>
      </div>

      <div
        className="flex h-2.5 overflow-hidden rounded-full bg-white/15"
        role="img"
        aria-label={`${summary.percent}% of the plan is approved`}
      >
        <div
          className="h-full bg-emerald-400 transition-[width] duration-300"
          style={{ width: `${approvedPct}%` }}
        />
        <div
          className="h-full bg-brand-300 transition-[width] duration-300"
          style={{ width: `${pendingPct}%` }}
        />
      </div>

      <div className="grid grid-cols-3 gap-2">
        <LegendDot
          color="bg-emerald-400"
          label="Approved"
          value={formatCurrencyAmount(summary.approved)}
        />
        <LegendDot
          color="bg-brand-300"
          label="Pending"
          value={formatCurrencyAmount(summary.pending)}
        />
        <LegendDot
          color={overScheduled > 0 ? 'bg-rose-400' : 'bg-white/40'}
          label={overScheduled > 0 ? 'Over' : 'Unscheduled'}
          value={formatCurrencyAmount(
            overScheduled > 0 ? overScheduled : unscheduled,
          )}
        />
      </div>

      <p className="rounded-2xl bg-white/10 px-3 py-2.5 text-xs leading-relaxed text-white/85">
        {message}
      </p>
    </div>
  )
}

function LegendDot({
  color,
  label,
  value,
}: {
  color: string
  label: string
  value: string
}) {
  return (
    <div className="min-w-0">
      <p className="flex items-center gap-1.5 text-[10px] font-semibold tracking-wide text-white/65 uppercase">
        <span className={cn('size-2 rounded-full', color)} />
        {label}
      </p>
      <p className="mt-0.5 truncate text-xs font-semibold tabular-nums text-white">
        {value}
      </p>
    </div>
  )
}

export function Field({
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
    <div className="space-y-2">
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

export function PaymentProgress({
  paidAmount,
  fullAmount,
  compact = false,
  size = 'md',
}: {
  paidAmount: number
  fullAmount: number
  compact?: boolean
  size?: 'md' | 'lg'
}) {
  const pct =
    fullAmount > 0
      ? Math.min(Math.round((paidAmount / fullAmount) * 100), 100)
      : 0

  return (
    <div className="space-y-1.5">
      <div
        className={cn(
          'overflow-hidden rounded-full bg-slate-100',
          size === 'lg' ? 'h-2.5' : 'h-1.5',
        )}
      >
        <div
          className={cn(
            'h-full rounded-full transition-[width] duration-300',
            pct >= 100 ? 'bg-emerald-500' : 'bg-brand-500',
          )}
          style={{ width: `${pct}%` }}
        />
      </div>
      {compact ? null : (
        <p className="text-[11px] font-medium text-slate-400 tabular-nums">
          {pct}% collected
        </p>
      )}
    </div>
  )
}
