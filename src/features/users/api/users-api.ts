import { httpClient } from '../../../shared/api/http-client'
import type { ApiSuccessEnvelope } from '../../../shared/api/types'
import { fetchAllPages } from '../../../shared/api/pagination'
import { mapGenderFromApi, mapGenderToApi } from '../../../shared/api/choices'
import { adminPath } from '../../../shared/api/paths'

export type StaffUserOption = {
  id: string
  pin: string
  fullName: string
  email: string
  branchId: string | null
  branchName: string | null
  staffType?: string | null
  employmentType?: EmploymentTypeCode | null
  /** Sessions already allocated; only when asked for with ``withSessions``. */
  totalSessions?: number
}

export type StaffTypeCode = 'English' | 'Mandarin' | 'IT' | 'Accounting'
export type EmploymentTypeCode = 'FT' | 'PT' | 'FL'

export type UserRoleSummary = {
  id: string
  code: string
  name: string
}

export type UserListItem = {
  id: string
  pin: string | null
  fullName: string
  email: string
  phone: string
  gender: 'male' | 'female'
  isActive: boolean
  isTutor: boolean
  isMarketing: boolean
  isManager: boolean
  isStudent: boolean
  isSuperuser: boolean
  staffTypes: StaffTypeCode[]
  staffType: string | null
  /** Can teach tutor training. */
  isTrainer: boolean
  employmentType: EmploymentTypeCode | null
  workingDaysPerWeek: 5 | 6 | null
  paidLeaveTotal: number
  paidLeaveLeft: number
  lastLogin: string | null
  dateJoined: string
  branchId: string | null
  branchName: string | null
  hasWorkingSchedule: boolean
  hasSalary: boolean
  roles: UserRoleSummary[]
  studentId: string | null
}

export type UserDetail = UserListItem & {
  birthDate: string | null
  birthPlace: string | null
  address: string | null
  homePhone: string | null
  otherPhone: string | null
  position: string | null
  initial: string | null
  resignDate: string | null
  updatedAt: string | null
  groupIds: string[]
}

export type UserFormValues = {
  pin: string
  email: string
  fullName: string
  initial: string
  gender: 'male' | 'female'
  birthPlace: string
  birthDate: string
  address: string
  mobilePhone: string
  homePhone: string
  otherPhone: string
  isActive: boolean
  staffTypes: StaffTypeCode[]
  isTrainer: boolean
  employmentType: '' | EmploymentTypeCode
  workingDaysPerWeek: '' | '5' | '6'
  branchId: string
  paidLeave: string
  resignDate: string
  groupIds: string[]
}

export type UserFormErrors = Partial<Record<keyof UserFormValues, string>>

export const STAFF_TYPE_OPTIONS = [
  { value: 'English', label: 'English', description: 'English program' },
  { value: 'Mandarin', label: 'Mandarin', description: 'Mandarin program' },
  // Stored as 'IT'; the course is now called AI & Robotics.
  { value: 'IT', label: 'AI & Robotics', description: 'Technology' },
  { value: 'Accounting', label: 'Accounting', description: 'Finance' },
] as const

export const EMPLOYMENT_TYPE_OPTIONS = [
  { value: 'FT', label: 'Full-time', description: 'Regular weekly schedule.' },
  { value: 'PT', label: 'Part-time', description: 'Flexible hours.' },
  {
    value: 'FL',
    label: 'Freelance',
    description: 'Paid per session only. No schedule, base salary or leave.',
  },
] as const

const STAFF_TYPE_CODES = new Set<string>(
  STAFF_TYPE_OPTIONS.map((option) => option.value),
)

export function parseStaffTypes(value: unknown): StaffTypeCode[] {
  const raw = Array.isArray(value)
    ? value
    : typeof value === 'string'
      ? value.split(',')
      : []
  const seen: StaffTypeCode[] = []
  for (const item of raw) {
    const code = String(item).trim()
    if (!STAFF_TYPE_CODES.has(code) || seen.includes(code as StaffTypeCode)) {
      continue
    }
    seen.push(code as StaffTypeCode)
  }
  return STAFF_TYPE_OPTIONS.map((option) => option.value).filter((code) =>
    seen.includes(code),
  )
}

/** How a tutor subject code is shown, e.g. 'IT' as AI & Robotics. */
export function staffTypeLabel(code: string) {
  return STAFF_TYPE_OPTIONS.find((option) => option.value === code)?.label ?? code
}

