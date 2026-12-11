import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import EditClubForm from '@/features/clubs/EditClubForm'

// Protected and University Admin only (COD-119).
function EditClubPage({ id }: { id: string }) {
  return (
    <RequireAuth>
      <RequireRole roles={['UNIVERSITY_ADMIN']} message="Only a University Admin can edit clubs.">
        <EditClubForm id={id} />
      </RequireRole>
    </RequireAuth>
  )
}

export default EditClubPage
