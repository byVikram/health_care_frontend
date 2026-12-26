// src/features/dashboard/AllSymptomsPageV2.tsx
// "View all" of the V2 dashboard's By symptom row. The original AllSymptomsPage is untouched.
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { ROUTES } from '../../constants/routes'
import { getSymptoms } from '../doctor/doctorService'
import type { SymptomItem } from '../../types/speciality'
import { symptomPicture } from './careImages'
import { symptomSearchText } from './symptomCardData'
import PictureGridPage from './PictureGridPage'
import { SYMPTOM_TONES, iconFor } from './v2Shared'

export default function AllSymptomsPageV2() {
	const navigate = useNavigate()
	const [searchParams] = useSearchParams()
	const consultationType = searchParams.get('consultation_type')
	const [search, setSearch] = useState('')
	const [items, setItems] = useState<SymptomItem[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		let active = true
		const load = async () => {
			try {
				const res = await getSymptoms()
				if (active) setItems([...res.data].sort((a, b) => a.label.localeCompare(b.label, undefined, { sensitivity: 'base', numeric: true })))
			} catch {
				if (active) setError('Failed to load symptoms. Please try again.')
			} finally {
				if (active) setLoading(false)
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [])

	const q = search.trim().toLowerCase()
	const shown = useMemo(() => (q ? items.filter((s) => symptomSearchText(s).includes(q)) : items), [items, q])

	const open = (s: SymptomItem) => {
		// a symptom with no linked speciality opens the plain doctor list, not a guess
		if (!s.speciality_id) {
			navigate(ROUTES.DOCTORS.SEARCH)
			return
		}
		const next = new URLSearchParams({ speciality_id: s.speciality_id, speciality_label: s.speciality_label ?? '' })
		if (consultationType === 'video') next.set('consultation_type', 'video')
		navigate(`${ROUTES.DOCTORS.SEARCH}?${next.toString()}`)
	}

	return (
		<PictureGridPage
			crumb="All symptoms"
			title="Find a doctor by symptom"
			subtitle="Tap what's bothering you and we'll show the right verified doctors."
			searchPlaceholder="Search symptoms, e.g. knee pain"
			search={search}
			onSearch={setSearch}
			loading={loading}
			error={error}
			emptyText={search ? `No symptoms match "${search}"` : 'No symptoms available'}
			items={shown.map((s, i) => ({
				key: s.id,
				label: s.label,
				pic: symptomPicture(s.label, s.icon_key, s.image_url),
				bg: SYMPTOM_TONES[i % 5].bg,
				color: SYMPTOM_TONES[i % 5].c,
				icon: iconFor(s.label),
				onClick: () => open(s),
			}))}
			helpTitle="Can't find your symptom?"
			helpText="Pick a speciality instead and see its verified doctors."
			primaryLabel="Browse specialities"
			onPrimary={() => navigate(ROUTES.SPECIALITIES_V2)}
		/>
	)
}
