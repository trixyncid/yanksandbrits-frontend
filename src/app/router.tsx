import {
  Outlet,
  createRootRoute,
  createRoute,
  createRouter,
  lazyRouteComponent,
  notFound,
  redirect,
} from '@tanstack/react-router'

import { useAuthStore } from '../features/auth/store/auth-store'
import { canAccessRoute, getDefaultStaffPath } from '../features/auth/lib/route-access'
import { RootLayout } from './root-layout'
import { AppLoadingScreen } from './ui/app-loading-screen'
import { RouteErrorScreen } from './ui/route-error-screen'

const rootRoute = createRootRoute({
  component: RootLayout,
  pendingComponent: AppLoadingScreen,
  errorComponent: RouteErrorScreen,
  notFoundComponent: lazyRouteComponent(
    () => import('../features/not-found/pages/not-found-page'),
  ),
  beforeLoad: async () => {
    await useAuthStore.getState().hydrate()
  },
})

const indexRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/',
  beforeLoad: async () => {
    await useAuthStore.getState().hydrate()
    if (useAuthStore.getState().isAuthenticated) {
      const user = useAuthStore.getState().user
      throw redirect({ to: getDefaultStaffPath(user) })
    }
    throw redirect({ to: '/login' })
  },
})

const loginRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/login',
  beforeLoad: async () => {
    await useAuthStore.getState().hydrate()
    if (useAuthStore.getState().isAuthenticated) {
      const user = useAuthStore.getState().user
      throw redirect({ to: getDefaultStaffPath(user) })
    }
  },
  component: lazyRouteComponent(() => import('../features/auth/pages/login-page')),
})

const forgotPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/forgot-password',
  component: lazyRouteComponent(
    () => import('../features/auth/pages/forgot-password-page'),
  ),
})

const createPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/create-password',
  component: lazyRouteComponent(
    () => import('../features/auth/pages/forgot-password-page'),
    'CreatePasswordPage',
  ),
})

const resetPasswordRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/reset-password/$uid/$token',
  component: lazyRouteComponent(
    () => import('../features/auth/pages/reset-password-page'),
  ),
})

const authenticatedRoute = createRoute({
  getParentRoute: () => rootRoute,
  id: 'authenticated',
  component: Outlet,
  beforeLoad: async ({ location }) => {
    await useAuthStore.getState().hydrate()
    if (!useAuthStore.getState().isAuthenticated) {
      throw redirect({ to: '/login' })
    }

    const user = useAuthStore.getState().user
    const pathname = location.pathname

    if (!canAccessRoute(user, pathname)) {
      const fallback = getDefaultStaffPath(user)
      throw redirect({ to: fallback === pathname ? '/forbidden' : fallback })
    }
  },
})

const studentDashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student',
  component: lazyRouteComponent(
    () => import('../features/student-portal/pages/student-dashboard-page'),
  ),
})

const dashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/dashboard',
  component: lazyRouteComponent(
    () => import('../features/admin/pages/dashboard-page'),
  ),
})

const marketingDashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/marketing-dashboard',
  component: lazyRouteComponent(
    () =>
      import(
        '../features/marketing-dashboard/pages/marketing-dashboard-page'
      ),
  ),
})

const tutorDashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutor-dashboard',
  component: lazyRouteComponent(
    () =>
      import('../features/tutor-dashboard/pages/tutor-dashboard-page'),
  ),
})

const studentScheduleRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student-schedule',
  validateSearch: (search: Record<string, unknown>) => ({
    range: search.range === 'past' ? ('past' as const) : undefined,
    student:
      typeof search.student === 'string' && search.student ? search.student : undefined,
    program:
      typeof search.program === 'string' && search.program ? search.program : undefined,
  }),
  component: lazyRouteComponent(
    () => import('../features/student-schedule/pages/student-schedule-page'),
  ),
})

const financeDashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/finance-dashboard',
  component: lazyRouteComponent(
    () =>
      import('../features/finance-dashboard/pages/finance-dashboard-page'),
  ),
})

const digitalMarketingDashboardRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/digital-marketing-dashboard',
  component: lazyRouteComponent(
    () =>
      import('../features/digital-marketing-dashboard/pages/digital-marketing-dashboard-page'),
  ),
})

const studentsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/students',
  component: lazyRouteComponent(
    () => import('../features/students/pages/student-list-page'),
  ),
})

const studentCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/students/new',
  validateSearch: (search: Record<string, unknown>) => ({
    prospectiveStudentId:
      typeof search.prospectiveStudentId === 'string' &&
      search.prospectiveStudentId.trim()
        ? search.prospectiveStudentId.trim()
        : undefined,
  }),
  component: lazyRouteComponent(
    () => import('../features/students/pages/student-create-page'),
  ),
})

const studentDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/students/$studentId',
  component: lazyRouteComponent(
    () => import('../features/students/pages/student-detail-page'),
  ),
})

const studentEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/students/$studentId/edit',
  component: lazyRouteComponent(
    () => import('../features/students/pages/student-edit-page'),
  ),
})

const studentGroupsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student-groups',
  component: lazyRouteComponent(
    () =>
      import('../features/student-groups/pages/student-group-list-page'),
  ),
})

const studentGroupCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student-groups/new',
  component: lazyRouteComponent(
    () =>
      import('../features/student-groups/pages/student-group-create-page'),
  ),
})

const studentGroupEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student-groups/$groupId/edit',
  component: lazyRouteComponent(
    () =>
      import('../features/student-groups/pages/student-group-edit-page'),
  ),
})

const studentPaymentsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student-payments',
  component: lazyRouteComponent(
    () =>
      import('../features/student-payments/pages/student-payment-list-page'),
  ),
})

const studentPaymentCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student-payments/new',
  // Both optional: a payment starts from either a student or a prospect.
  validateSearch: (
    search: Record<string, unknown>,
  ): { studentId?: string; prospectiveStudentId?: string } => ({
    studentId:
      typeof search.studentId === 'string' && search.studentId.trim()
        ? search.studentId.trim()
        : undefined,
    prospectiveStudentId:
      typeof search.prospectiveStudentId === 'string' &&
      search.prospectiveStudentId.trim()
        ? search.prospectiveStudentId.trim()
        : undefined,
  }),
  component: lazyRouteComponent(
    () =>
      import('../features/student-payments/pages/student-payment-create-page'),
  ),
})

const studentPaymentEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student-payments/$paymentId/edit',
  component: lazyRouteComponent(
    () =>
      import('../features/student-payments/pages/student-payment-edit-page'),
  ),
})

const newStudentsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/prospective-students',
  component: lazyRouteComponent(
    () => import('../features/prospective-students/pages/prospective-student-list-page'),
  ),
})

const newStudentCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/prospective-students/new',
  component: lazyRouteComponent(
    () => import('../features/prospective-students/pages/prospective-student-create-page'),
  ),
})

const newStudentEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/prospective-students/$prospectiveStudentId/edit',
  component: lazyRouteComponent(
    () => import('../features/prospective-students/pages/prospective-student-edit-page'),
  ),
})

const predictionTestsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/prediction-tests',
  component: lazyRouteComponent(
    () =>
      import('../features/prediction-tests/pages/prediction-test-list-page'),
  ),
})

const predictionTestCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/prediction-tests/new',
  // Optional: opened from a lead (studentId) or from an enrolled student's
  // Pre, Mid & Final tests (enrolledStudentId), the student and branch are picked already.
  validateSearch: (
    search: Record<string, unknown>,
  ): { studentId?: string; enrolledStudentId?: string; branchId?: string } => ({
    enrolledStudentId:
      typeof search.enrolledStudentId === 'string' && search.enrolledStudentId.trim()
        ? search.enrolledStudentId.trim()
        : undefined,
    studentId:
      typeof search.studentId === 'string' && search.studentId.trim()
        ? search.studentId.trim()
        : undefined,
    branchId:
      typeof search.branchId === 'string' && search.branchId.trim()
        ? search.branchId.trim()
        : undefined,
  }),
  component: lazyRouteComponent(
    () =>
      import('../features/prediction-tests/pages/prediction-test-create-page'),
  ),
})

const predictionTestEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/prediction-tests/$testId/edit',
  component: lazyRouteComponent(
    () =>
      import('../features/prediction-tests/pages/prediction-test-edit-page'),
  ),
})

const programsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/programs',
  component: lazyRouteComponent(
    () => import('../features/programs/pages/program-list-page'),
  ),
})

const programCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/programs/new',
  component: lazyRouteComponent(
    () => import('../features/programs/pages/program-create-page'),
  ),
})

const programEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/programs/$programId/edit',
  component: lazyRouteComponent(
    () => import('../features/programs/pages/program-edit-page'),
  ),
})

const classroomsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/classrooms',
  component: lazyRouteComponent(
    () => import('../features/classrooms/pages/classroom-list-page'),
  ),
})

const classroomCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/classrooms/new',
  component: lazyRouteComponent(
    () => import('../features/classrooms/pages/classroom-create-page'),
  ),
})

const classroomEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/classrooms/$classroomId/edit',
  component: lazyRouteComponent(
    () => import('../features/classrooms/pages/classroom-edit-page'),
  ),
})

const tutorAllocationsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutor-allocations',
  component: lazyRouteComponent(
    () => import('../features/tutor-allocations/pages/tutor-allocation-list-page'),
  ),
})

const tutorAllocationCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutor-allocations/new',
  // Optional: "Place in a class" from a lead or student seats that student first;
  // "Open class" from a payment plan also brings the plan and its program.
  validateSearch: (
    search: Record<string, unknown>,
  ): { studentId?: string; paymentId?: string; program?: string } => ({
    studentId:
      (typeof search.studentId === 'string' || typeof search.studentId === 'number') &&
      String(search.studentId).trim()
        ? String(search.studentId).trim()
        : undefined,
    paymentId:
      (typeof search.paymentId === 'string' || typeof search.paymentId === 'number') &&
      String(search.paymentId).trim()
        ? String(search.paymentId).trim()
        : undefined,
    program:
      (typeof search.program === 'string' || typeof search.program === 'number') &&
      String(search.program).trim()
        ? String(search.program).trim()
        : undefined,
  }),
  component: lazyRouteComponent(
    () => import('../features/tutor-allocations/pages/tutor-allocation-create-page'),
  ),
})

const tutorAllocationEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutor-allocations/$allocationId/edit',
  component: lazyRouteComponent(
    () => import('../features/tutor-allocations/pages/tutor-allocation-edit-page'),
  ),
})

const fullScheduleRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/full-schedule',
  component: lazyRouteComponent(
    () => import('../features/full-schedule/pages/full-schedule-page'),
  ),
})

const staffRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/users',
  component: lazyRouteComponent(
    () => import('../features/staff/pages/staff-list-page'),
  ),
})

const staffCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/users/new',
  component: lazyRouteComponent(
    () => import('../features/staff/pages/staff-create-page'),
  ),
})

const staffDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/users/$userId',
  component: lazyRouteComponent(
    () => import('../features/staff/pages/staff-detail-page'),
  ),
})

const staffEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/users/$userId/edit',
  component: lazyRouteComponent(
    () => import('../features/staff/pages/staff-edit-page'),
  ),
})

const tutorsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutors',
  component: lazyRouteComponent(
    () => import('../features/tutors/pages/tutor-list-page'),
  ),
})

const tutorCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutors/new',
  component: lazyRouteComponent(
    () => import('../features/tutors/pages/tutor-create-page'),
  ),
})

const tutorDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutors/$tutorId',
  component: lazyRouteComponent(
    () => import('../features/tutors/pages/tutor-detail-page'),
  ),
})

const tutorEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutors/$tutorId/edit',
  component: lazyRouteComponent(
    () => import('../features/tutors/pages/tutor-edit-page'),
  ),
})

const marketingsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/marketings',
  component: lazyRouteComponent(
    () => import('../features/marketings/pages/marketing-list-page'),
  ),
})

const marketingCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/marketings/new',
  component: lazyRouteComponent(
    () => import('../features/marketings/pages/marketing-create-page'),
  ),
})

const marketingDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/marketings/$marketingId',
  component: lazyRouteComponent(
    () => import('../features/marketings/pages/marketing-detail-page'),
  ),
})

const marketingEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/marketings/$marketingId/edit',
  component: lazyRouteComponent(
    () => import('../features/marketings/pages/marketing-edit-page'),
  ),
})

const staffPermissionsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/staff-permissions',
  component: lazyRouteComponent(
    () =>
      import(
        '../features/staff-permissions/pages/staff-permission-list-page'
      ),
  ),
})

const staffPermissionCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/staff-permissions/new',
  component: lazyRouteComponent(
    () =>
      import(
        '../features/staff-permissions/pages/staff-permission-create-page'
      ),
  ),
})

const staffPermissionEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/staff-permissions/$groupId/edit',
  component: lazyRouteComponent(
    () =>
      import(
        '../features/staff-permissions/pages/staff-permission-edit-page'
      ),
  ),
})

const paidLeavesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/paid-leaves',
  component: lazyRouteComponent(
    () => import('../features/paid-leaves/pages/paid-leave-list-page'),
  ),
})

const paidLeaveCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/paid-leaves/new',
  validateSearch: (search: Record<string, unknown>) => ({
    userId:
      typeof search.userId === 'string' && search.userId.trim()
        ? search.userId.trim()
        : undefined,
  }),
  component: lazyRouteComponent(
    () => import('../features/paid-leaves/pages/paid-leave-create-page'),
  ),
})

const paidLeaveEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/paid-leaves/$leaveId/edit',
  component: lazyRouteComponent(
    () => import('../features/paid-leaves/pages/paid-leave-edit-page'),
  ),
})

const branchesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/branches',
  component: lazyRouteComponent(
    () => import('../features/branches/pages/branch-list-page'),
  ),
})

const branchCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/branches/new',
  component: lazyRouteComponent(
    () => import('../features/branches/pages/branch-create-page'),
  ),
})

const branchEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/branches/$branchId/edit',
  component: lazyRouteComponent(
    () => import('../features/branches/pages/branch-edit-page'),
  ),
})

const institutionsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/institutions',
  component: lazyRouteComponent(
    () => import('../features/lookups/pages/institution-list-page'),
  ),
})

const occupationsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/occupations',
  component: lazyRouteComponent(
    () => import('../features/lookups/pages/occupation-list-page'),
  ),
})

const resourcesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/resources',
  component: lazyRouteComponent(
    () => import('../features/lookups/pages/resource-list-page'),
  ),
})

const studentReportRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/student-report',
  component: lazyRouteComponent(
    () => import('../features/student-report/pages/student-report-page'),
  ),
})

const bookkeepingRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/bookkeeping',
  component: lazyRouteComponent(
    () => import('../features/bookkeeping/pages/bookkeeping-list-page'),
  ),
})

const bookkeepingCreateRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/bookkeeping/new',
  component: lazyRouteComponent(
    () => import('../features/bookkeeping/pages/bookkeeping-create-page'),
  ),
})

const bookkeepingDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/bookkeeping/$bookkeepingId',
  component: lazyRouteComponent(
    () => import('../features/bookkeeping/pages/bookkeeping-detail-page'),
  ),
})

const bookkeepingEditRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/bookkeeping/$bookkeepingId/edit',
  component: lazyRouteComponent(
    () => import('../features/bookkeeping/pages/bookkeeping-edit-page'),
  ),
})

const tutorReportRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutor-report',
  component: lazyRouteComponent(
    () => import('../features/tutor-report/pages/tutor-report-list-page'),
  ),
})

const tutorSalaryBonusRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tutor-salary-bonus',
  component: lazyRouteComponent(
    () =>
      import('../features/tutor-salary-bonus/pages/tutor-salary-bonus-page'),
  ),
})

const tmFeesRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/tm-fees',
  component: lazyRouteComponent(
    () => import('../features/tm-fees/pages/tm-fees-page'),
  ),
})

const marketingReportRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/marketing-report',
  component: lazyRouteComponent(
    () =>
      import('../features/marketing-report/pages/marketing-report-list-page'),
  ),
})

const appointmentByTutorRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/appointment-by-tutor',
  component: lazyRouteComponent(
    () =>
      import(
        '../features/appointment-by-tutor/pages/appointment-by-tutor-page'
      ),
  ),
})

const profileRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/profile',
  component: lazyRouteComponent(
    () => import('../features/profile/pages/profile-page'),
  ),
})

const forbiddenRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/forbidden',
  component: lazyRouteComponent(
    () => import('../features/admin/pages/forbidden-page'),
  ),
})

const notificationsRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/notifications',
  component: lazyRouteComponent(
    () => import('../features/notifications/pages/notifications-page'),
  ),
})

const notificationDetailRoute = createRoute({
  getParentRoute: () => authenticatedRoute,
  path: '/notifications/$notificationId',
  component: lazyRouteComponent(
    () =>
      import('../features/notifications/pages/notification-detail-page'),
  ),
})

const catchAllRoute = createRoute({
  getParentRoute: () => rootRoute,
  path: '/$',
  beforeLoad: () => {
    throw notFound()
  },
})

const routeTree = rootRoute.addChildren([
  indexRoute,
  loginRoute,
  forgotPasswordRoute,
  createPasswordRoute,
  resetPasswordRoute,
  authenticatedRoute.addChildren([
    dashboardRoute,
    marketingDashboardRoute,
    tutorDashboardRoute,
    financeDashboardRoute,
    digitalMarketingDashboardRoute,
    studentScheduleRoute,
    studentsRoute,
    studentCreateRoute,
    studentDetailRoute,
    studentEditRoute,
    studentGroupsRoute,
    studentGroupCreateRoute,
    studentGroupEditRoute,
    studentPaymentsRoute,
    studentPaymentCreateRoute,
    studentPaymentEditRoute,
    newStudentsRoute,
    newStudentCreateRoute,
    newStudentEditRoute,
    predictionTestsRoute,
    predictionTestCreateRoute,
    predictionTestEditRoute,
    programsRoute,
    programCreateRoute,
    programEditRoute,
    classroomsRoute,
    classroomCreateRoute,
    classroomEditRoute,
    tutorAllocationsRoute,
    tutorAllocationCreateRoute,
    tutorAllocationEditRoute,
    fullScheduleRoute,
    staffRoute,
    staffCreateRoute,
    staffDetailRoute,
    staffEditRoute,
    tutorsRoute,
    tutorCreateRoute,
    tutorDetailRoute,
    tutorEditRoute,
    marketingsRoute,
    marketingCreateRoute,
    marketingDetailRoute,
    marketingEditRoute,
    staffPermissionsRoute,
    staffPermissionCreateRoute,
    staffPermissionEditRoute,
    paidLeavesRoute,
    paidLeaveCreateRoute,
    paidLeaveEditRoute,
    branchesRoute,
    branchCreateRoute,
    branchEditRoute,
    institutionsRoute,
    occupationsRoute,
    resourcesRoute,
    studentReportRoute,
    bookkeepingRoute,
    bookkeepingCreateRoute,
    bookkeepingDetailRoute,
    bookkeepingEditRoute,
    tutorReportRoute,
    tutorSalaryBonusRoute,
    tmFeesRoute,
    marketingReportRoute,
    appointmentByTutorRoute,
    profileRoute,
    forbiddenRoute,
    studentDashboardRoute,
    notificationsRoute,
    notificationDetailRoute,
  ]),
  catchAllRoute,
])

export const router = createRouter({
  routeTree,
  defaultPreload: 'intent',
  defaultPendingComponent: AppLoadingScreen,
  defaultErrorComponent: RouteErrorScreen,
  defaultNotFoundComponent: lazyRouteComponent(
    () => import('../features/not-found/pages/not-found-page'),
  ),
})
