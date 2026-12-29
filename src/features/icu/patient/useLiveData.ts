// "Real time" for the patient pages: load on open and when the question changes, then every 30 seconds while the tab is in
// front (and as soon as it comes back). Only the newest request may answer.
import { useEffect, useState } from 'react'
import { icuErrorMessage } from '../../../services/icuService'

const EVERY = 30_000

export function useLiveData<T>(load: () => Promise<T>, enabled: boolean, failure: string) {
	const [data, setData] = useState<T | null>(null)
	const [error, setError] = useState('')
	const [loading, setLoading] = useState(true)
	const [attempt, setAttempt] = useState(0)

	useEffect(() => {
		if (!enabled) return
		let active = true
		let latest = 0
		const run = async () => {
			const request = ++latest
			try {
				const result = await load()
				if (!active || request !== latest) return
				setData(result)
				setError('')
			} catch (e) {
				if (active && request === latest) setError(icuErrorMessage(e, failure))
			} finally {
				if (active && request === latest) setLoading(false)
			}
		}
		const refresh = () => {
			if (document.visibilityState === 'visible') run()
		}
		run()
		const timer = window.setInterval(refresh, EVERY)
		document.addEventListener('visibilitychange', refresh)
		return () => {
			active = false
			window.clearInterval(timer)
			document.removeEventListener('visibilitychange', refresh)
		}
	}, [load, enabled, failure, attempt])

	return { data, error, loading, retry: () => setAttempt((n) => n + 1) }
}
