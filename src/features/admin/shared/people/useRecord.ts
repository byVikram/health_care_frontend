// src/features/admin/shared/people/useRecord.ts
//
// Loads one person's record and lets an action load it again.
import { useCallback, useEffect, useState } from 'react'

interface Loaded<T> {
	/** Whose record (or failure) this is: another person's is never shown while theirs loads. */
	id: string
	record: T | null
	error: string | null
}

export function useRecord<T>(fetchRecord: (id: string) => Promise<T>, id: string) {
	const [loaded, setLoaded] = useState<Loaded<T> | null>(null)

	const load = useCallback(async () => {
		try {
			const record = await fetchRecord(id)
			setLoaded({ id, record, error: null })
		} catch (err: unknown) {
			setLoaded({ id, record: null, error: err instanceof Error ? err.message : 'Could not load the record' })
		}
	}, [fetchRecord, id])

	useEffect(() => {
		const run = async () => {
			await load()
		}
		void run()
	}, [load])

	const current = loaded?.id === id ? loaded : null
	return { record: current?.record ?? null, error: current?.error ?? null, reload: load }
}