export function employmentTypeLabel(value: string | null | undefined) {
  return (
    EMPLOYMENT_TYPE_OPTIONS.find((option) => option.value === value)?.label ??
    'Not set'
  )
}

export const WORKING_DAYS_PER_WEEK_OPTIONS = [
  { value: '5', label: '5 days / week' },
  { value: '6', label: '6 days / week' },
] as const

type UserListDto = {
  id: number
  pin: string | null
  email: string
  full_name: string
  initial?: string | null
  is_active: boolean
  is_tutor: boolean
  is_marketing: boolean
  is_manager: boolean
  is_student?: boolean
  is_superuser?: boolean
  staff_type: string[] | string | null
  is_trainer?: boolean
  employment_type?: EmploymentTypeCode | null
  working_days_per_week?: number | null
  branch: number | null
  branch_name?: string | null
  last_login?: string | null
  date_joined?: string
  paid_leave?: number
  check_paid_leave?: number
  mobile_phone?: string | null
  gender?: string | null
  roles?: Array<{ id: number; code?: string; name: string }>
  student_id?: number | null
}

type UserDetailDto = UserListDto & {
  birth_place?: string | null
  birth_date?: string | null
  address?: string | null
  home_phone?: string | null
  other_phone?: string | null
  resign_date?: string | null
  check_position?: string | null
  updated_at?: string | null
  groups?: number[]
  user_permissions?: number[]
}

function mapRoles(
  roles?: Array<{ id: number; code?: string; name: string }>,
): UserRoleSummary[] {
  return (roles ?? []).map((role) => ({
    id: String(role.id),
    code: role.code ?? '',
    name: role.name,
  }))
}

function applyRoleFlags(
  roles: UserRoleSummary[],
  fallback: {
    isTutor: boolean
    isMarketing: boolean
    isManager: boolean
    isStudent: boolean
  },
) {
  if (!roles.length) {
    return fallback
  }
  const codes = new Set(roles.map((role) => role.code))
  const isMarketingRole =
    codes.has('education-counsellor') ||
    codes.has('branch-manager') ||
    // Legacy codes from older sessions / cached payloads
    codes.has('marketing') ||
    codes.has('manager')
  return {
    isTutor: codes.has('tutor') || fallback.isTutor,
    isMarketing: isMarketingRole || fallback.isMarketing,
    isManager:
      codes.has('branch-manager') ||
      codes.has('manager') ||
      fallback.isManager,
    isStudent: codes.has('student') || fallback.isStudent,
  }
}

function mapUser(dto: UserListDto | UserDetailDto): UserListItem {
  const roles = mapRoles(dto.roles)
  const flags = applyRoleFlags(roles, {
    isTutor: dto.is_tutor,
    isMarketing: dto.is_marketing,
    isManager: dto.is_manager,
    isStudent: Boolean(dto.is_student),
  })

  return {
    id: String(dto.id),
    pin: dto.pin,
    fullName: dto.full_name,
    email: dto.email,
    phone: dto.mobile_phone ?? '',
    gender: mapGenderFromApi(dto.gender),
    isActive: dto.is_active,
    isTutor: flags.isTutor,
    isMarketing: flags.isMarketing,
    isManager: flags.isManager,
    isStudent: flags.isStudent,
    isSuperuser: Boolean(dto.is_superuser),
    staffTypes: parseStaffTypes(dto.staff_type),
    staffType: parseStaffTypes(dto.staff_type).join(', ') || null,
    isTrainer: Boolean(dto.is_trainer),
    employmentType:
      dto.employment_type === 'FT' ||
      dto.employment_type === 'PT' ||
      dto.employment_type === 'FL'
        ? dto.employment_type
        : null,
    workingDaysPerWeek:
      dto.working_days_per_week === 5 || dto.working_days_per_week === 6
        ? dto.working_days_per_week
        : null,
    paidLeaveTotal: dto.paid_leave ?? 0,
    paidLeaveLeft: dto.check_paid_leave ?? dto.paid_leave ?? 0,
    lastLogin: dto.last_login ?? null,
    dateJoined: dto.date_joined ?? '',
    branchId: dto.branch == null ? null : String(dto.branch),
    branchName: dto.branch_name ?? null,
    hasWorkingSchedule: false,
    hasSalary: false,
    roles,
    studentId: dto.student_id == null ? null : String(dto.student_id),
  }
}

