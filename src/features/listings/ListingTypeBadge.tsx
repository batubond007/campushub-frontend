import type { ListingType } from '@/features/listings/types'
import { LISTING_TYPE_LABELS } from '@/features/listings/validation'
import '@/features/listings/listings.css'

const TYPE_CLASSES: Record<ListingType, string> = {
  SECOND_HAND: 'second-hand',
  LOST: 'lost',
  FOUND: 'found',
}

/** COD-23: the listing's type (Second-hand, Lost or Found) as a coloured label, in the list and on its page. */
function ListingTypeBadge({ type }: { type: ListingType }) {
  return <span className={`listing-type ${TYPE_CLASSES[type]}`}>{LISTING_TYPE_LABELS[type]}</span>
}

export default ListingTypeBadge
