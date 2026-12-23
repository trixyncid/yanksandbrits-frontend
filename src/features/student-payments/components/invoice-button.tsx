import { Download, ExternalLink, FileText, Loader2 } from 'lucide-react'
import { useEffect, useState } from 'react'

import { getApiErrorMessage } from '../../../shared/api/errors'
import { Button } from '../../../shared/components/ui/button'
import { buttonVariants } from '../../../shared/components/ui/button-variants'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../../shared/components/ui/dialog'
import { Can } from '../../auth/components/can'
import {
  fetchStudentPaymentInvoice,
  saveStudentPaymentInvoice,
} from '../api/student-payments-api'

/** Opens a preview of the plan's PDF invoice. ``pill`` sits in the dark page header; ``icon`` in table rows. */
export function InvoiceButton({
  paymentId,
  personName,
  variant = 'icon',
}: {
  paymentId: string
  personName: string
  variant?: 'icon' | 'pill'
}) {
  const [open, setOpen] = useState(false)
  const label = `View invoice for ${personName}`

  return (
    <Can module="studentPayments" action="view">
      {variant === 'pill' ? (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={label}
          className="inline-flex h-9 items-center gap-1.5 rounded-full bg-white px-3.5 text-xs font-semibold text-ink transition hover:bg-ink hover:text-white"
        >
          <FileText className="size-3.5" aria-hidden />
          Invoice
        </button>
      ) : (
        <button
          type="button"
          onClick={() => setOpen(true)}
          aria-label={label}
          title="View invoice"
          className="inline-flex size-9 items-center justify-center rounded-full bg-canvas text-ink transition hover:bg-ink hover:text-white"
        >
          <FileText className="size-3.5" aria-hidden />
        </button>
      )}
      <Dialog open={open} onOpenChange={setOpen}>
        {open ? (
          <InvoicePreview paymentId={paymentId} personName={personName} />
        ) : null}
      </Dialog>
    </Can>
  )
}

type Preview =
  | { state: 'loading' }
  | { state: 'ready'; blob: Blob; url: string }
  | { state: 'error'; message: string }

/** Mounted only while the dialog is open, so each opening shows the plan as it is now. */
function InvoicePreview({
  paymentId,
  personName,
}: {
  paymentId: string
  personName: string
}) {
  const [preview, setPreview] = useState<Preview>({ state: 'loading' })
  const [attempt, setAttempt] = useState(0)

  useEffect(() => {
    let url = ''
    let cancelled = false
    fetchStudentPaymentInvoice(paymentId)
      .then((blob) => {
        if (cancelled) return
        url = URL.createObjectURL(blob)
        setPreview({ state: 'ready', blob, url })
      })
      .catch((error) => {
        if (!cancelled) setPreview({ state: 'error', message: getApiErrorMessage(error) })
      })
    return () => {
      cancelled = true
      if (url) URL.revokeObjectURL(url)
    }
  }, [paymentId, attempt])

  return (
    <DialogContent className="flex h-[min(92vh,960px)] max-w-4xl flex-col gap-4 p-5 sm:p-6">
      <DialogHeader>
        <DialogTitle>Invoice</DialogTitle>
        <DialogDescription>{personName}</DialogDescription>
      </DialogHeader>

      <div className="min-h-0 flex-1 overflow-hidden rounded-2xl bg-canvas ring-1 ring-slate-200/80">
        {preview.state === 'ready' ? (
          <iframe
            src={`${preview.url}#toolbar=0&navpanes=0&view=FitH`}
            title={`Invoice for ${personName}`}
            className="size-full bg-white"
          />
        ) : preview.state === 'loading' ? (
          <div className="flex size-full flex-col items-center justify-center gap-3 text-sm text-slate-500">
            <Loader2 className="size-5 animate-spin" aria-hidden />
            Preparing the invoice…
          </div>
        ) : (
          <div
            role="alert"
            className="flex size-full flex-col items-center justify-center gap-3 px-6 text-center"
          >
            <p className="text-sm font-semibold text-ink">The invoice couldn't be created</p>
            <p className="max-w-sm text-sm text-slate-500">{preview.message}</p>
            <Button
              variant="soft"
              size="sm"
              onClick={() => {
                setPreview({ state: 'loading' })
                setAttempt((count) => count + 1)
              }}
            >
              Try again
            </Button>
          </div>
        )}
      </div>

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:items-center sm:justify-end">
        {preview.state === 'ready' ? (
          <>
            <a
              href={preview.url}
              target="_blank"
              rel="noopener"
              className={buttonVariants({ variant: 'ghost', size: 'sm' })}
            >
              <ExternalLink className="size-4" aria-hidden />
              Open in new tab
            </a>
            <Button
              size="sm"
              onClick={() => void saveStudentPaymentInvoice(preview.blob, personName)}
            >
              <Download className="size-4" aria-hidden />
              Download PDF
            </Button>
          </>
        ) : (
          <Button size="sm" disabled>
            <Download className="size-4" aria-hidden />
            Download PDF
          </Button>
        )}
      </div>
    </DialogContent>
  )
}
