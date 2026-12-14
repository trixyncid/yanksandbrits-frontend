import { Link, useNavigate } from '@tanstack/react-router'
import { Bell, LogOut } from 'lucide-react'
import type { ReactNode } from 'react'

import ybLogo from '../../../assets/branding/yb-logo.svg'
import { SupportedBy } from '../../../shared/components/branding/supported-by'
import { AdminShell } from '../../admin/components/admin-shell'
import { useLogoutConfirm } from '../../auth/hooks/use-logout-confirm'
import { useAuthStore } from '../../auth/store/auth-store'
import { isStudentUser } from '../../auth/types/auth'
import { useUnreadCountQuery } from '../../notifications/api/use-notifications'

const iconButton =
  'relative inline-flex size-11 items-center justify-center rounded-full bg-white text-ink transition hover:bg-brand-50 hover:text-brand-600 focus-visible:ring-2 focus-visible:ring-ink/20 focus-visible:outline-none'

/** Students get a plain header instead of the staff sidebar. */
export function StudentShell({ children }: { children: ReactNode }) {
  const navigate = useNavigate()
  const { requestLogout, logoutDialog } = useLogoutConfirm()
  const unreadCount = useUnreadCountQuery().data ?? 0

  return (
    <div className="min-h-screen bg-canvas text-ink">
      <header className="mx-auto flex max-w-5xl items-center justify-between gap-3 px-4 pt-4 sm:px-6">
        <Link to="/student" aria-label="Home">
          <img src={ybLogo} alt="Yanks and Brits" className="h-10 w-auto object-contain sm:h-11" />
        </Link>
        <div className="flex items-center gap-2">
          <button
            type="button"
            aria-label={unreadCount > 0 ? `Notifications, ${unreadCount} unread` : 'Notifications'}
            title="Notifications"
            onClick={() => void navigate({ to: '/notifications' })}
            className={iconButton}
          >
            <Bell className="size-[1.1rem]" strokeWidth={1.9} />
            {unreadCount > 0 ? (
              <span className="absolute top-0.5 right-0.5 flex h-4 min-w-4 items-center justify-center rounded-full bg-ink px-1 text-[9px] font-bold text-white ring-2 ring-white">
                {unreadCount > 9 ? '9+' : unreadCount}
              </span>
            ) : null}
          </button>
          <button type="button" aria-label="Sign out" title="Sign out" onClick={requestLogout} className={iconButton}>
            <LogOut className="size-[1.1rem]" strokeWidth={1.9} />
          </button>
        </div>
      </header>
      <main className="mx-auto max-w-5xl px-4 py-5 sm:px-6">{children}</main>
      <footer className="flex justify-center px-4 pb-5">
        <SupportedBy />
      </footer>
      {logoutDialog}
    </div>
  )
}

/** Pages both audiences open (the inbox) pick the right frame for who is signed in. */
export function RoleShell({ children, mainClassName }: { children: ReactNode; mainClassName?: string }) {
  const isStudent = isStudentUser(useAuthStore((state) => state.user))
  return isStudent ? (
    <StudentShell>{children}</StudentShell>
  ) : (
    <AdminShell mainClassName={mainClassName}>{children}</AdminShell>
  )
}
