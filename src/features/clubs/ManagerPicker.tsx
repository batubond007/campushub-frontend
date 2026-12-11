import { useEffect, useId, useRef, useState, type KeyboardEvent } from 'react'
import { searchManagerCandidates } from '@/features/clubs/api'
import type { ManagerCandidate } from '@/features/clubs/types'

interface ManagerPickerProps {
  /** Defaults to "Student". */
  label?: string
  /** The e-mail sent as managerEmail: the picked student's, or what was typed. */
  value: string
  onChange: (email: string) => void
  /** Called with the student picked from the list, and with null once the text is edited again. */
  onPick?: (candidate: ManagerCandidate | null) => void
  error?: string
}

/**
 * COD-119: the Club Manager field of Create club and Change Club Manager. Typing a name or an e-mail lists the verified students who
 * do not manage a club yet (from the backend); picking one fills in their e-mail. A full e-mail can also be typed.
 * ARIA combobox pattern: arrow keys move through the list, Enter picks, Escape closes.
 */
function ManagerPicker({ label = 'Student', value, onChange, onPick, error }: ManagerPickerProps) {
  const id = useId()
  const listId = `${id}-list`
  const [open, setOpen] = useState(false)
  const [results, setResults] = useState<ManagerCandidate[] | null>(null)
  const [loadError, setLoadError] = useState(false)
  const [active, setActive] = useState(-1)
  const [picked, setPicked] = useState<ManagerCandidate | null>(null)
  const blurTimer = useRef<number>(undefined)

  // Search as the admin types (a short pause first, so not every key press is a request).
  useEffect(() => {
    if (!open) return
    let cancelled = false
    const timer = window.setTimeout(() => {
      searchManagerCandidates(value)
        .then((found) => {
          if (cancelled) return
          setResults(found)
          setLoadError(false)
          setActive(-1)
        })
        .catch(() => !cancelled && setLoadError(true))
    }, 200)
    return () => {
      cancelled = true
      window.clearTimeout(timer)
    }
  }, [value, open])

  function pick(candidate: ManagerCandidate) {
    setPicked(candidate)
    onChange(candidate.email)
    onPick?.(candidate)
    setOpen(false)
  }

  function handleKeyDown(event: KeyboardEvent<HTMLInputElement>) {
    const count = results?.length ?? 0
    if (event.key === 'ArrowDown') {
      event.preventDefault()
      setOpen(true)
      if (count) setActive((i) => (i + 1) % count)
    } else if (event.key === 'ArrowUp') {
      event.preventDefault()
      if (count) setActive((i) => (i <= 0 ? count - 1 : i - 1))
    } else if (event.key === 'Enter' && open && results && active >= 0) {
      event.preventDefault() // pick, do not submit the form
      pick(results[active])
    } else if (event.key === 'Escape') {
      setOpen(false)
    }
  }

  const showList = open && (results !== null || loadError)
  const describedBy = [`${id}-hint`, error ? `${id}-error` : ''].filter(Boolean).join(' ')

  return (
    <div className="form-field manager-picker">
      <label htmlFor={id}>{label}</label>
      <input
        id={id}
        type="text"
        role="combobox"
        autoComplete="off"
        placeholder="Search a student by name or e-mail"
        aria-autocomplete="list"
        aria-expanded={showList}
        aria-controls={listId}
        aria-activedescendant={showList && active >= 0 ? `${listId}-${active}` : undefined}
        aria-invalid={error ? true : undefined}
        aria-describedby={describedBy}
        value={value}
        onChange={(e) => {
          setPicked(null)
          onPick?.(null)
          onChange(e.target.value)
          setOpen(true)
        }}
        onFocus={() => setOpen(true)}
        // Wait a moment, so a click on the list still lands before it closes.
        onBlur={() => (blurTimer.current = window.setTimeout(() => setOpen(false), 150))}
        onKeyDown={handleKeyDown}
      />

      {showList && (
        <ul id={listId} role="listbox" className="manager-options" aria-label="Students">
          {loadError && <li className="manager-empty">Could not load students. Type the full e-mail instead.</li>}
          {!loadError && results?.length === 0 && (
            <li className="manager-empty">
              No verified student without a club matches. The student must sign up and verify their e-mail first.
            </li>
          )}
          {!loadError &&
            results?.map((candidate, index) => (
              <li
                key={candidate.id}
                id={`${listId}-${index}`}
                role="option"
                aria-selected={index === active}
                className={`manager-option${index === active ? ' is-active' : ''}`}
                onMouseDown={(e) => e.preventDefault()} // keep focus in the input
                onClick={() => pick(candidate)}
                onMouseEnter={() => setActive(index)}
              >
                <span className="manager-option-avatar" aria-hidden="true">
                  {candidate.fullName.trim()[0]?.toLocaleUpperCase('tr-TR')}
                </span>
                <span className="manager-option-text">
                  <span className="manager-option-name">{candidate.fullName}</span>
                  <span className="manager-option-email">{candidate.email}</span>
                </span>
              </li>
            ))}
        </ul>
      )}

      <div id={`${id}-hint`} className="form-hint">
        {picked ? (
          <>Selected: <strong>{picked.fullName}</strong> becomes the Club Manager.</>
        ) : (
          'Only verified students who do not manage a club yet are listed.'
        )}
      </div>
      {error && <p id={`${id}-error`} className="form-error">{error}</p>}
    </div>
  )
}

export default ManagerPicker
