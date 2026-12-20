import RequireAuth from '@/features/auth/RequireAuth'
import StudyGroupList from '@/features/studyGroups/StudyGroupList'

// Protected: every signed-in user sees the study groups (COD-19).
function StudyGroupsPage() {
  return (
    <RequireAuth>
      <StudyGroupList />
    </RequireAuth>
  )
}

export default StudyGroupsPage
