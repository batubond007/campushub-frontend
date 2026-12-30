import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import EditEventForm from '@/features/events/EditEventForm'

// Protected: /events/:id/edit, for University Admins and (COD-159) Club Managers; the backend checks that a Club
// Manager only edits their own club's events.
function EditEventPage({ id }: { id: string }) {
  return (
    <RequireAuth>
      <RequireRole
        roles={['UNIVERSITY_ADMIN', 'CLUB_MANAGER']}
        message="Only a University Admin or the club's Club Manager can edit events."
      >
        <EditEventForm id={id} />
      </RequireRole>
    </RequireAuth>
  )
}

export default EditEventPage
