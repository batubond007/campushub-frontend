import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import CreateClubForm from '@/features/clubs/CreateClubForm'

// Protected and University Admin only (COD-119 / US-23).
function NewClubPage() {
  return (
    <RequireAuth>
      <RequireRole roles={['UNIVERSITY_ADMIN']} message="Only a University Admin can create clubs.">
        <CreateClubForm />
      </RequireRole>
    </RequireAuth>
  )
}

export default NewClubPage
