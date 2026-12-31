import NavBar from '@/components/NavBar'
import { AuthProvider } from '@/features/auth/AuthContext'
import AccountPage from '@/pages/AccountPage'
import ChangeClubManagerPage from '@/pages/ChangeClubManagerPage'
import ClubDetailPage from '@/pages/ClubDetailPage'
import NewClubEventPage from '@/pages/NewClubEventPage'
import ClubsPage from '@/pages/ClubsPage'
import EditClubPage from '@/pages/EditClubPage'
import EditEventPage from '@/pages/EditEventPage'
import EventDetailPage from '@/pages/EventDetailPage'
import EventsPage from '@/pages/EventsPage'
import HomePage from '@/pages/HomePage'
import ListingDetailPage from '@/pages/ListingDetailPage'
import ListingsPage from '@/pages/ListingsPage'
import LoginPage from '@/pages/LoginPage'
import NewClubPage from '@/pages/NewClubPage'
import NewEventPage from '@/pages/NewEventPage'
import NewListingPage from '@/pages/NewListingPage'
import NewStudyGroupPage from '@/pages/NewStudyGroupPage'
import NotFoundPage from '@/pages/NotFoundPage'
import SignupPage from '@/pages/SignupPage'
import StudyGroupDetailPage from '@/pages/StudyGroupDetailPage'
import StudyGroupsPage from '@/pages/StudyGroupsPage'
import UsersPage from '@/pages/UsersPage'
import VerifyPage from '@/pages/VerifyPage'
import { matchPath, usePath } from '@/lib/router'

// The first route whose pattern matches the current path is shown; ":id" parts are passed to the page.
// No match shows the 404 page.
const ROUTES: { path: string; render: (params: Record<string, string>) => React.ReactNode }[] = [
  { path: '/', render: () => <HomePage /> },
  { path: '/login', render: () => <LoginPage /> },
  { path: '/signup', render: () => <SignupPage /> },
  { path: '/verify', render: () => <VerifyPage /> },
  { path: '/account', render: () => <AccountPage /> }, // protected (US-03)
  { path: '/events', render: () => <EventsPage /> }, // protected (US-06)
  { path: '/events/new', render: () => <NewEventPage /> }, // University Admin only (COD-118)
  { path: '/events/:id', render: ({ id }) => <EventDetailPage key={id} id={id} /> }, // protected (US-06)
  { path: '/events/:id/edit', render: ({ id }) => <EditEventPage key={id} id={id} /> }, // University Admin only
  { path: '/clubs', render: () => <ClubsPage /> }, // protected (COD-119)
  { path: '/clubs/new', render: () => <NewClubPage /> }, // University Admin only (COD-119)
  { path: '/clubs/:id', render: ({ id }) => <ClubDetailPage key={id} id={id} /> }, // protected (COD-16)
  { path: '/clubs/:id/edit', render: ({ id }) => <EditClubPage key={id} id={id} /> }, // University Admin or the club's Club Manager
  { path: '/clubs/:id/events/new', render: ({ id }) => <NewClubEventPage key={id} id={id} /> }, // the club's Club Manager (COD-17)
  { path: '/clubs/:id/manager', render: ({ id }) => <ChangeClubManagerPage key={id} id={id} /> }, // University Admin only
  { path: '/study-groups', render: () => <StudyGroupsPage /> }, // protected (COD-19)
  { path: '/study-groups/new', render: () => <NewStudyGroupPage /> }, // Students and Club Managers (COD-19)
  { path: '/study-groups/:id', render: ({ id }) => <StudyGroupDetailPage key={id} id={id} /> }, // protected (COD-19)
  { path: '/listings', render: () => <ListingsPage /> }, // protected (COD-24)
  { path: '/listings/new', render: () => <NewListingPage /> }, // Students and Club Managers (COD-23)
  { path: '/listings/:id', render: ({ id }) => <ListingDetailPage key={id} id={id} /> }, // protected (COD-23)
  { path: '/users', render: () => <UsersPage /> }, // System Admin only (COD-13)
]

function App() {
  const path = usePath()

  let page: React.ReactNode = <NotFoundPage />
  for (const route of ROUTES) {
    const params = matchPath(route.path, path)
    if (params) {
      page = route.render(params)
      break
    }
  }

  return (
    <AuthProvider>
      <NavBar />
      <main>{page}</main>
    </AuthProvider>
  )
}

export default App
