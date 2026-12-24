import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import CreateClubEventForm from '@/features/clubs/CreateClubEventForm'

// Protected: the club's own Club Manager (COD-17). The backend answers 403 when a Club Manager opens another
// club; the form shows that message.
function NewClubEventPage({ id }: { id: string }) {
  return (
    <RequireAuth>
      <RequireRole roles={['CLUB_MANAGER']} message="Only the club's Club Manager can create events for a club.">
        <CreateClubEventForm id={id} />
      </RequireRole>
    </RequireAuth>
  )
}

export default NewClubEventPage
