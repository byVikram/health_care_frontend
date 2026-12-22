// src/components/common/NoBackGuard.tsx
//
// Browser history rules for the whole app (admin pages are left alone):
//
//  1. FORWARD IS DEAD AFTER BACK. When the user presses the browser's Back, the pages they came from must not be re-opened with
//     Forward. A browser drops its forward entries whenever a new entry is pushed, so on every Back we push a copy of the page we
//     landed on ("dup" entry, marked in history.state). The dup is invisible to the user: pressing Back on a dup hops over its
//     original to the page before it, and arriving on a dup from above is rebuilt into one dup again, so the stack never grows.
//  2. LOCKED PAGES. A page opened by a back / "Back to home" control (`NO_BACK`, state.noBack) keeps the user on it when they press
//     Back: the guard puts a copy back every time.
//
// React Router only reads `usr`, `key` and `idx` from history.state, so the extra `dup` field is ignored by it.
import { useEffect, useRef } from 'react'
import { useLocation, useNavigationType } from 'react-router-dom'

interface HistoryState {
	idx?: number
	key?: string
	dup?: boolean
	/** Our own running position of the entry in this tab's history (idx is not unique: a copy shares its original's). */
	pos?: number
	usr?: { noBack?: boolean } | null
}

const readState = () => {
	const s = (window.history.state as HistoryState | null) ?? {}
	return { idx: s.idx ?? 0, dup: Boolean(s.dup), noBack: Boolean(s.usr?.noBack), pos: s.pos ?? 0 }
}

const pushDup = () => {
	const s = (window.history.state as HistoryState | null) ?? {}
	window.history.pushState({ ...s, dup: true, pos: (s.pos ?? 0) + 1, key: `d${Math.random().toString(36).slice(2, 8)}` }, '', window.location.href)
}

export default function NoBackGuard() {
	const { key } = useLocation()
	const navType = useNavigationType()
	const prev = useRef({ idx: 0, dup: false, pos: 0 })
	const rebuilding = useRef(false)

	const sync = () => {
		const { idx, dup, pos } = readState()
		prev.current = { idx, dup, pos }
	}

	// every router-made navigation (push / replace / link click) moves the "current entry" along
	// (Back / Forward are handled by the popstate listener below, which needs the entry the user came FROM)
	useEffect(() => {
		if (navType === 'POP') return
		// stamp the entry the router just made with its position: one more than the entry it came from (a replace keeps it)
		const s = (window.history.state as HistoryState | null) ?? {}
		const pos = navType === 'PUSH' ? prev.current.pos + 1 : prev.current.pos
		if (s.pos !== pos) window.history.replaceState({ ...s, pos }, '')
		sync()
	}, [key, navType])

	useEffect(() => {
		sync()
		const onPop = () => {
			if (window.location.pathname.startsWith('/admin')) {
				sync()
				return
			}
			const cur = readState()
			const p = prev.current
			const wentBack = cur.idx < p.idx || (cur.idx === p.idx && p.dup && !cur.dup)

			if (cur.noBack) {
				// locked page: Back keeps the user here
				if (wentBack || (cur.dup && cur.idx < p.idx)) pushDup()
				sync()
				return
			}

			if (cur.dup) {
				// landed on a copy from a page above it: go to the original and rebuild a single copy there
				sync()
				if (p.idx > cur.idx) {
					rebuilding.current = true
					window.history.back()
				}
				return
			}

			if (!wentBack) {
				sync()
				return
			}

			if (rebuilding.current) {
				rebuilding.current = false
				pushDup()
			} else if (cur.idx === p.idx && p.dup) {
				// the user pressed Back on a copy: hop over its original to the page before it
				sync()
				window.history.back()
				return
			} else {
				pushDup()
			}
			sync()
		}
		window.addEventListener('popstate', onPop)
		return () => window.removeEventListener('popstate', onPop)
	}, [])

	return null
}
