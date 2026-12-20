import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import EditClubForm from '@/features/clubs/EditClubForm'

// Protected: a University Admin (COD-119) or the club's own Club Manager (COD-16). The backend answers 403 when a
// Club Manager opens another club; the form shows that message.
function EditClubPage({ id }: { id: string }) {
  return (
    <RequireAuth>
      <RequireRole
        roles={['UNIVERSITY_ADMIN', 'CLUB_MANAGER']}
        message="Only a University Admin or the club's Club Manager can edit a club."
      >
        <EditClubForm id={id} />
      </RequireRole>
    </RequireAuth>
  )
}

export default EditClubPage
