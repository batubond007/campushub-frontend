import { useState, type ChangeEvent, type FormEvent } from 'react'
import { FormField } from '@/components/FormField'
import { createListing } from '@/features/listings/api'
import type { ListingType } from '@/features/listings/types'
import {
  LISTING_LIMITS,
  validateListing,
  type ListingFormErrors,
  type ListingFormValues,
} from '@/features/listings/validation'
import { HttpError } from '@/lib/http'
import { Link, navigate } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/listings/listings.css'

const EMPTY: ListingFormValues = { type: '', title: '', description: '' }

/** The type picker's options: what each type means for the student. */
const TYPE_OPTIONS: { value: ListingType; label: string }[] = [
  { value: 'SECOND_HAND', label: 'Second-hand: an item I offer' },
  { value: 'LOST', label: 'Lost: something I have lost' },
  { value: 'FOUND', label: 'Found: something I have found' },
]

/**
 * COD-23 (US-15): a student creates a listing. Type, title and description are required (AC-01); the owner lands on
 * the new listing's page, where they can close it later (AC-02).
 */
function CreateListingForm() {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<ListingFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update =
    (field: keyof ListingFormValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
      setValues((current) => ({ ...current, [field]: e.target.value }))
      // Clear a field's message as soon as it is edited, and the banner once no field has a message left.
      if (errors[field]) {
        const remaining = { ...errors, [field]: undefined }
        setErrors(remaining)
        if (!Object.values(remaining).some(Boolean)) setFormError(null)
      }
    }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const found = validateListing(values)
    setErrors(found)
    if (Object.keys(found).length > 0 || !values.type) {
      setFormError('Please fix the highlighted fields.')
      return
    }

    setSubmitting(true)
    try {
      const listing = await createListing({
        type: values.type,
        title: values.title.trim(),
        description: values.description.trim(),
      })
      navigate(`/listings/${listing.id}?created=1`)
    } catch (e) {
      if (e instanceof HttpError) {
        setErrors(e.fieldErrors as ListingFormErrors)
        setFormError(e.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
      setSubmitting(false)
    }
  }

  return (
    <div className="event-form-page">
      <p className="events-kicker" lang="en">Listings</p>
      <h1 className="events-title">Create a listing</h1>
      <p className="events-sub">
        Offer a second-hand item, or tell others what you have lost or found. Other students reach you through your
        listing.
      </p>

      <form className="event-form" onSubmit={handleSubmit} noValidate>
        {formError && <p className="form-alert" role="alert">{formError}</p>}

        <div className="form-field">
          <label htmlFor="type">Type</label>
          <select
            id="type"
            className="listing-type-select"
            value={values.type}
            onChange={update('type')}
            aria-invalid={errors.type ? true : undefined}
            aria-describedby={errors.type ? 'type-error' : undefined}
          >
            <option value="">Choose a type…</option>
            {TYPE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>{option.label}</option>
            ))}
          </select>
          {errors.type && <p id="type-error" className="form-error">{errors.type}</p>}
        </div>

        <FormField
          id="title"
          label="Title"
          placeholder="e.g. Calculus textbook or Blue umbrella"
          maxLength={LISTING_LIMITS.title}
          value={values.title}
          onChange={update('title')}
          error={errors.title}
        />

        <div className="form-field">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            rows={5}
            maxLength={LISTING_LIMITS.description}
            placeholder="What it is, its condition, where it was lost or found…"
            value={values.description}
            onChange={update('description')}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? 'description-error description-count' : 'description-count'}
          />
          <p id="description-count" className="form-hint">
            {values.description.length} / {LISTING_LIMITS.description}
          </p>
          {errors.description && <p id="description-error" className="form-error">{errors.description}</p>}
        </div>

        <div className="event-form-actions">
          <Link to="/listings" className="button">Cancel</Link>
          <button type="submit" className="button primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create listing'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateListingForm
