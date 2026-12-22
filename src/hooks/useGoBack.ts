// src/hooks/useGoBack.ts
//
// Back arrows and "home" links that stay inside the user's own flow.
//
// `navigate(-1)` goes to whatever the browser had before, which is nothing useful when the page was opened in a new tab or
// after a refresh, and can be the public landing page or the login screen. A hard-coded `navigate('/')` is worse: `/` is
// the public / patient landing page, not a doctor's dashboard. These helpers fix both:
//   - useGoBack()   steps back when this app has an earlier page, otherwise goes to the user's home;
//   - useHomePath() is the portal (the dashboard for every signed-in persona) or the public landing page when signed out.
import { useCallback, useEffect } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import type { NavigateOptions } from 'react-router-dom'
import { useAuth } from './useAuth'
import { ROUTES } from '../constants/routes'

/** Options for back / home controls: replace the page being left and lock Back on the target (see NoBackGuard). */
export const NO_BACK: NavigateOptions = { replace: true, state: { noBack: true } }

/** The user's home: the portal when signed in (patient, doctor, radiology), the landing page when not. */
export function useHomePath(): string {
	const { accessToken } = useAuth()
	return accessToken ? ROUTES.PORTAL.HOME : ROUTES.ROOT
}

/** A function for back arrows: always goes to `fallback` (default: the user's home), never to the previous page. It REPLACES the current history entry (like "Back to home"), so the browser's back button cannot return to the page the user just left. */
export function useGoBack(fallback?: string): () => void {
	const navigate = useNavigate()
	const home = useHomePath()

	return useCallback(() => {
		navigate(fallback ?? home, NO_BACK)
	}, [navigate, home, fallback])
}

const CONSUMED_KEY = 'one_shot_pages_left'
const readConsumed = (): string[] => {
	try {
		return JSON.parse(sessionStorage.getItem(CONSUMED_KEY) ?? '[]') as string[]
	} catch {
		return []
	}
}

/**
 * For one-time pages such as "Appointment confirmed". When the user leaves the page, that history entry is marked as used; if they
 * come back to it with Back or Forward they are sent to their home instead, so the page cannot be re-opened that way.
 * (A refresh still works.)
 */
export function useOneShotPage(): void {
	const { key } = useLocation()
	const navigate = useNavigate()
	const home = useHomePath()

	useEffect(() => {
		if (readConsumed().includes(key)) {
			navigate(home, NO_BACK)
			return
		}
		// React Router has already moved on by the time a popstate listener runs, so the exit is caught on unmount: when this
		// effect is cleaned up and the browser's entry is no longer this one, the user has left the page.
		return () => {
			if (key !== 'default' && (window.history.state as { key?: string } | null)?.key !== key) {
				sessionStorage.setItem(CONSUMED_KEY, JSON.stringify([...readConsumed(), key]))
			}
		}
	}, [key, home, navigate])
}
