// src/features/doctor/profile/components/DoctorExpertiseFields.tsx
//
// The two pick lists of a doctor's practice: areas of expertise and treatments & procedures (the master lists come from the server).
// Used on the Professional details screen; the same fields back the older "Additional details" tab.
import { useEffect, useState } from 'react'
import { Autocomplete, Box, TextField } from '@mui/material'
import type { DoctorAdditionalDetail, OptionItem } from '../../../../types/doctor-profile'
import { getAreaOfExpertise, getTreatmentOfferings } from '../../doctorService'
import { DESK } from '../../../../styles/deskTokens'

interface DoctorExpertiseFieldsProps {
	data: DoctorAdditionalDetail
	onChange: (updated: Partial<DoctorAdditionalDetail>) => void
}

type MasterOptionResponse = {
	success: boolean
	data: Array<{ id: string; label: string }>
}

const toOptions = (res: MasterOptionResponse): OptionItem[] =>
	(res.data ?? []).map((item) => ({ id: String(item.id), label: item.label }))

export default function DoctorExpertiseFields({ data, onChange }: DoctorExpertiseFieldsProps) {
	const [areas, setAreas] = useState<OptionItem[]>([])
	const [treatments, setTreatments] = useState<OptionItem[]>([])
	const [loading, setLoading] = useState(true)

	useEffect(() => {
		const load = async () => {
			try {
				const [areasRes, treatmentsRes] = await Promise.all([
					getAreaOfExpertise() as Promise<MasterOptionResponse>,
					getTreatmentOfferings() as Promise<MasterOptionResponse>,
				])
				if (areasRes.success) setAreas(toOptions(areasRes))
				if (treatmentsRes.success) setTreatments(toOptions(treatmentsRes))
			} catch (error) {
				console.error('Failed to load master data', error)
			} finally {
				setLoading(false)
			}
		}
		void load()
	}, [])

	const field = (
		label: string,
		placeholder: string,
		options: OptionItem[],
		value: OptionItem[],
		set: (next: OptionItem[]) => void
	) => (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
			<Box component="span" sx={{ fontSize: 13, fontWeight: 700, color: DESK.ink }}>
				{label}
			</Box>
			<Autocomplete
				multiple
				loading={loading}
				options={options}
				getOptionLabel={(option) => option.label}
				value={value}
				isOptionEqualToValue={(option, selected) => option.id === selected.id}
				onChange={(_, next) => set(next)}
				renderInput={(params) => <TextField {...params} placeholder={value.length ? '' : placeholder} />}
				slotProps={{
					chip: {
						size: 'small',
						sx: { bgcolor: DESK.primarySoft, color: DESK.primary, fontWeight: 700, borderRadius: '8px' },
					},
				}}
			/>
		</Box>
	)

	return (
		<>
			{field('Areas of expertise', 'Add an area of expertise', areas, data.areas_of_expertise || [], (next) =>
				onChange({ areas_of_expertise: next })
			)}
			{field(
				'Treatments & procedures',
				'Add a treatment or procedure',
				treatments,
				data.treatments || [],
				(next) => onChange({ treatments: next })
			)}
		</>
	)
}
