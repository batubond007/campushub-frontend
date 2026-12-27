import RequireAuth from '@/features/auth/RequireAuth'
import ClubDetails from '@/features/clubs/ClubDetails'

// Protected: /clubs/:id shows one club and its announcements (COD-16).
function ClubDetailPage({ id }: { id: string }) {
  return (
    <RequireAuth>
      <ClubDetails id={id} />
    </RequireAuth>
  )
}

export default ClubDetailPage
