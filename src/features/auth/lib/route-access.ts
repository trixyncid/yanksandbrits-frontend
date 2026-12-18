import {
  hasAuthPermission,
  hasAuthRole,
  canManageRoles,
  canViewDigitalMarketingPerformance,
  canViewFinancePerformance,
  canViewMarketingPerformance,
  isStudentUser,
  isTutorUser,
  type AuthUser,
} from '../types/auth'
import { PERMISSION_MODULES, type PermissionModuleKey } from './permission-catalog'
import { pageDataPermissions, pageForPath } from './page-catalog'

export type RouteRequirement = {
  view?: string
  add?: string
  change?: string
  managerOnly?: boolean
}

type RoutePrefixRule = {
  prefix: string
  managerOnly?: boolean
}

// Pages are looked up in the page catalog; only the Roles page and the pay
// settings pages below are gated by role instead of a permission.
const ROUTE_PREFIX_RULES: RoutePrefixRule[] = [
  { prefix: '/staff-permissions', managerOnly: true },
]

const PUBLIC_PATHS = new Set(['/profile', '/notifications', '/forbidden'])

// Edit pages that open read-only; their Edit button checks the change permission itself.
const VIEW_FIRST_EDIT_PREFIXES = [
  '/prospective-students/',
  '/prediction-tests/',
  '/tutor-allocations/',
]

// Pay settings set by Finance and System Admin, whatever their page grants.
const PAY_SETTINGS_PATHS = ['/tm-fees']

function ruleForPath(pathname: string): RoutePrefixRule | null {
  const sorted = [...ROUTE_PREFIX_RULES].sort(
    (a, b) => b.prefix.length - a.prefix.length,
  )
  return sorted.find((rule) => pathname.startsWith(rule.prefix)) ?? null
}

export function resolveRouteRequirement(pathname: string): RouteRequirement | null {
  if (PUBLIC_PATHS.has(pathname)) {
    return null
  }

  const rule = ruleForPath(pathname)
  if (rule?.managerOnly) {
    return { managerOnly: true }
  }

  // Opening a page is its own permission; create / edit screens also need
  // the matching data permission.
  const page = pageForPath(pathname)
  if (!page) {
    return null
  }
  const data = pageDataPermissions(page)
  if (data && pathname.endsWith('/new')) {
    return { view: page.openPermission, add: data.add }
  }
  if (
    data &&
    pathname.includes('/edit') &&
    !VIEW_FIRST_EDIT_PREFIXES.some((prefix) => pathname.startsWith(prefix))
  ) {
    return { view: page.openPermission, change: data.change }
  }
  return { view: page.openPermission }
}