function mapUserDetail(dto: UserDetailDto): UserDetail {
  const roles = mapRoles(dto.roles)
  const groupIds =
    dto.groups?.map(String) ?? roles.map((role) => role.id)

  return {
    ...mapUser(dto),
    birthDate: dto.birth_date ?? null,
    birthPlace: dto.birth_place ?? null,
    address: dto.address ?? null,
    homePhone: dto.home_phone ?? null,
    otherPhone: dto.other_phone ?? null,
    position: dto.check_position ?? null,
    initial: dto.initial ?? null,
    resignDate: dto.resign_date ?? null,
    updatedAt: dto.updated_at ?? null,
    groupIds,
  }
}

function emptyToNull(value: string) {
  const trimmed = value.trim()
  return trimmed ? trimmed : null
}

function toWritePayload(values: UserFormValues) {
  const payload: Record<string, unknown> = {
    pin: values.pin.trim(),
    email: values.email.trim(),
    full_name: values.fullName.trim(),
    initial: emptyToNull(values.initial),
    gender: mapGenderToApi(values.gender),
    birth_place: emptyToNull(values.birthPlace),
    birth_date: emptyToNull(values.birthDate),
    address: emptyToNull(values.address),
    mobile_phone: emptyToNull(values.mobilePhone),
    home_phone: emptyToNull(values.homePhone),
    other_phone: emptyToNull(values.otherPhone),
    is_active: values.isActive,
    staff_type: values.staffTypes.length > 0 ? values.staffTypes : null,
    is_trainer: values.isTrainer,
    employment_type: values.employmentType || null,
    working_days_per_week:
      (values.employmentType === 'FT' || values.employmentType === 'PT') &&
      values.workingDaysPerWeek
        ? Number(values.workingDaysPerWeek)
        : null,
    branch: values.branchId ? Number(values.branchId) : null,
    // Freelancers have no paid leave.
    paid_leave:
      values.employmentType !== 'FL' && values.paidLeave
        ? Number(values.paidLeave)
        : 0,
    resign_date: emptyToNull(values.resignDate),
    groups: values.groupIds.map(Number),
  }

  return payload
}

export type UserListFilters = {
  search?: string
  isActive?: 'active' | 'inactive' | 'all'
  isTutor?: boolean
  isMarketing?: boolean
  isManager?: boolean
  branchId?: string
}

export async function fetchUsers(
  filters: UserListFilters = {},
): Promise<{ data: UserListItem[]; meta: { total: number } }> {
  const params: Record<string, unknown> = {
    search: filters.search?.trim() || undefined,
    is_tutor: filters.isTutor,
    is_marketing: filters.isMarketing,
    is_manager: filters.isManager,
    branch: filters.branchId ? Number(filters.branchId) : undefined,
  }

  if (filters.isActive === 'active') params.is_active = true
  if (filters.isActive === 'inactive') params.is_active = false

  const { items, total } = await fetchAllPages<UserListDto>({
    client: httpClient,
    path: adminPath('/users'),
    params,
  })

  return {
    data: items.map(mapUser),
    meta: { total },
  }
}

export async function fetchUser(id: string): Promise<UserDetail> {
  const { data } = await httpClient.get<ApiSuccessEnvelope<UserDetailDto>>(
    adminPath(`/users/${id}`),
  )
  return mapUserDetail(data.data)
}

export async function createUser(values: UserFormValues): Promise<UserListItem> {
  const { data } = await httpClient.post<ApiSuccessEnvelope<UserDetailDto>>(
    adminPath('/users'),
    toWritePayload(values),
  )
  return mapUser(data.data)
}

export async function updateUser(
  id: string,
  values: UserFormValues,
): Promise<UserListItem> {
  const { data } = await httpClient.patch<ApiSuccessEnvelope<UserDetailDto>>(
    adminPath(`/users/${id}`),
    toWritePayload(values),
  )
  return mapUser(data.data)
}

export async function deleteUser(id: string): Promise<void> {
  await httpClient.delete(adminPath(`/users/${id}`))
}

export async function fetchLatestUserPin(): Promise<string> {
  const { data } = await httpClient.get<ApiSuccessEnvelope<{ pin?: string; latest_id?: string }>>(
    adminPath('/users/latest-id'),
  )
  return String(data.data.pin ?? data.data.latest_id ?? '')
}

