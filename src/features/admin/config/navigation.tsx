import type { LucideIcon } from 'lucide-react'
import {
  BadgeDollarSign,
  BarChart3,
  BookOpen,
  BookUser,
  Briefcase,
  Building2,
  Calculator,
  CalendarClock,
  CalendarDays,
  ClipboardCheck,
  Contact,
  CreditCard,
  DoorOpen,
  GraduationCap,
  HandCoins,
  Headset,
  KeyRound,
  Landmark,
  LayoutDashboard,
  LineChart,
  Megaphone,
  PieChart,
  Plane,
  Presentation,
  School,
  Settings2,
  ShieldCheck,
  Signpost,
  TrendingUp,
  UserCheck,
  UserCog,
  UserPlus,
  Users,
  UsersRound,
  Wallet,
} from 'lucide-react'

export type AppPath =
  | '/dashboard'
  | '/marketing-dashboard'
  | '/tutor-dashboard'
  | '/finance-dashboard'
  | '/digital-marketing-dashboard'
  | '/student-schedule'
  | '/students'
  | '/students/new'
  | '/student-groups'
  | '/student-groups/new'
  | '/student-payments'
  | '/student-payments/new'
  | '/prospective-students'
  | '/prospective-students/new'
  | '/prediction-tests'
  | '/prediction-tests/new'
  | '/programs'
  | '/programs/new'
  | '/classrooms'
  | '/classrooms/new'
  | '/tutor-allocations'
  | '/tutor-allocations/new'
  | '/full-schedule'
  | '/users'
  | '/tutors'
  | '/tutors/new'
  | '/marketings'
  | '/marketings/new'
  | '/staff-permissions'
  | '/paid-leaves'
  | '/branches'
  | '/institutions'
  | '/occupations'
  | '/resources'
  | '/student-report'
  | '/bookkeeping'
  | '/bookkeeping/new'
  | '/tutor-report'
  | '/tutor-salary-bonus'
  | '/tm-fees'
  | '/marketing-report'
  | '/appointment-by-tutor'
  | '/profile'
  | '/notifications'

export type NavigationLeafItem = {
  id: string
  label: string
  icon: LucideIcon
  to?: AppPath
}

export type NavigationGroupItem = {
  id: string
  label: string
  icon: LucideIcon
  children: NavigationLeafItem[]
}

export type NavigationItem = NavigationLeafItem | NavigationGroupItem

export function isNavigationGroup(
  item: NavigationItem,
): item is NavigationGroupItem {
  return 'children' in item
}

export const adminNavigation: NavigationItem[] = [
  {
    id: 'tutor-dashboard',
    label: 'My Performance',
    icon: TrendingUp,
    to: '/tutor-dashboard',
  },
  {
    id: 'marketing-dashboard',
    label: 'My Performance',
    icon: TrendingUp,
    to: '/marketing-dashboard',
  },
  {
    id: 'finance-dashboard',
    label: 'My Performance',
    icon: TrendingUp,
    to: '/finance-dashboard',
  },
  {
    id: 'digital-marketing-dashboard',
    label: 'My Performance',
    icon: TrendingUp,
    to: '/digital-marketing-dashboard',
  },
  {
    id: 'student-schedule',
    label: 'Student Schedule',
    icon: CalendarClock,
    to: '/student-schedule',
  },
  {
    id: 'dashboard',
    label: 'Dashboard',
    icon: LayoutDashboard,
    to: '/dashboard',
  },
  {
    id: 'leads',
    label: 'Leads',
    icon: Megaphone,
    children: [
      {
        id: 'prospective-student',
        label: 'Student Responses',
        icon: UserPlus,
        to: '/prospective-students',
      },
      {
        id: 'prediction-test',
        label: 'Prediction Test',
        icon: ClipboardCheck,
        to: '/prediction-tests',
      },
    ],
  },
  {
    id: 'students',
    label: 'Students',
    icon: GraduationCap,
    children: [
      {
        id: 'student-list',
        label: 'Student List',
        icon: Contact,
        to: '/students',
      },
      {
        id: 'student-group',
        label: 'Student Group',
        icon: UsersRound,
        to: '/student-groups',
      },
      {
        id: 'student-report',
        label: 'Student Report',
        icon: PieChart,
        to: '/student-report',
      },
    ],
  },
  {
    id: 'academics',
    label: 'Academics',
    icon: School,
    children: [
      {
        id: 'program',
        label: 'Program',
        icon: BookOpen,
        to: '/programs',
      },
      {
        id: 'classroom',
        label: 'Classroom',
        icon: DoorOpen,
        to: '/classrooms',
      },
      {
        id: 'tutor-allocation',
        label: 'Tutor Allocation',
        icon: UserCheck,
        to: '/tutor-allocations',
      },
      {
        id: 'full-schedule',
        label: 'Full Schedule',
        icon: CalendarDays,
        to: '/full-schedule',
      },
      {
        id: 'appointment-by-tutor',
        label: 'Tutor Sessions',
        icon: Presentation,
        to: '/appointment-by-tutor',
      },
    ],
  },
  {
    id: 'people',
    label: 'People',
    icon: Users,
    children: [
      {
        id: 'tutor-list',
        label: 'Tutor List',
        icon: BookUser,
        to: '/tutors',
      },
      {
        id: 'marketing-list',
        label: 'Education Counsellors',
        icon: Headset,
        to: '/marketings',
      },
      {
        id: 'paid-leave',
        label: 'Paid Leave',
        icon: Plane,
        to: '/paid-leaves',
      },
    ],
  },
  {
    id: 'access',
    label: 'Access',
    icon: KeyRound,
    children: [
      {
        id: 'staff-list',
        label: 'Users',
        icon: UserCog,
        to: '/users',
      },
      {
        id: 'staff-permission',
        label: 'Roles',
        icon: ShieldCheck,
        to: '/staff-permissions',
      },
    ],
  },
  {
    id: 'finance',
    label: 'Finance',
    icon: Wallet,
    children: [
      {
        id: 'student-payment',
        label: 'Payment',
        icon: CreditCard,
        to: '/student-payments',
      },
      {
        id: 'bookkeeping',
        label: 'Bookkeeping',
        icon: Calculator,
        to: '/bookkeeping',
      },
      {
        id: 'tutor-report',
        label: 'Tutor Report',
        icon: BarChart3,
        to: '/tutor-report',
      },
      {
        id: 'tutor-salary-bonus',
        label: 'Tutor Salary Bonus',
        icon: BadgeDollarSign,
        to: '/tutor-salary-bonus',
      },
      {
        id: 'tm-fees',
        label: 'TM Fees',
        icon: HandCoins,
        to: '/tm-fees',
      },
      {
        id: 'marketing-report',
        label: 'Marketing Report',
        icon: LineChart,
        to: '/marketing-report',
      },
    ],
  },
  {
    id: 'settings',
    label: 'Settings',
    icon: Settings2,
    children: [
      {
        id: 'branch',
        label: 'Branch',
        icon: Building2,
        to: '/branches',
      },
      {
        id: 'institution',
        label: 'Institutions',
        icon: Landmark,
        to: '/institutions',
      },
      {
        id: 'occupation',
        label: 'Occupations',
        icon: Briefcase,
        to: '/occupations',
      },
      {
        id: 'resource',
        label: 'Resources',
        icon: Signpost,
        to: '/resources',
      },
    ],
  },
]
