import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import CreateListingForm from '@/features/listings/CreateListingForm'

// Protected; Students and Club Managers only (COD-23).
function NewListingPage() {
  return (
    <RequireAuth>
      <RequireRole roles={['STUDENT', 'CLUB_MANAGER']} message="Only students can create listings.">
        <CreateListingForm />
      </RequireRole>
    </RequireAuth>
  )
}

export default NewListingPage
