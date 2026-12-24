import { cn } from '../../lib/cn'

export type ListTab = { value: string; label: string; count?: number | null }

/** Pill tabs that split a list into stages or queues, each with its count. */
export function ListTabs({
  tabs,
  value,
  onChange,
  ariaLabel,
}: {
  tabs: ListTab[]
  value: string
  onChange: (value: string) => void
  ariaLabel: string
}) {
  return (
    <div
      role="tablist"
      aria-label={ariaLabel}
      className="inline-flex max-w-full gap-1 overflow-x-auto rounded-full bg-canvas p-1"
    >
      {tabs.map((tab) => {
        const selected = value === tab.value
        return (
          <button
            key={tab.value || 'all'}
            type="button"
            role="tab"
            aria-selected={selected}
            onClick={() => onChange(tab.value)}
            className={cn(
              'inline-flex h-10 shrink-0 sm:h-8 items-center gap-1.5 rounded-full px-3 text-sm font-semibold whitespace-nowrap transition',
              selected ? 'bg-ink text-white shadow-sm' : 'text-slate-500 hover:bg-white hover:text-ink',
            )}
          >
            {tab.label}
            {tab.count != null ? (
              <span
                className={cn(
                  'rounded-full px-1.5 text-[11px] tabular-nums',
                  selected ? 'bg-white/20 text-white' : 'bg-white text-slate-500',
                )}
              >
                {tab.count}
              </span>
            ) : null}
          </button>
        )
      })}
    </div>
  )
}
