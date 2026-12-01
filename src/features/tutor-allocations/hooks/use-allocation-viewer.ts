import { useMemo } from 'react'

import {
  useAuthUser,
  useCanApproveTutorAllocation,
  useCanAssignAllocatedPrograms,
  useIsAcademicLeader,
} from '../../auth/hooks/use-permissions'
import { hasAuthRole } from '../../auth/types/auth'
import type { AllocationViewer } from '../lib/allocation-status'

export function useAllocationViewer(): AllocationViewer {
  const user = useAuthUser()
  const canApprove = useCanApproveTutorAllocation()
  const canHandOver = useCanAssignAllocatedPrograms()
  const isAcademicLeader = useIsAcademicLeader()
  const canPickTutors =
    isAcademicLeader || Boolean(user?.is_superuser) || hasAuthRole(user, 'systemadmin')
  return useMemo(
    () => ({ canApprove, canHandOver, canPickTutors }),
    [canApprove, canHandOver, canPickTutors],
  )
}
