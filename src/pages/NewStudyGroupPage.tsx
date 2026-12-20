import RequireAuth from '@/features/auth/RequireAuth'
import RequireRole from '@/features/auth/RequireRole'
import CreateStudyGroupForm from '@/features/studyGroups/CreateStudyGroupForm'

// Protected; Students and Club Managers only (COD-19).
function NewStudyGroupPage() {
  return (
    <RequireAuth>
      <RequireRole roles={['STUDENT', 'CLUB_MANAGER']} message="Only students can create study groups.">
        <CreateStudyGroupForm />
      </RequireRole>
    </RequireAuth>
  )
}

export default NewStudyGroupPage
