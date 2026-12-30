// The patient's position, asked once: `undefined` while the browser is still asking, `null` when it cannot be had.
import { useEffect, useState } from 'react'
import { locate, type Coords } from '../../../hooks/useCurrentLocation'

export function usePosition(): Coords | null | undefined {
	const [position, setPosition] = useState<Coords | null>()
	useEffect(() => {
		let active = true
		const ask = async () => {
			const here = await locate({ timeout: 8_000, maximumAge: 5 * 60_000 })
			if (active) setPosition(here)
		}
		ask()
		return () => {
			active = false
		}
	}, [])
	return position
}
