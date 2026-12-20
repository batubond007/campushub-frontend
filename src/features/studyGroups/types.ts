// Shapes of the backend's /api/study-groups endpoints (COD-19).

/** A study group in the list. */
export interface StudyGroup {
  id: number
  name: string
  /** Course or topic, free text (e.g. "MATH 119"). */
  course: string
  description: string
  /** Full name of the student who created the group. */
  creatorName: string
  memberCount: number
  createdAt: string
}

/** One study group's page, and the answer to create. */
export interface StudyGroupDetail extends StudyGroup {
  /** Members' full names in the order they joined; the creator comes first. */
  members: string[]
  /** True when the signed-in user is a member. */
  member: boolean
}

export interface CreateStudyGroupRequest {
  name: string
  course: string
  description: string
}
