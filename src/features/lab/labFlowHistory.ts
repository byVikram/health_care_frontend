// src/features/lab/labFlowHistory.ts
//
// Keeps the browser history clean once a lab test is booked. While booking, the history holds the lab pages (lab home, cart, review).
// After the order is placed they are of no use (Back would show an emptied cart), so the booking jumps back to the page the person was
// on before the flow started and opens the confirmation from there: opening a page drops every entry ahead of it, so the lab pages are
// gone and Back from the confirmation leads to that earlier page.
//
// The start is remembered as the history position (`pos`, stamped on every entry by NoBackGuard) of the flow's first page. When it is not
// known, or the flow started on the very first entry, `collapseLabFlow` returns false and the caller navigates the plain way.
const START_KEY = 'kh-lab-flow-start'

/** Call when a lab page opens. `force`: this is a fresh start (the lab home opened by a click), not a return to a step. */
export function markLabFlowStart(force: boolean): void {
	// after the guard has stamped this page's entry (the page's own effect runs before the guard's)
	window.setTimeout(() => {
		try {
			if (!force && sessionStorage.getItem(START_KEY)) return
			sessionStorage.setItem(START_KEY, String(currentPos()))
		} catch {
			// storage unavailable: the booking just navigates the plain way
		}
	}, 0)
}

const currentPos = () => ((window.history.state as { pos?: number } | null)?.pos ?? 0)

/** Goes back to the page before the lab flow, then calls `onLanded`. Returns false (and does nothing) when it cannot. */
export function collapseLabFlow(onLanded: () => void): boolean {
	let start = 0
	try {
		start = Number(sessionStorage.getItem(START_KEY))
		sessionStorage.removeItem(START_KEY)
	} catch {
		return false
	}
	// steps back to the entry before the flow's first page (it must exist: start >= 1)
	const back = currentPos() - (start - 1)
	if (!start || start < 1 || back < 1) return false

	let done = false
	const finish = () => {
		if (done) return
		done = true
		window.removeEventListener('popstate', onPop)
		window.clearTimeout(timer)
		onLanded()
	}
	// let the other popstate listeners (the router, the history guard) run first
	const onPop = () => void window.setTimeout(finish, 0)
	const timer = window.setTimeout(finish, 1000)
	window.addEventListener('popstate', onPop)
	window.history.go(-back)
	return true
}

