import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import UserList from '@/features/users/UserList'

// Protected and System Admin only (COD-13 / US-05); Developer Admins too (COD-133).
function UsersPage() {
  return (
    <RequireAuth>
      <RequireRole roles={['SYSTEM_ADMIN']} message="Only System Admins and Developer Admins can manage users and their roles.">
        <UserList />
      </RequireRole>
    </RequireAuth>
  )
}

export default UsersPage
