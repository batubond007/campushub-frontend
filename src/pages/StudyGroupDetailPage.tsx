import RequireAuth from '@/features/auth/RequireAuth'
import StudyGroupDetails from '@/features/studyGroups/StudyGroupDetails'

// Protected: /study-groups/:id shows one study group and its members (COD-19).
function StudyGroupDetailPage({ id }: { id: string }) {
  return (
    <RequireAuth>
      <StudyGroupDetails id={id} />
    </RequireAuth>
  )
}

export default StudyGroupDetailPage
