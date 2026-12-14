import { ShieldCheck } from 'lucide-react'

export function AdminAccessBadge() {
  return (
    <div className="hidden shrink-0 items-center gap-2 rounded-full whitespace-nowrap sm:inline-flex bg-white/15 px-3 py-1 text-[11px] font-bold tracking-[0.14em] text-white uppercase backdrop-blur-md">
      <ShieldCheck className="size-3.5" />
      Staff &amp; student portal
    </div>
  )
}
