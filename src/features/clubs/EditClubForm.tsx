import { useEffect, useState, type ChangeEvent, type FormEvent } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { FormField } from '@/components/FormField'
import { useAuth } from '@/features/auth/AuthContext'
import { isUniversityAdmin, ROLE_LABELS } from '@/features/auth/roles'
import { getClub, updateClub } from '@/features/clubs/api'
import type { Club } from '@/features/clubs/types'
import { CLUB_LIMITS, validateClubDetails, type ClubFormErrors } from '@/features/clubs/validation'
import { HttpError } from '@/lib/http'
import { Link, navigate } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/clubs/clubs.css'

type Details = { name: string; description: string }

/**
 * COD-119: a University Admin edits a club's name and description; COD-16 (US-08 AC-01): so does the club's own
 * Club Manager. Save first asks "Are you sure?" (the Club Manager is changed on its own page). A University Admin
 * goes back to the club list afterwards, a Club Manager to the club's page.
 */
function EditClubForm({ id }: { id: string }) {
  const { user } = useAuth()
  const admin = isUniversityAdmin(user?.role)
  const backTo = admin ? '/clubs' : `/clubs/${id}`
  const [club, setClub] = useState<Club | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [values, setValues] = useState<Details>({ name: '', description: '' })
  const [errors, setErrors] = useState<ClubFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [confirming, setConfirming] = useState(false)
  const [saving, setSaving] = useState(false)

  useEffect(() => {
    let cancelled = false
    getClub(id)
      .then((found) => {
        if (cancelled) return
        setClub(found)
        setValues({ name: found.name, description: found.description })
      })
      .catch((e) => !cancelled && setLoadError(e instanceof HttpError ? e.message : 'Could not load this club.'))
    return () => {
      cancelled = true
    }
  }, [id])

  const update = (field: keyof Details) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) {
      const remaining = { ...errors, [field]: undefined }
      setErrors(remaining)
      if (!Object.values(remaining).some(Boolean)) setFormError(null)
    }
  }

  const unchanged = club !== null && values.name.trim() === club.name && values.description.trim() === club.description

  // Save: check the fields, then ask before sending anything.
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const found = validateClubDetails(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields.')
      return
    }
    setConfirming(true)
  }

  async function save() {
    if (!club) return
    setSaving(true)
    try {
      await updateClub(club.id, { name: values.name.trim(), description: values.description.trim() })
      navigate(admin ? `/clubs?edited=${club.id}` : `/clubs/${club.id}?edited=1`)
    } catch (e) {
      setConfirming(false)
      setSaving(false)
      if (e instanceof HttpError) {
        setErrors(e.fieldErrors as ClubFormErrors)
        setFormError(e.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
    }
  }

  if (loadError) {
    return (
      <div className="event-form-page">
        <h1 className="events-title">Edit club</h1>
        <p className="form-alert" role="alert">{loadError}</p>
        <p><Link to={backTo}>Back</Link></p>
      </div>
    )
  }
  if (!club) return <div className="event-form-page"><p className="events-empty">Loading club…</p></div>

  return (
    <div className="event-form-page">
      <p className="events-kicker" lang="en">{user ? ROLE_LABELS[user.role] : ''}</p>
      <h1 className="events-title">Edit club</h1>
      <p className="events-sub">{club.name} · Club Manager: {club.managerName}</p>

      <form className="event-form" onSubmit={handleSubmit} noValidate>
        {formError && <p className="form-alert" role="alert">{formError}</p>}

        <FormField
          id="name"
          label="Club name"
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

        <div className="event-form-actions">
          <Link to={backTo} className="button">Cancel</Link>
          <button type="submit" className="button primary" disabled={unchanged}>Save changes</button>
        </div>
      </form>

      <ConfirmDialog
        open={confirming}
        title="Save changes to this club?"
        confirmLabel="Yes, save changes"
        busyLabel="Saving…"
        busy={saving}
        onConfirm={save}
        onCancel={() => setConfirming(false)}
      >
        <p>Every student will see the new details of “{values.name.trim()}” right away.</p>
      </ConfirmDialog>
    </div>
  )
}

export default EditClubForm
