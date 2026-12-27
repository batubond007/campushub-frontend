import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import ChangeManagerForm from '@/features/clubs/ChangeManagerForm'

// Protected and University Admin only (COD-119).
function ChangeClubManagerPage({ id }: { id: string }) {
  return (
    <RequireAuth>
      <RequireRole roles={['UNIVERSITY_ADMIN']} message="Only a University Admin can change a club’s Club Manager.">
        <ChangeManagerForm id={id} />
      </RequireRole>
    </RequireAuth>
  )
}

export default ChangeClubManagerPage
