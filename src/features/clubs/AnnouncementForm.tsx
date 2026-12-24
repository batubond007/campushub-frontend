import { useState, type ChangeEvent, type FormEvent } from 'react'
import { FormField } from '@/components/FormField'
import type { AnnouncementRequest } from '@/features/clubs/types'
import {
  ANNOUNCEMENT_LIMITS,
  validateAnnouncement,
  type AnnouncementFormErrors,
  type AnnouncementFormValues,
} from '@/features/clubs/validation'
import { HttpError } from '@/lib/http'

interface AnnouncementFormProps {
  /** Unique per form on the page, so the label of each field points at the right input. */
  idPrefix: string
  initial?: AnnouncementFormValues
  submitLabel: string
  busyLabel: string
  /** Sends the trimmed values; throw to show the error in the form. */
  onSubmit: (values: AnnouncementRequest) => Promise<void>
  onCancel?: () => void
}

const EMPTY: AnnouncementFormValues = { title: '', body: '' }

/** COD-16: the Club Manager's form to post a new announcement or edit one (AC-02, AC-04). */
function AnnouncementForm({ idPrefix, initial = EMPTY, submitLabel, busyLabel, onSubmit, onCancel }: AnnouncementFormProps) {
  const [values, setValues] = useState<AnnouncementFormValues>(initial)
  const [errors, setErrors] = useState<AnnouncementFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [saving, setSaving] = useState(false)

  const update = (field: keyof AnnouncementFormValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const value = e.target.value
    setValues((current) => ({ ...current, [field]: value }))
    if (errors[field]) {
      const remaining = { ...errors, [field]: undefined }
      setErrors(remaining)
      if (!Object.values(remaining).some(Boolean)) setFormError(null)
    }
  }

  const unchanged = values.title.trim() === initial.title.trim() && values.body.trim() === initial.body.trim()

  async function handleSubmit(event: FormEvent) {
    event.preventDefault()
    setFormError(null)
    const found = validateAnnouncement(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields.')
      return
    }
    setSaving(true)
    try {
      await onSubmit({ title: values.title.trim(), body: values.body.trim() })
      // A new announcement: empty the form for the next one. (An edited one closes its form instead.)
      if (!onCancel) setValues(EMPTY)
    } catch (e) {
      if (e instanceof HttpError) {
        setErrors(e.fieldErrors as AnnouncementFormErrors)
        setFormError(e.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
    } finally {
      setSaving(false)
    }
  }

  const bodyId = `${idPrefix}-body`
  return (
    <form className="announcement-form" onSubmit={handleSubmit} noValidate>
      {formError && <p className="form-alert" role="alert">{formError}</p>}

      <FormField
        id={`${idPrefix}-title`}
        label="Title"
        maxLength={ANNOUNCEMENT_LIMITS.title}
        value={values.title}
        onChange={update('title')}
        error={errors.title}
      />

      <div className="form-field">
        <label htmlFor={bodyId}>Announcement</label>
        <textarea
          id={bodyId}
          rows={4}
          maxLength={ANNOUNCEMENT_LIMITS.body}
          value={values.body}
          onChange={update('body')}
          aria-invalid={errors.body ? true : undefined}
          aria-describedby={errors.body ? `${bodyId}-error ${bodyId}-count` : `${bodyId}-count`}
        />
        <p id={`${bodyId}-count`} className="form-hint">
          {values.body.length} / {ANNOUNCEMENT_LIMITS.body} · Leave a blank line between paragraphs.
        </p>
        {errors.body && <p id={`${bodyId}-error`} className="form-error">{errors.body}</p>}
      </div>

      <div className="event-form-actions">
        {onCancel && (
          <button type="button" className="button" onClick={onCancel} disabled={saving}>
            Cancel
          </button>
        )}
        <button type="submit" className="button primary" disabled={saving || (onCancel !== undefined && unchanged)}>
          {saving ? busyLabel : submitLabel}
        </button>
      </div>
    </form>
  )
}

export default AnnouncementForm
