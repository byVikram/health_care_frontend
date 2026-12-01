// src/features/patient/components/LifeStyleTab.tsx
import { useState } from 'react'
import AppSelect from '../../../components/common/Select/AppSelect'
import AppInput from '../../../components/common/Input/AppInput'
import { FormSection, FieldGrid, FieldCell, SaveFooter } from '../../../components/common/ProfileShell/ProfileCard'
import type { PatientLifeStyle } from '../../../types/patient'

interface LifeStyleTabProps {
	data: PatientLifeStyle
	onChange: (updated: Partial<PatientLifeStyle>) => void
	handleSave: () => void | Promise<void>
	/** The screen draws one save for the whole page (Health also holds the medical cards). */
	hideSaveBar?: boolean
}

const SMOKING_OPTIONS = [
	{ value: 'never', label: 'Never' },
	{ value: 'former', label: 'Former Smoker' },
	{ value: 'current', label: 'Current Smoker' },
]
const ALCOHOL_OPTIONS = [
	{ value: 'never', label: 'Never' },
	{ value: 'occasional', label: 'Occasional' },
	{ value: 'moderate', label: 'Moderate' },
	{ value: 'heavy', label: 'Heavy' },
]
const ACTIVITY_OPTIONS = [
	{ value: 'sedentary', label: 'Sedentary' },
	{ value: 'light', label: 'Lightly Active' },
	{ value: 'moderate', label: 'Moderately Active' },
	{ value: 'very', label: 'Very Active' },
]
const DIET_OPTIONS = [
	{ value: 'vegetarian', label: 'Vegetarian' },
	{ value: 'vegan', label: 'Vegan' },
	{ value: 'nonveg', label: 'Non-Veg' },
	{ value: 'eggetarian', label: 'Eggetarian' },
	{ value: 'jain', label: 'Jain' },
]

export default function LifeStyleTab({ data, onChange, handleSave, hideSaveBar = false }: LifeStyleTabProps) {
	const [saving, setSaving] = useState(false)
	const [saved, setSaved] = useState(data)

	const isDirty = JSON.stringify(data) !== JSON.stringify(saved)

	const onSave = async () => {
		setSaving(true)
		try {
			await handleSave()
			setSaved(data)
		} catch {
			// Keep the form dirty if save fails.
		} finally {
			setSaving(false)
		}
	}

	return (
		<>
			<FormSection title="Lifestyle" sub="Habits that help your doctors give better advice.">
			<FieldGrid>
				<FieldCell>
					<AppSelect
						label="Smoking status"
						value={data.smoking_status || ''}
						options={SMOKING_OPTIONS}
						placeholder="Select smoking status"
						onChange={(e) => onChange({ smoking_status: e.target.value as string })}
					/>
				</FieldCell>
				<FieldCell>
					<AppSelect
						label="Alcohol consumption"
						value={data.alcohol_consumption || ''}
						options={ALCOHOL_OPTIONS}
						placeholder="Select alcohol consumption"
						onChange={(e) => onChange({ alcohol_consumption: e.target.value as string })}
					/>
				</FieldCell>
				<FieldCell>
					<AppSelect
						label="Activity level"
						value={data.activity_level || ''}
						options={ACTIVITY_OPTIONS}
						placeholder="Select activity level"
						onChange={(e) => onChange({ activity_level: e.target.value as string })}
					/>
				</FieldCell>
				<FieldCell>
					<AppSelect
						label="Diet type"
						value={data.diet_type || ''}
						options={DIET_OPTIONS}
						placeholder="Select diet type"
						onChange={(e) => onChange({ diet_type: e.target.value as string })}
					/>
				</FieldCell>
				<FieldCell>
					<AppInput
						label="Sleep hours (per night)"
						value={data.sleep_hours}
						placeholder="e.g. 7"
						onChange={(e) => onChange({ sleep_hours: e.target.value })}
					/>
				</FieldCell>
			</FieldGrid>
			</FormSection>
			{hideSaveBar ? null : <SaveFooter dirty={isDirty} saving={saving} onSave={onSave} />}
		</>
	)
}
