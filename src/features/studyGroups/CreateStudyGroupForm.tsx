import { useState, type ChangeEvent, type FormEvent } from 'react'
import { FormField } from '@/components/FormField'
import { createStudyGroup } from '@/features/studyGroups/api'
import {
  STUDY_GROUP_LIMITS,
  validateStudyGroup,
  type StudyGroupFormErrors,
  type StudyGroupFormValues,
} from '@/features/studyGroups/validation'
import { HttpError } from '@/lib/http'
import { Link, navigate } from '@/lib/router'
import '@/features/events/events.css'

const EMPTY: StudyGroupFormValues = { name: '', course: '', description: '' }

/**
 * COD-19: a student creates a study group. Name, course/topic and description are required (AC-01); the creator
 * becomes a member (AC-02) and lands on the new group's page (AC-03).
 */
function CreateStudyGroupForm() {
  const [values, setValues] = useState(EMPTY)
  const [errors, setErrors] = useState<StudyGroupFormErrors>({})
  const [formError, setFormError] = useState<string | null>(null)
  const [submitting, setSubmitting] = useState(false)

  const update = (field: keyof StudyGroupFormValues) => (e: ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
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
    const found = validateStudyGroup(values)
    setErrors(found)
    if (Object.keys(found).length > 0) {
      setFormError('Please fix the highlighted fields.')
      return
    }

    setSubmitting(true)
    try {
      const group = await createStudyGroup({
        name: values.name.trim(),
        course: values.course.trim(),
        description: values.description.trim(),
      })
      navigate(`/study-groups/${group.id}?created=1`)
    } catch (e) {
      if (e instanceof HttpError) {
        setErrors(e.fieldErrors as StudyGroupFormErrors)
        setFormError(e.message)
      } else {
        setFormError('Something went wrong. Please try again.')
      }
      setSubmitting(false)
    }
  }

  return (
    <div className="event-form-page">
      <p className="events-kicker" lang="en">Study groups</p>
      <h1 className="events-title">Create a study group</h1>
      <p className="events-sub">Other students can find your group in the list. You are its first member.</p>

      <form className="event-form" onSubmit={handleSubmit} noValidate>
        {formError && <p className="form-alert" role="alert">{formError}</p>}

        <FormField
          id="name"
          label="Group name"
          placeholder="e.g. Calculus study buddies"
          maxLength={STUDY_GROUP_LIMITS.name}
          value={values.name}
          onChange={update('name')}
          error={errors.name}
        />

        <FormField
          id="course"
          label="Course or topic"
          placeholder="e.g. MATH 119 or Linear algebra"
          maxLength={STUDY_GROUP_LIMITS.course}
          value={values.course}
          onChange={update('course')}
          error={errors.course}
        />

        <div className="form-field">
          <label htmlFor="description">Description</label>
          <textarea
            id="description"
            rows={5}
            maxLength={STUDY_GROUP_LIMITS.description}
            placeholder="What you will study, when and where you meet, who should join…"
            value={values.description}
            onChange={update('description')}
            aria-invalid={errors.description ? true : undefined}
            aria-describedby={errors.description ? 'description-error description-count' : 'description-count'}
          />
          <p id="description-count" className="form-hint">
            {values.description.length} / {STUDY_GROUP_LIMITS.description}
          </p>
          {errors.description && <p id="description-error" className="form-error">{errors.description}</p>}
        </div>

        <div className="event-form-actions">
          <Link to="/study-groups" className="button">Cancel</Link>
          <button type="submit" className="button primary" disabled={submitting}>
            {submitting ? 'Creating…' : 'Create study group'}
          </button>
        </div>
      </form>
    </div>
  )
}

export default CreateStudyGroupForm
