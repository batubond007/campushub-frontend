// Shapes of the backend's /api/clubs endpoints (COD-119 / US-23).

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
