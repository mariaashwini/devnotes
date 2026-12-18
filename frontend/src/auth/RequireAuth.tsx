import type { ReactNode } from 'react'
import { Navigate, useLocation } from 'react-router-dom'
import { loginPathFor } from '../utils/redirect.ts'
import { useAuth } from './useAuth.ts'

/**
 * Shows its children only to signed-in users. Visitors go to the sign-in
 * page, which brings them back here afterwards.
 *
 * This only hides screens; the backend still checks the token on every
 * write, so it is not the security check itself.
 */
export default function RequireAuth({ children }: { children: ReactNode }) {
  const { user } = useAuth()
  const location = useLocation()

  if (!user) {
    const currentPath = location.pathname + location.search
    return <Navigate to={loginPathFor(currentPath)} replace />
  }
  return children
}
