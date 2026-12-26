// src/features/medical-records/useMedicalRecords.ts
//
// The records of every person on the account (the patient and their family), each fetched ONCE when the family list is ready with one
// request per person, so switching person is instant and the person list can show each one's count. An upload or a delete is applied at
// once to the person's list, also when a fetch that began earlier ends later (`edits`). A person whose list failed is told apart from one
// with no records (`failed`), so the page can offer a retry instead of "No records here yet".
import { useCallback, useEffect, useRef, useState } from 'react'
import type { FamilyMemberOption } from '../../hooks/useFamilyMembers'
import { recordFromApi } from './medicalRecordsView'
import { createRecord, deleteRecord, isRecordGone, listRecords } from './medicalRecordsService'
import type { MedicalRecord, UploadDraft } from './medicalRecordsTypes'

export function useMedicalRecords(members: FamilyMemberOption[]) {
	const [byMember, setByMember] = useState<Record<string, MedicalRecord[]>>({})
	const [failed, setFailed] = useState<Record<string, boolean>>({})
	const [loading, setLoading] = useState(true)
	// Only the newest round of fetches may fill the lists (the account switched, or Retry was pressed while one was on its way).
	const round = useRef(0)
	// What was saved or deleted here, to apply on top of a list that arrives later.
	const edits = useRef({ added: new Map<string, MedicalRecord>(), removed: new Set<string>() })

	const memberKey = members.map((member) => member.id).join(',')

	const load = useCallback(
		async (only?: string) => {
			const mine = members.filter((member) => !only || member.id === only)
			if (mine.length === 0) return
			const current = ++round.current
			setLoading(true)
			const results = await Promise.allSettled(
				mine.map((member) => listRecords(member.isSelf ? undefined : member.id))
			)
			if (current !== round.current) return
			const lists: Record<string, MedicalRecord[]> = {}
			const bad: Record<string, boolean> = {}
			results.forEach((result, index) => {
				const member = mine[index]
				if (result.status === 'rejected') {
					bad[member.id] = true
					return
				}
				const fresh = result.value
					.map((api) => recordFromApi(api, member.id))
					.filter((record) => !edits.current.removed.has(record.id))
				const ids = new Set(fresh.map((record) => record.id))
				const added = [...edits.current.added.values()].filter(
					(record) => record.memberId === member.id && !ids.has(record.id)
				)
				lists[member.id] = [...added, ...fresh]
			})
			setByMember((prev) => ({ ...prev, ...lists }))
			setFailed((prev) => {
				const next = { ...prev }
				for (const member of mine) next[member.id] = !!bad[member.id]
				return next
			})
			setLoading(false)
		},
		// eslint-disable-next-line react-hooks/exhaustive-deps
		[memberKey]
	)

	useEffect(() => {
		void load()
	}, [load])

	// A different account was signed in: read everything again.
	useEffect(() => {
		const again = () => {
			edits.current = { added: new Map(), removed: new Set() }
			setByMember({})
			void load()
		}
		window.addEventListener('auth-changed', again)
		return () => window.removeEventListener('auth-changed', again)
	}, [load])

	/** Upload a record to a person; resolves with the saved record (a failure throws, for the dialog to show). */
	const add = useCallback(
		async (draft: UploadDraft): Promise<MedicalRecord> => {
			const member = members.find((m) => m.id === draft.memberId)
			const api = await createRecord(draft, member && !member.isSelf ? member.id : undefined)
			const record = recordFromApi(api, draft.memberId)
			edits.current.added.set(record.id, record)
			setByMember((prev) => ({ ...prev, [draft.memberId]: [record, ...(prev[draft.memberId] ?? [])] }))
			return record
		},
		[members]
	)

	/** Delete a record the patient uploaded. A 404 means it is already gone, so the row goes either way. */
	const remove = useCallback(async (record: MedicalRecord): Promise<void> => {
		try {
			await deleteRecord(record.id)
		} catch (error) {
			if (!isRecordGone(error)) throw error
		}
		edits.current.removed.add(record.id)
		edits.current.added.delete(record.id)
		setByMember((prev) => ({
			...prev,
			[record.memberId]: (prev[record.memberId] ?? []).filter((r) => r.id !== record.id),
		}))
	}, [])

	return { byMember, failed, loading, reload: load, add, remove }
}
