import { useEffect, useState, type FormEvent } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { changeClubManager, getClub } from '@/features/clubs/api'
import ManagerPicker from '@/features/clubs/ManagerPicker'
import type { Club } from '@/features/clubs/types'
import { validateManagerEmail } from '@/features/clubs/validation'
import { HttpError } from '@/lib/http'
import { Link, navigate } from '@/lib/router'
import '@/features/events/events.css'
import '@/features/clubs/clubs.css'

/**
 * COD-119: a University Admin gives a club a new Club Manager. The new student becomes Club Manager, the previous
 * one goes back to Student, and the club moves from the previous manager's profile to the new one's.
 */
function ChangeManagerForm({ id }: { id: string }) {
  const [club, setClub] = useState<Club | null>(null)
  const [loadError, setLoadError] = useState<string | null>(null)
  const [email, setEmail] = useState('')
  const [error, setError] = useState<string | undefined>()
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)
  const [confirming, setConfirming] = useState(false)
  // Name of the student picked from the list, for the "Are you sure?" text.
  const [pickedName, setPickedName] = useState<string | null>(null)

  useEffect(() => {
    let cancelled = false
    getClub(id)
      .then((found) => !cancelled && setClub(found))
      .catch((e) => !cancelled && setLoadError(e instanceof HttpError ? e.message : 'Could not load this club.'))
    return () => {
      cancelled = true
    }
  }, [id])

  // Change: check the e-mail (same rules as on Create club), then ask before sending anything.
  function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const found = validateManagerEmail(email)
    setError(found)
    if (found) {
      setFormError('Please fix the highlighted fields.')
      return
    }
    setConfirming(true)
  }

  async function save() {
    if (!club) return
    setSubmitting(true)
    try {
      await changeClubManager(club.id, { managerEmail: email.trim().toLowerCase() })
      navigate(`/clubs?updated=${club.id}`)
    } catch (e) {
      setConfirming(false)
      if (e instanceof HttpError) {
        setError(e.fieldErrors.managerEmail)
        setFormError(e.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
      setSubmitting(false)
    }
  }

  if (loadError) {
    return (
      <div className="event-form-page">
        <h1 className="events-title">Change Club Manager</h1>
        <p className="form-alert" role="alert">{loadError}</p>
        <p><Link to="/clubs">Back to clubs</Link></p>
      </div>
    )
  }
  if (!club) return <div className="event-form-page"><p className="events-empty">Loading club…</p></div>

  return (
    <div className="event-form-page">
      <p className="events-kicker" lang="en">University Admin</p>
      <h1 className="events-title">Change Club Manager</h1>
      <p className="events-sub">{club.name}</p>

      <form className="event-form" onSubmit={handleSubmit} noValidate>
        {formError && <p className="form-alert" role="alert">{formError}</p>}

        <div className="form-field">
          <p className="current-manager-label">Current Club Manager</p>
          <div className="current-manager">
            <span className="manager-option-avatar" aria-hidden="true">
              {club.managerName.trim()[0]?.toLocaleUpperCase('tr-TR')}
            </span>
            <p>{club.managerName}</p>
          </div>
        </div>

        <ManagerPicker
          label="New Club Manager"
          value={email}
          onPick={(candidate) => setPickedName(candidate?.fullName ?? null)}
          onChange={(value) => {
            setEmail(value)
            if (error) {
              setError(undefined)
              setFormError(null)
            }
          }}
          error={error}
        />

        <p className="form-hint">
          {club.managerName} goes back to being a Student, and the club moves from their profile to the new
          Club Manager’s profile.
        </p>

        <div className="event-form-actions">
          <Link to="/clubs" className="button">Cancel</Link>
          <button type="submit" className="button primary">Change Club Manager</button>
        </div>
      </form>

      <ConfirmDialog
        open={confirming}
        title="Change the Club Manager?"
        confirmLabel="Yes, change"
        busyLabel="Saving…"
        busy={submitting}
        onConfirm={save}
        onCancel={() => setConfirming(false)}
      >
        <p>
          {pickedName ?? email.trim()} becomes the Club Manager of “{club.name}”. {club.managerName} goes back to
          being a Student and no longer sees this club on their profile.
        </p>
      </ConfirmDialog>
    </div>
  )
}

export default ChangeManagerForm
