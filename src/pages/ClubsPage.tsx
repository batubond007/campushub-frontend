import RequireAuth from '@/features/auth/RequireAuth'
import ClubList from '@/features/clubs/ClubList'

// Protected: every signed-in user sees the clubs (COD-119, AC-04).
function ClubsPage() {
  return (
    <RequireAuth>
      <ClubList />
    </RequireAuth>
  )
}

export default ClubsPage
