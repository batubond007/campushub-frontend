import { useEffect, useState, type FormEvent } from 'react'
import ConfirmDialog from '@/components/ConfirmDialog'
import { useAuth } from '@/features/auth/AuthContext'
import { ROLE_LABELS } from '@/features/auth/roles'
import type { Page } from '@/features/events/types'
import { changeUserRole, changeUserStatus, listUsers } from '@/features/users/api'
import type { AssignableRole, UserAccount } from '@/features/users/types'
import { HttpError } from '@/lib/http'
import '@/features/events/events.css'
import '@/features/clubs/clubs.css'
import '@/features/users/users.css'

const PAGE_SIZE = 20

/** The roles a System Admin can give, in the order of the list. */
const ASSIGNABLE_ROLES: AssignableRole[] = ['STUDENT', 'UNIVERSITY_ADMIN', 'SYSTEM_ADMIN']

/** What the new role allows, shown before the change is saved. */
const ROLE_EFFECTS: Record<AssignableRole, string> = {
  STUDENT: 'They lose the rights of their current role and use CampusHub as a student.',
  UNIVERSITY_ADMIN: 'They can create, edit and delete campus events and clubs.',
  SYSTEM_ADMIN: 'They can manage every user’s role and account, like you.',
}

/** Why an account cannot be changed here, or null when it can (the same rules as the backend). */
function lockReason(account: UserAccount, myId: number | undefined): string | null {
  if (account.id === myId) return 'This is your own account.'
  if (account.developerAdmin) return 'Developer Admins are set in the server configuration.'
  if (account.status === 'PENDING_VERIFICATION') return 'This user has not verified their e-mail yet.'
  return null
}

/** The change waiting for "Are you sure?". */
type PendingChange =
  | { kind: 'role'; account: UserAccount; role: AssignableRole }
  | { kind: 'status'; account: UserAccount; status: 'ACTIVE' | 'DISABLED' }

function successMessage(change: PendingChange, updated: UserAccount) {
  if (change.kind === 'role') {
    return `${updated.fullName} is now a ${ROLE_LABELS[updated.role]}. The new role applies from their next log-in, at the latest within 15 minutes.`
  }
  return updated.status === 'DISABLED'
    ? `${updated.fullName}’s account is disabled. They are logged out everywhere within 15 minutes.`
    : `${updated.fullName}’s account is enabled again. They can log in with their password.`
}

/**
 * COD-13 / US-05: user and role management for System Admins (and Developer Admins, COD-133). Search by name or
 * e-mail, change a role (Student, University Admin, System Admin) and disable or enable an account; every change
 * asks "Are you sure?" first. Club Managers are assigned on the club pages, so their role is not changed here; own,
 * Developer Admin and unverified accounts cannot be changed either (the backend refuses them too).
 */
