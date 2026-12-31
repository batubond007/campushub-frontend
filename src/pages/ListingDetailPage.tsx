import RequireAuth from '@/features/auth/RequireAuth'
import ListingDetails from '@/features/listings/ListingDetails'

// Protected: /listings/:id shows one listing; its owner can close it here (COD-23).
function ListingDetailPage({ id }: { id: string }) {
  return (
    <RequireAuth>
      <ListingDetails id={id} />
    </RequireAuth>
  )
}

export default ListingDetailPage
