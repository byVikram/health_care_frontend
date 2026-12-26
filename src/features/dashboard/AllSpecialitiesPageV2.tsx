// src/features/dashboard/AllSpecialitiesPageV2.tsx
// "View all" of the V2 dashboard's By speciality row. The original AllSpecialitiesPage is untouched.
import { useEffect, useMemo, useState } from 'react'
import { useNavigate, useSearchParams } from 'react-router-dom'

import { ROUTES } from '../../constants/routes'
import { getSpecialities } from '../doctor/doctorService'
import type { SpecialityItem } from '../../types/speciality'
import PictureGridPage from './PictureGridPage'
import { specialityPicture } from './careImages'
import { SPECIALITY_TONES, iconFor } from './v2Shared'

export default function AllSpecialitiesPageV2() {
	const navigate = useNavigate()
	const [searchParams] = useSearchParams()
	const consultationType = searchParams.get('consultation_type')
	const [search, setSearch] = useState('')
	const [items, setItems] = useState<SpecialityItem[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		let active = true
		const load = async () => {
			try {
				const res = await getSpecialities()
				if (active) setItems(res.data)
			} catch {
				if (active) setError('Failed to load specialities. Please try again.')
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
	const shown = useMemo(() => (q ? items.filter((s) => `${s.label} ${s.description ?? ''}`.toLowerCase().includes(q)) : items), [items, q])

	const open = (s: SpecialityItem) => {
		const next = new URLSearchParams({ speciality_id: s.id, speciality_label: s.label })
		if (consultationType === 'video') next.set('consultation_type', 'video')
		navigate(`${ROUTES.DOCTORS.SEARCH}?${next.toString()}`)
	}

	return (
		<PictureGridPage
			crumb="All specialities"
			title="Find a doctor by speciality"
			subtitle="Pick a speciality to see verified doctors near you. Video or clinic visit."
			searchPlaceholder="Search specialities, e.g. heart, skin"
			search={search}
			onSearch={setSearch}
			loading={loading}
			error={error}
			emptyText={search ? `No specialities match "${search}"` : 'No specialities available'}
			items={shown.map((s, i) => ({
				key: s.id,
				label: s.label,
				sub: s.description,
				pic: specialityPicture(s.label, s.icon_key, s.image_url),
				bg: SPECIALITY_TONES[i % 5].bg,
				color: SPECIALITY_TONES[i % 5].c,
				icon: iconFor(s.label),
				onClick: () => open(s),
			}))}
			helpTitle="Not sure which speciality?"
			helpText="Start with your symptom and we'll match you to the right doctor."
			primaryLabel="Find by symptom"
			onPrimary={() => navigate(ROUTES.SYMPTOMS_V2)}
		/>
	)
}