function UserList() {
  const { user } = useAuth()
  const [text, setText] = useState('')
  const [query, setQuery] = useState('')
  const [page, setPage] = useState(0)
  const [result, setResult] = useState<Page<UserAccount> | null>(null)
  const [error, setError] = useState<string | null>(null)

  const [pending, setPending] = useState<PendingChange | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveError, setSaveError] = useState<string | null>(null)
  const [done, setDone] = useState<string | null>(null)

  // Search as the admin types (a short pause first, so not every key press is a request), from the first page.
  useEffect(() => {
    const timer = window.setTimeout(() => {
      setQuery(text.trim())
      setPage(0)
    }, 300)
    return () => window.clearTimeout(timer)
  }, [text])

  useEffect(() => {
    let cancelled = false
    listUsers(query, page, PAGE_SIZE)
      .then((found) => {
        if (cancelled) return
        setResult(found)
        setError(null)
      })
      .catch((e) => !cancelled && setError(e instanceof HttpError ? e.message : 'Could not load users.'))
    return () => {
      cancelled = true
    }
  }, [query, page])

  function handleSearch(event: FormEvent) {
    event.preventDefault()
    setQuery(text.trim())
    setPage(0)
  }

  function ask(change: PendingChange) {
    setSaveError(null)
    setPending(change)
  }

  async function confirm() {
    if (!pending) return
    setSaving(true)
    setSaveError(null)
    try {
      const updated =
        pending.kind === 'role'
          ? await changeUserRole(pending.account.id, { role: pending.role })
          : await changeUserStatus(pending.account.id, { status: pending.status })
      setResult((current) =>
        current && { ...current, content: current.content.map((a) => (a.id === updated.id ? updated : a)) },
      )
      setDone(successMessage(pending, updated))
      setPending(null)
    } catch (e) {
      setSaveError(e instanceof HttpError ? e.message : 'Could not save the change. Please try again.')
    } finally {
      setSaving(false)
    }
  }

  const first = result && result.totalElements > 0 ? result.page * result.size + 1 : 0
  const last = result ? Math.min((result.page + 1) * result.size, result.totalElements) : 0

  return (
    <div className="events">
      <header className="events-header">
        <div>
          <p className="events-kicker" lang="en">Administration</p>
          <h1 className="events-title">Users</h1>
          <p className="events-sub">Find an account, change its role, or disable it.</p>
        </div>
      </header>

      <form className="user-search" role="search" onSubmit={handleSearch}>
        <label>
          Search by name or e-mail
          <input type="search" value={text} onChange={(e) => setText(e.target.value)} placeholder="e.g. ayse.yilmaz" />
        </label>
        <button type="submit" className="button">Search</button>
      </form>

      {done && <p className="form-success" role="status">{done}</p>}
      {error && <p className="form-alert" role="alert">{error}</p>}

      {!result && !error && <p className="events-empty">Loading users…</p>}
      {result && result.content.length === 0 && (
        <p className="events-empty">{query ? `No account matches “${query}”.` : 'There are no accounts yet.'}</p>
      )}
      {result && result.content.length > 0 && (
        <>
          <p className="pagination-summary" aria-live="polite">
            Showing {first}–{last} of {result.totalElements} {result.totalElements === 1 ? 'account' : 'accounts'}
          </p>
          <ul className="user-list">
            {result.content.map((account) => {
              const lock = lockReason(account, user?.id)
              const clubManager = account.role === 'CLUB_MANAGER'
              return (
                <li key={account.id} className={`user-row${account.status === 'DISABLED' ? ' is-disabled' : ''}`}>
                  <span className="club-avatar user-avatar" aria-hidden="true">
                    {account.fullName.trim()[0]?.toLocaleUpperCase('tr-TR')}
                  </span>
                  <div className="user-main">
                    <p className="user-name">
                      {account.fullName}
                      {account.id === user?.id && <span className="user-badge">You</span>}
                    </p>
                    <p className="user-email">{account.email}</p>
                    {account.status !== 'ACTIVE' && (
                      <p className="user-badges">
                        {account.status === 'DISABLED' && <span className="user-badge is-disabled">Disabled</span>}
                        {account.status === 'PENDING_VERIFICATION' && <span className="user-badge">Not verified</span>}
                      </p>
                    )}
                  </div>

                  <div className="user-controls">
                    {lock || clubManager ? (
                      // A Developer Admin acts with that role, whatever their stored role is (COD-133).
                      <p className="user-role">{account.developerAdmin ? 'Developer Admin' : ROLE_LABELS[account.role]}</p>
                    ) : (
                      <label className="user-role-select">
                        <span className="visually-hidden">Role of {account.fullName}</span>
                        <select
                          value={account.role}
                          onChange={(e) => {
                            const role = e.target.value as AssignableRole
                            if (role !== account.role) ask({ kind: 'role', account, role })
                          }}
                        >
                          {ASSIGNABLE_ROLES.map((role) => (
                            <option key={role} value={role}>{ROLE_LABELS[role]}</option>
                          ))}
                        </select>
                      </label>
                    )}
                    {!lock && (
                      <button
                        type="button"
                        className={`club-action${account.status === 'ACTIVE' ? ' danger' : ''}`}
                        onClick={() =>
                          ask({ kind: 'status', account, status: account.status === 'ACTIVE' ? 'DISABLED' : 'ACTIVE' })
                        }
                      >
                        {account.status === 'ACTIVE' ? 'Disable' : 'Enable'}
                        <span className="visually-hidden"> {account.fullName}</span>
                      </button>
                    )}
                    {(lock || clubManager) && (
                      <p className="user-note">{lock ?? 'A Club Manager’s role is changed on the club pages.'}</p>
                    )}
                  </div>
                </li>
              )
            })}
          </ul>
          {result.totalPages > 1 && (
            <nav className="user-pager" aria-label="Pages">
              <button type="button" className="button" disabled={page === 0} onClick={() => setPage(page - 1)}>
                ‹ Previous
              </button>
              <span>Page {page + 1} of {result.totalPages}</span>
              <button
                type="button"
                className="button"
                disabled={page + 1 >= result.totalPages}
                onClick={() => setPage(page + 1)}
              >
                Next ›
              </button>
            </nav>
          )}
        </>
      )}

      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.kind === 'role'
            ? `Make ${pending.account.fullName} a ${ROLE_LABELS[pending.role]}?`
            : pending?.status === 'DISABLED'
              ? `Disable ${pending.account.fullName}’s account?`
              : `Enable ${pending?.account.fullName ?? ''}’s account again?`
        }
        confirmLabel={pending?.kind === 'role' ? 'Yes, change the role' : pending?.status === 'DISABLED' ? 'Yes, disable' : 'Yes, enable'}
        busyLabel="Saving…"
        danger={pending?.kind === 'status' && pending.status === 'DISABLED'}
        busy={saving}
        error={saveError}
        onConfirm={confirm}
        onCancel={() => setPending(null)}
      >
        {pending?.kind === 'role' && (
          <>
            <p>{ROLE_EFFECTS[pending.role]}</p>
            <p>The new role applies from their next log-in, at the latest within 15 minutes.</p>
          </>
        )}
        {pending?.kind === 'status' && pending.status === 'DISABLED' && (
          <p>
            They can no longer log in, and they are logged out on every device within 15 minutes. You can enable the
            account again later.
          </p>
        )}
        {pending?.kind === 'status' && pending.status === 'ACTIVE' && <p>They can log in again with their password.</p>}
      </ConfirmDialog>
    </div>
  )
}

export default UserList
