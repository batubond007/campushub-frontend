import RequireAuth from '@/features/auth/RequireAuth'
import ListingList from '@/features/listings/ListingList'

// Protected: every signed-in user browses and searches the open listings (COD-24).
function ListingsPage() {
  return (
    <RequireAuth>
      <ListingList />
    </RequireAuth>
  )
}

export default ListingsPage
