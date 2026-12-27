/** COD-150: the CampusHub home page opens after logging in, not the account page. */
const DEFAULT_PAGE = '/'

const GUEST_PAGES = ['/login', '/signup', '/verify']

/**
 * Where a signed-in student goes from Log in / Sign up / Verify: the page they wanted (?next=…) or the home page.
 * Only accept in-app paths for ?next=, so a link cannot send students to another site after login,
 * and never a guest page, which would send a signed-in student round in circles.
 */
export function pageAfterLogin(next: string | null) {
  if (!next || !next.startsWith('/') || next.startsWith('//')) return DEFAULT_PAGE
  return GUEST_PAGES.includes(next.split('?')[0]) ? DEFAULT_PAGE : next
}
