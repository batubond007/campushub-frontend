import { useState } from 'react'
import { cancelParticipation, joinEvent } from '@/features/events/api'
import type { EventDetail } from '@/features/events/types'
import { HttpError } from '@/lib/http'

const people = (n: number) => (n === 1 ? '1 student is attending' : `${n} students are attending`)

/**
 * COD-15 / US-07 on the event page: "Join" (AC-01), which turns into "Cancel participation" once joined
 * (AC-02, AC-04). Joining closes 12 hours before the start (`joinable`); cancelling stays open until the event
 * ends. `canJoin` is false for University Admins, who only see how many students are attending.
 */
function ParticipationPanel({
  event,
  canJoin,
  onChange,
}: {
  event: EventDetail
  canJoin: boolean
  onChange: (event: EventDetail) => void
}) {
  const [busy, setBusy] = useState(false)
  const [confirmingCancel, setConfirmingCancel] = useState(false)
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  async function run(action: 'join' | 'cancel') {
    setBusy(true)
    setMessage(null)
    try {
      const updated = action === 'join' ? await joinEvent(event.id) : await cancelParticipation(event.id)
      onChange(updated)
      setConfirmingCancel(false)
      setMessage({
        kind: 'success',
        text: action === 'join' ? 'You have joined this event.' : 'Your participation was cancelled.',
      })
    } catch (e) {
      if (e instanceof HttpError && e.code === 'ALREADY_JOINED') {
        // Joined in another tab: show the event as joined (AC-03).
        onChange({ ...event, attending: true })
      } else if (e instanceof HttpError && e.code === 'EVENT_ENDED') {
        onChange({ ...event, ended: true, joinable: false })
      } else if (e instanceof HttpError && e.code === 'EVENT_JOIN_CLOSED') {
        onChange({ ...event, joinable: false })
      }
      setConfirmingCancel(false)
      setMessage({ kind: 'error', text: e instanceof HttpError ? e.message : 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="participation" aria-labelledby="participation-title">
      <div className="participation-row">
        <div>
          <h2 id="participation-title" className="participation-title">
            {canJoin && event.attending ? (event.ended ? 'You attended this event' : 'You’re attending') : 'Participation'}
          </h2>
          <p className="participation-count">{event.participantCount === 0 ? 'No one has joined yet.' : people(event.participantCount)}</p>
          {canJoin && event.attending && <p className="event-attending">✓ Attending</p>}
        </div>

        {canJoin && event.joinable && !event.attending && (
          <button type="button" className="button primary" onClick={() => run('join')} disabled={busy}>
            {busy ? 'Joining…' : 'Join'}
          </button>
        )}
        {canJoin && !event.ended && event.attending && !confirmingCancel && (
          <button type="button" className="button danger" onClick={() => setConfirmingCancel(true)} disabled={busy}>
            Cancel participation
          </button>
        )}
        {canJoin && !event.joinable && !event.attending && (
          <button type="button" className="button primary" disabled>Join</button>
        )}
      </div>

      {canJoin && !event.joinable && !event.attending && (
        <p className="participation-note">
          {event.ended
            ? 'This event has ended, so it can no longer be joined.'
            : 'Joining closed 12 hours before the event starts.'}
        </p>
      )}

      {confirmingCancel && (
        <div className="confirm-box" role="alertdialog" aria-labelledby="cancel-title" aria-describedby="cancel-text">
          <p id="cancel-title" className="confirm-title">Cancel your participation?</p>
          <p id="cancel-text">“{event.title}” will be removed from your I’m Attending list. You can join again later.</p>
          <div className="confirm-actions">
            <button type="button" className="button" onClick={() => setConfirmingCancel(false)} disabled={busy} autoFocus>
              Keep my place
            </button>
            <button type="button" className="button danger solid" onClick={() => run('cancel')} disabled={busy}>
              {busy ? 'Cancelling…' : 'Cancel participation'}
            </button>
          </div>
        </div>
      )}

      {message && (
        <p className={message.kind === 'success' ? 'form-success' : 'form-alert'} role={message.kind === 'success' ? 'status' : 'alert'}>
          {message.text}
        </p>
      )}
    </section>
  )
}

export default ParticipationPanel
