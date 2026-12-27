import { useState } from 'react'
import { joinClub, leaveClub } from '@/features/clubs/api'
import { memberCountText } from '@/features/clubs/membership'
import type { ClubDetail } from '@/features/clubs/types'
import { HttpError } from '@/lib/http'

/**
 * COD-18 / US-10 on the club page: "Join club" (AC-02), which turns into "Leave club" once joined (AC-03).
 * Leaving asks first. `canJoin` is false for admins, who only see how many members the club has.
 */
function MembershipPanel({
  club,
  canJoin,
  onChange,
}: {
  club: ClubDetail
  canJoin: boolean
  onChange: (club: ClubDetail) => void
}) {
  const [busy, setBusy] = useState(false)
  const [confirmingLeave, setConfirmingLeave] = useState(false)
  const [message, setMessage] = useState<{ kind: 'success' | 'error'; text: string } | null>(null)

  async function run(action: 'join' | 'leave') {
    setBusy(true)
    setMessage(null)
    try {
      const updated = action === 'join' ? await joinClub(club.id) : await leaveClub(club.id)
      onChange(updated)
      setConfirmingLeave(false)
      setMessage({
        kind: 'success',
        text: action === 'join' ? `You joined ${updated.name}.` : `You left ${updated.name}.`,
      })
    } catch (e) {
      if (e instanceof HttpError && e.code === 'ALREADY_JOINED') {
        // Joined in another tab: show the club as joined (AC-02: not twice).
        onChange({ ...club, member: true })
      }
      setConfirmingLeave(false)
      setMessage({ kind: 'error', text: e instanceof HttpError ? e.message : 'Something went wrong. Please try again.' })
    } finally {
      setBusy(false)
    }
  }

  return (
    <section className="participation" aria-labelledby="membership-title">
      <div className="participation-row">
        <div>
          <h2 id="membership-title" className="participation-title">
            {canJoin && club.member ? 'You’re a member' : 'Members'}
          </h2>
          <p className="participation-count">{memberCountText(club.memberCount)}</p>
          {canJoin && club.member && <p className="event-attending">✓ Member</p>}
        </div>

        {canJoin && !club.member && (
          <button type="button" className="button primary" onClick={() => run('join')} disabled={busy}>
            {busy ? 'Joining…' : 'Join club'}
          </button>
        )}
        {canJoin && club.member && !confirmingLeave && (
          <button type="button" className="button danger" onClick={() => setConfirmingLeave(true)} disabled={busy}>
            Leave club
          </button>
        )}
      </div>

      {confirmingLeave && (
        <div className="confirm-box" role="alertdialog" aria-labelledby="leave-title" aria-describedby="leave-text">
          <p id="leave-title" className="confirm-title">Leave {club.name}?</p>
          <p id="leave-text">You will no longer be a member of this club. You can join again later.</p>
          <div className="confirm-actions">
            <button type="button" className="button" onClick={() => setConfirmingLeave(false)} disabled={busy} autoFocus>
              Stay a member
            </button>
            <button type="button" className="button danger solid" onClick={() => run('leave')} disabled={busy}>
              {busy ? 'Leaving…' : 'Leave club'}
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

export default MembershipPanel
