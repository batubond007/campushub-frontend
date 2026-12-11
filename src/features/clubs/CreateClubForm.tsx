import { useState, type ChangeEvent, type FormEvent } from 'react'
import { FormField } from '@/components/FormField'
import { createClub } from '@/features/clubs/api'
import ManagerPicker from '@/features/clubs/ManagerPicker'
import { CLUB_LIMITS, validateClub, type ClubFormErrors, type ClubFormValues } from '@/features/clubs/validation'
import { HttpError } from '@/lib/http'
import { Link, navigate } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/clubs/clubs.css'

const EMPTY: ClubFormValues = { name: '', description: '', managerEmail: '' }

/**
 * COD-119 / US-23: a University Admin creates a club and assigns a registered student as its Club Manager.
 * Only University Admins reach this form; the backend refuses everyone else too (403).
 */
function CreateClubForm() {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<ClubFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field: keyof ClubFormValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) =>
    setValue(field, e.target.value)

  function setValue(field: keyof ClubFormValues, value: string) {
    setValues((current) => ({ ...current, [field]: value }))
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
    const found = validateClub(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields.')
      return
    }

    setSubmitting(true)
    try {
      const club = await createClub({
        name: values.name.trim(),
        description: values.description.trim(),
        managerEmail: values.managerEmail.trim().toLowerCase(),
      })
      navigate(`/clubs?created=${club.id}`)
    } catch (e) {
      if (e instanceof HttpError) {
        setErrors(e.fieldErrors as ClubFormErrors)
        setFormError(e.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
      setSubmitting(false)
    }
  }

  return (
    <div className="event-form-page">
      <p className="events-kicker" lang="en">University Admin</p>
      <h1 className="events-title">Create a club</h1>
      <p className="events-sub">The club appears in the club list right away, and the student you assign becomes its Club Manager.</p>

      <form className="event-form" onSubmit={handleSubmit} noValidate>
        {formError && <p className="form-alert" role="alert">{formError}</p>}

        <FormField
          id="name"
          label="Club name"
          placeholder="e.g. ODTÜ Robotics Club"
          maxLength={CLUB_LIMITS.name}
          value={values.name}
          onChange={update('name')}
          error={errors.name}
        />

        <div className="form-field">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            rows={5}
            maxLength={CLUB_LIMITS.description}
            placeholder="What the club does, who can join, when it meets…"
            value={values.description}
            onChange={update('description')}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? 'description-error description-count' : 'description-count'}
          />
          <p id="description-count" className="form-hint">
            {values.description.length} / {CLUB_LIMITS.description}
          </p>
          {errors.description && <p id="description-error" className="form-error">{errors.description}</p>}
        </div>

        <div className="club-form-section">
          <h2>Club Manager</h2>
          <p>The Club Manager runs the club’s profile and events.</p>
        </div>

        <ManagerPicker
          value={values.managerEmail}
          onChange={(email) => setValue('managerEmail', email)}
          error={errors.managerEmail}
        />

        <div className="event-form-actions">
          <Link to="/clubs" className="button">Cancel</Link>
          <button type="submit" className="button primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create club'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateClubForm
