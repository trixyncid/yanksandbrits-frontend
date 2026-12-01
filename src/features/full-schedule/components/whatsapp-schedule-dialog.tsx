import { useQuery } from '@tanstack/react-query'
import { format } from 'date-fns'
import { Check, Copy, MessageCircle, Send } from 'lucide-react'
import { useMemo, useState } from 'react'

import { EmptyState, ListErrorState } from '../../../shared/components/page'
import { Button } from '../../../shared/components/ui/button'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
} from '../../../shared/components/ui/dialog'
import { notify } from '../../../shared/lib/notify'
import { useAuthUser } from '../../auth/hooks/use-permissions'
import { scheduleQueryKeys } from '../../schedules/api/schedule-query-keys'
import { fetchAllBranchesDaySchedule } from '../../schedules/api/schedules-api'
import {
  buildTutorScheduleMessages,
  whatsappShareUrl,
} from '../lib/whatsapp-schedule-message'

/** Ready-to-send WhatsApp messages telling each tutor their classes for the day. */
export function WhatsappScheduleButton({ selectedDate }: { selectedDate: Date }) {
  const [open, setOpen] = useState(false)
  return (
    <>
      <Button variant="secondary" className="h-11 px-4" onClick={() => setOpen(true)}>
        <MessageCircle className="size-4" aria-hidden />
        WhatsApp tutors
      </Button>
      {open ? (
        <WhatsappScheduleDialog selectedDate={selectedDate} onClose={() => setOpen(false)} />
      ) : null}
    </>
  )
}

function WhatsappScheduleDialog({
  selectedDate,
  onClose,
}: {
  selectedDate: Date
  onClose: () => void
}) {
  const user = useAuthUser()
  const dateKey = format(selectedDate, 'yyyy-MM-dd')
  // Every branch: a tutor's message should list all their classes that day.
  const query = useQuery({
    queryKey: scheduleQueryKeys.day({ date: dateKey, branchId: 'all' }),
    queryFn: () => fetchAllBranchesDaySchedule(dateKey),
  })
  const messages = useMemo(
    () =>
      buildTutorScheduleMessages(
        query.data ?? [],
        selectedDate,
        user?.full_name?.trim() || 'Yanks and Brits team',
      ),
    [query.data, selectedDate, user?.full_name],
  )
  const [copiedId, setCopiedId] = useState<string | null>(null)

  async function copy(tutorId: string, text: string) {
    try {
      await navigator.clipboard.writeText(text)
      setCopiedId(tutorId)
    } catch {
      notify('error', {
        title: 'Unable to copy',
        description: 'Your browser blocked copying. Select the message and copy it by hand.',
      })
    }
  }

  return (
    <Dialog open onOpenChange={(next) => (next ? null : onClose())}>
      <DialogContent className="flex max-h-[90vh] max-w-2xl flex-col">
        <DialogHeader>
          <DialogTitle>WhatsApp tutors</DialogTitle>
          <DialogDescription>
            A message for each tutor teaching on {format(selectedDate, 'EEEE, d MMMM')}.
            Open in WhatsApp goes straight to the tutor&apos;s chat, or copy the message.
          </DialogDescription>
        </DialogHeader>

        <div className="-mx-1 mt-4 min-h-0 flex-1 space-y-3 overflow-y-auto px-1">
          {query.isLoading ? (
            <div className="h-48 animate-pulse rounded-3xl bg-canvas" aria-busy="true" />
          ) : query.isError ? (
            <ListErrorState
              title="Unable to load the schedule"
              description="Please try again."
              onRetry={() => void query.refetch()}
            />
          ) : messages.length === 0 ? (
            <EmptyState
              icon={MessageCircle}
              title="No classes to announce"
              description="No tutor is teaching on this day. Pick another day first."
              className="bg-canvas"
            />
          ) : (
            messages.map((message) => (
              <article key={message.tutorId} className="rounded-3xl bg-canvas p-4">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="min-w-0">
                    <p className="font-bold text-ink">
                      {message.tutorName}
                      <span className="ml-2 text-sm font-normal text-slate-500">
                        {message.sessionCount} class{message.sessionCount === 1 ? '' : 'es'}
                      </span>
                    </p>
                    <p
                      className={
                        message.tutorPhone ? 'text-sm text-slate-600' : 'text-sm text-amber-800'
                      }
                    >
                      {message.tutorPhone ??
                        'No mobile number on their profile: WhatsApp will ask you to pick the chat.'}
                    </p>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="soft"
                      size="sm"
                      className="bg-white"
                      onClick={() => void copy(message.tutorId, message.text)}
                    >
                      {copiedId === message.tutorId ? (
                        <Check className="size-4" aria-hidden />
                      ) : (
                        <Copy className="size-4" aria-hidden />
                      )}
                      {copiedId === message.tutorId ? 'Copied' : 'Copy'}
                    </Button>
                    <a
                      href={whatsappShareUrl(message.text, message.tutorPhone)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex h-9 items-center gap-1.5 rounded-full bg-[#1F8F4E] px-4 text-sm whitespace-nowrap font-semibold text-white transition hover:bg-[#18733E] focus-visible:ring-2 focus-visible:ring-[#1F8F4E]/40 focus-visible:outline-none"
                    >
                      <Send className="size-4" aria-hidden />
                      Open in WhatsApp
                    </a>
                  </div>
                </div>
                <pre className="mt-3 rounded-2xl bg-white p-3 font-sans text-sm leading-relaxed whitespace-pre-wrap text-slate-700">
                  {message.text}
                </pre>
              </article>
            ))
          )}
        </div>
      </DialogContent>
    </Dialog>
  )
}