export async function fetchStaffUserOptions(filters: {
  isTutor?: boolean
  isMarketing?: boolean
} = {}): Promise<StaffUserOption[]> {
  const { data } = await fetchUsers({
    isActive: 'active',
    isTutor: filters.isTutor,
    isMarketing: filters.isMarketing,
  })

  return data.map((user) => ({
    id: user.id,
    pin: user.pin ?? '',
    fullName: user.fullName,
    email: user.email,
    branchId: user.branchId,
    branchName: user.branchName,
    staffType: user.staffType,
    employmentType: user.employmentType,
  }))
}

type TutorOptionDto = {
  id: number
  pin: string | null
  full_name: string
  email: string
  staff_type?: string[] | string | null
  branch: number | null
  branch_name: string | null
  total_sessions?: number
}

/** Tutor pick-list for assignment UIs. Supports staff_type + AL-accessible listing. */
export async function fetchTutorOptions(filters: {
  staffType?: StaffTypeCode | null
  withSessions?: boolean
} = {}): Promise<StaffUserOption[]> {
  const { data } = await httpClient.get<ApiSuccessEnvelope<TutorOptionDto[]>>(
    adminPath('/users/tutor-options'),
    {
      params: {
        staff_type: filters.staffType || undefined,
        with_sessions: filters.withSessions ? 1 : undefined,
      },
    },
  )

  return (data.data ?? []).map((tutor) => ({
    id: String(tutor.id),
    pin: tutor.pin ?? '',
    fullName: tutor.full_name,
    email: tutor.email ?? '',
    branchId: tutor.branch == null ? null : String(tutor.branch),
    branchName: tutor.branch_name,
    staffType: parseStaffTypes(tutor.staff_type).join(', ') || null,
    totalSessions: tutor.total_sessions,
  }))
}

type CounsellorOptionDto = {
  id: number
  pin: string | null
  full_name: string
  email: string
  branch: number | null
  branch_name: string | null
}

/** Education counsellor pick-list across every branch (student response form). */
export async function fetchEducationCounsellorOptions(): Promise<StaffUserOption[]> {
  const { data } = await httpClient.get<ApiSuccessEnvelope<CounsellorOptionDto[]>>(
    adminPath('/users/counsellor-options'),
  )

  return (data.data ?? []).map((counsellor) => ({
    id: String(counsellor.id),
    pin: counsellor.pin ?? '',
    fullName: counsellor.full_name,
    email: counsellor.email ?? '',
    branchId: counsellor.branch == null ? null : String(counsellor.branch),
    branchName: counsellor.branch_name,
  }))
}

export function userToFormValues(user: UserDetail | UserListItem): UserFormValues {
  const detail = user as UserDetail

  return {
    pin: user.pin ?? '',
    email: user.email,
    fullName: user.fullName,
    initial: detail.initial ?? '',
    gender: user.gender,
    birthPlace: detail.birthPlace ?? '',
    birthDate: detail.birthDate ?? '',
    address: detail.address ?? '',
    mobilePhone: user.phone,
    homePhone: detail.homePhone ?? '',
    otherPhone: detail.otherPhone ?? '',
    isActive: user.isActive,
    staffTypes: user.staffTypes,
    isTrainer: user.isTrainer,
    employmentType: user.employmentType ?? '',
    workingDaysPerWeek:
      user.workingDaysPerWeek == null
        ? ''
        : (String(user.workingDaysPerWeek) as '5' | '6'),
    branchId: user.branchId ?? '',
    paidLeave: String(user.paidLeaveTotal),
    resignDate: detail.resignDate ?? '',
    groupIds:
      detail.groupIds ??
      user.roles?.map((role) => role.id) ??
      [],
  }
}

export const emptyUserFormValues: UserFormValues = {
  pin: '',
  email: '',
  fullName: '',
  initial: '',
  gender: 'male',
  birthPlace: '',
  birthDate: '',
  address: '',
  mobilePhone: '',
  homePhone: '',
  otherPhone: '',
  isActive: true,
  staffTypes: [],
  isTrainer: false,
  employmentType: '',
  workingDaysPerWeek: '',
  branchId: '',
  paidLeave: '0',
  resignDate: '',
  groupIds: [],
}

export function getUserInitials(name: string) {
  return name
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

export function deriveStaffPosition(user: UserListItem) {
  if (user.isSuperuser) return 'superuser' as const
  if (user.isStudent) return 'student' as const
  if (user.isManager) return 'manager' as const
  if (user.isMarketing) return 'marketing' as const
  if (user.isTutor) return 'tutor' as const
  return 'staff' as const
}
