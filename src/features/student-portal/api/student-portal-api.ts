import { httpClient } from '../../../shared/api/http-client'
import { studentPortalPath } from '../../../shared/api/paths'
import type { ApiSuccessEnvelope } from '../../../shared/api/types'

export type PortalMe = {
  id: number
  pin: string | null
  full_name: string
  branch_name: string | null
}

export type PortalProgram = {
  id: number
  program_title: string | null
  program_code: string | null
  session: number
  sessions_used: number
  sessions_unscheduled: number
  progress_percentage: number
  is_finished: boolean
}

export type PortalClass = {
  id: number
  program_title: string | null
  classroom_name: string | null
  tutor_name: string | null
  start_time: string
  end_time: string
  status: string
}

export type PortalPaymentTerm = {
  id: number
  amount: number
  status: string
  payment_date: string | null
}

export type PortalPayment = {
  id: number
  title: string | null
  full_amount: number
  status: string
  terms: PortalPaymentTerm[]
}

async function getList<T>(path: string, params: Record<string, unknown> = {}): Promise<T[]> {
  // shortcut: first 100 rows only (the API's max page); a student rarely has more upcoming rows.
  const { data } = await httpClient.get<ApiSuccessEnvelope<T[]>>(studentPortalPath(path), {
    params: { page: 1, page_size: 100, ...params },
  })
  return data.data ?? []
}

export async function fetchPortalMe(): Promise<PortalMe> {
  const { data } = await httpClient.get<ApiSuccessEnvelope<PortalMe>>(studentPortalPath('/me'))
  return data.data
}

export const fetchPortalPrograms = () => getList<PortalProgram>('/programs')

export const fetchPortalClasses = (start: string, end: string) =>
  getList<PortalClass>('/schedules', { start, end })

export const fetchPortalPayments = () => getList<PortalPayment>('/payments')
