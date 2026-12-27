import type { Page } from '@/features/events/types'
import type { ChangeRoleRequest, ChangeStatusRequest, UserAccount } from '@/features/users/types'
import { http } from '@/lib/http'

/**
 * System Admins only; the backend answers 403 for everyone else. Accounts whose name or e-mail contains `text`
 * (empty = all), A to Z. `page` counts from 0.
 */
export function listUsers(text: string, page: number, size: number) {
  const query = new URLSearchParams({ q: text, page: String(page), size: String(size) })
  return http<Page<UserAccount>>(`/api/users?${query}`, undefined, { auth: true })
}

/**
 * System Admins only. Errors: 404, VALIDATION_FAILED with fieldErrors.role, 409 CANNOT_CHANGE_OWN_ACCOUNT,
 * DEVELOPER_ADMIN_ACCOUNT, ACCOUNT_NOT_VERIFIED, USER_MANAGES_CLUB.
 */
export function changeUserRole(id: number, body: ChangeRoleRequest) {
  return http<UserAccount>(`/api/users/${id}/role`, { method: 'PUT', body: JSON.stringify(body) }, { auth: true })
}

/**
 * System Admins only: DISABLED, or ACTIVE to enable the account again. Errors: 404, VALIDATION_FAILED,
 * 409 CANNOT_CHANGE_OWN_ACCOUNT, DEVELOPER_ADMIN_ACCOUNT, ACCOUNT_NOT_VERIFIED.
 */
export function changeUserStatus(id: number, body: ChangeStatusRequest) {
  return http<UserAccount>(`/api/users/${id}/status`, { method: 'PUT', body: JSON.stringify(body) }, { auth: true })
}
