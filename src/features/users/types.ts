// Shapes of the backend's /api/users endpoints (COD-13 / US-05).
import type { AccountStatus, Role } from '@/features/auth/types'

/** One account in user and role management (System Admins only). */
export interface UserAccount {
  id: number
  fullName: string
  email: string
  /** The stored role; never DEVELOPER_ADMIN, see `developerAdmin`. */
  role: Role
  status: AccountStatus
  /** In the server's Developer Admin list (COD-133): this account cannot be changed here. */
  developerAdmin: boolean
  createdAt: string
}

/** The roles a System Admin can give. Club Managers are assigned on the club pages (COD-119). */
export type AssignableRole = 'STUDENT' | 'UNIVERSITY_ADMIN' | 'SYSTEM_ADMIN'

/** PUT /api/users/:id/role body. */
export interface ChangeRoleRequest {
  role: AssignableRole
}

/** PUT /api/users/:id/status body: DISABLED disables the account, ACTIVE enables it again. */
export interface ChangeStatusRequest {
  status: 'ACTIVE' | 'DISABLED'
}