export function canAccessRoute(
  user:
    | Pick<
        AuthUser,
        'permissions' | 'is_superuser' | 'roles' | 'is_marketing' | 'is_tutor' | 'is_student'
      >
    | null
    | undefined,
  pathname: string,
): boolean {
  if (!user) {
    return false
  }

  // Students only get their portal and their inbox; staff pages call staff APIs.
  const studentPage = pathname === '/student' || pathname.startsWith('/notifications')
  if (isStudentUser(user)) {
    return studentPage
  }
  if (pathname === '/student') {
    return false
  }

  // Personal tutor dashboard — tutors only (superusers can preview).
  if (
    pathname === '/tutor-dashboard' ||
    pathname.startsWith('/tutor-dashboard/')
  ) {
    return Boolean(user.is_superuser) || isTutorUser(user)
  }

  // Tutors see their own schedule (tutor portal data) without a page grant.
  if (pathname === '/full-schedule' && isTutorUser(user)) {
    return true
  }

  // Personal finance dashboard — finance role only (superusers can preview).
  if (
    pathname === '/finance-dashboard' ||
    pathname.startsWith('/finance-dashboard/')
  ) {
    return Boolean(user.is_superuser) || canViewFinancePerformance(user)
  }

  // Personal digital marketing dashboard — digital marketing role only
  // (superusers can preview).
  if (
    pathname === '/digital-marketing-dashboard' ||
    pathname.startsWith('/digital-marketing-dashboard/')
  ) {
    return (
      Boolean(user.is_superuser) || canViewDigitalMarketingPerformance(user)
    )
  }

  // Counsellor's own students' schedule — Education Counsellor only.
  if (
    pathname === '/student-schedule' ||
    pathname.startsWith('/student-schedule/')
  ) {
    return canViewMarketingPerformance(user)
  }

  // Personal marketing dashboard — Education Counsellor only (not CRO).
  if (
    pathname === '/marketing-dashboard' ||
    pathname.startsWith('/marketing-dashboard/')
  ) {
    return canViewMarketingPerformance(user)
  }

  if (user.is_superuser) {
    return true
  }

  // The Paid Leave list is for approving; everyone else requests leave on /profile.
  if (pathname === '/paid-leaves' || pathname.startsWith('/paid-leaves/')) {
    return hasAuthRole(user, 'branch-manager') || hasAuthRole(user, 'manager')
  }

  if (
    PAY_SETTINGS_PATHS.some(
      (path) => pathname === path || pathname.startsWith(`${path}/`),
    )
  ) {
    return hasAuthRole(user, 'finance') || hasAuthRole(user, 'systemadmin')
  }

  if (
    pathname.startsWith('/student-groups') &&
    hasAuthRole(user, 'academic-leader') &&
    !hasAuthRole(user, 'systemadmin') &&
    !hasAuthRole(user, 'branch-manager') &&
    !hasAuthRole(user, 'manager')
  ) {
    return false
  }

  if (
    pathname.startsWith('/student-groups') &&
    (hasAuthRole(user, 'education-counsellor') ||
      hasAuthRole(user, 'marketing')) &&
    !hasAuthRole(user, 'academic-leader')
  ) {
    return true
  }

  const requirement = resolveRouteRequirement(pathname)
  if (!requirement) {
    return true
  }

  if (requirement.managerOnly) {
    return canManageRoles(user)
  }

  if (requirement.view && !hasAuthPermission(user, requirement.view)) {
    return false
  }
  if (requirement.add && !hasAuthPermission(user, requirement.add)) {
    return false
  }
  if (requirement.change && !hasAuthPermission(user, requirement.change)) {
    return false
  }
  return true
}

export function canViewModule(
  user: Pick<AuthUser, 'permissions' | 'is_superuser' | 'roles'> | null | undefined,
  module: PermissionModuleKey,
): boolean {
  return hasAuthPermission(user, PERMISSION_MODULES[module].view)
}

export function canAddModule(
  user: Pick<AuthUser, 'permissions' | 'is_superuser' | 'roles'> | null | undefined,
  module: PermissionModuleKey,
): boolean {
  return hasAuthPermission(user, PERMISSION_MODULES[module].add)
}

export function canChangeModule(
  user: Pick<AuthUser, 'permissions' | 'is_superuser' | 'roles'> | null | undefined,
  module: PermissionModuleKey,
): boolean {
  return hasAuthPermission(user, PERMISSION_MODULES[module].change)
}

export function canDeleteModule(
  user: Pick<AuthUser, 'permissions' | 'is_superuser' | 'roles'> | null | undefined,
  module: PermissionModuleKey,
): boolean {
  return hasAuthPermission(user, PERMISSION_MODULES[module].delete)
}

export function getDefaultStaffPath(
  user: Pick<
    AuthUser,
    'permissions' | 'is_superuser' | 'roles' | 'is_marketing' | 'is_tutor' | 'is_student'
  > | null | undefined,
): string {
  if (isStudentUser(user)) {
    return '/student'
  }
  const candidates = [
    '/tutor-dashboard',
    '/marketing-dashboard',
    '/finance-dashboard',
    '/digital-marketing-dashboard',
    '/dashboard',
    '/prospective-students',
    '/prediction-tests',
    '/students',
    '/student-groups',
    '/student-payments',
    '/full-schedule',
    '/programs',
    '/classrooms',
    '/tutor-allocations',
    '/users',
    '/paid-leaves',
    '/branches',
    '/institutions',
    '/occupations',
    '/resources',
    '/bookkeeping',
    '/profile',
  ]

  const match = candidates.find((path) => {
    // Don't land system admins / superusers on personal performance homes.
    if (path === '/tutor-dashboard' && !isTutorUser(user)) return false
    if (path === '/marketing-dashboard' && !canViewMarketingPerformance(user)) {
      return false
    }
    if (path === '/finance-dashboard' && !canViewFinancePerformance(user)) {
      return false
    }
    if (
      path === '/digital-marketing-dashboard' &&
      !canViewDigitalMarketingPerformance(user)
    ) {
      return false
    }
    return canAccessRoute(user, path)
  })
  return match ?? '/profile'
}
