import { useEffect, type ReactNode } from 'react'
import { useAuth } from '@/features/auth/AuthContext'
import { pageAfterLogin } from '@/features/auth/pageAfterLogin'
import { getQueryParam, navigate, usePath } from '@/lib/router'

/**
 * For Log in / Sign up / Verify: a student who is signed in goes on to the page they wanted
 * (?next=…) or to the home page. This also handles the redirect right after a successful login.
 */
function RedirectIfSignedIn({ children }: { children: ReactNode }) {
  const { status } = useAuth()
  const path = usePath()

  useEffect(() => {
    if (status === 'signedIn') navigate(pageAfterLogin(getQueryParam('next')), { replace: true })
  }, [status, path])

  // Nothing while loading, so a signed-in student does not see the form flash before the redirect.
  return status === 'signedOut' ? <>{children}</> : null
}

export default RedirectIfSignedIn
