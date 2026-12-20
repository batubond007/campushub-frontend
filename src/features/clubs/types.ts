// Shapes of the backend's /api/clubs endpoints (COD-119 / US-23, COD-16 / US-08, COD-18 / US-10).

export interface Club {
  id: number
  name: string
  description: string
  /** Full name of the student who manages the club. */
  managerName: string
  createdAt: string
}

export interface CreateClubRequest {
  name: string
  description: string
  /** METU e-mail of a registered, verified student; they become the Club Manager. */
  managerEmail: string
}

/** A verified student without a club, as found by the Club Manager search (University Admins only). */
export interface ManagerCandidate {
  id: number
  fullName: string
  email: string
}

/** PUT /api/clubs/:id/manager body: the student who becomes the new Club Manager. */
export interface ChangeManagerRequest {
  managerEmail: string
}

/** PUT /api/clubs/:id body: the club's details (the Club Manager is changed separately). */
export interface UpdateClubRequest {
  name: string
  description: string
}

/** COD-18: one club's page (GET /api/clubs/:id): the club plus its members. */
export interface ClubDetail extends Club {
  memberCount: number
  /** True when the signed-in user has joined the club. */
  member: boolean
}

/** COD-16: an announcement on a club's page; newest first. `updatedAt` is null until the Club Manager edits it. */
export interface Announcement {
  id: number
  clubId: number
  title: string
  /** Blank lines separate paragraphs. */
  body: string
  createdAt: string
  updatedAt: string | null
}

/** POST /api/clubs/:id/announcements and PUT /api/clubs/:id/announcements/:announcementId body. */
export interface AnnouncementRequest {
  title: string
  body: string
}
