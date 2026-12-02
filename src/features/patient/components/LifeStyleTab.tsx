// src/features/patient/components/LifeStyleTab.tsx
//
// The patient's Lifestyle screen (the same fields, groups and options as the app's Lifestyle screen): Habits (smoking, alcohol),
// Activity & diet (exercise, food preference, sleep per night) and Work (occupation). Saved with the rest of the details
// (PATCH /api/patients/me/details); the screen draws the save bar.
import AppSelect from '../../../components/common/Select/AppSelect'
import { FormSection, FieldGrid, FieldCell } from '../../../components/common/ProfileShell/ProfileCard'
import type { PatientLifeStyle } from '../../../types/patient'

interface LifeStyleTabProps {
	data: PatientLifeStyle
	onChange: (updated: Partial<PatientLifeStyle>) => void
}

const opts = (...labels: string[]) => labels.map((l) => ({ value: l, label: l }))

// the app's option lists (the values the server stores)
const SMOKING_OPTIONS = opts('Never', 'Former smoker', 'Occasional', 'Regular')
const ALCOHOL_OPTIONS = opts('Never', 'Occasionally', 'Socially', 'Regularly')
const ACTIVITY_OPTIONS = opts('Sedentary', '1-2 days/week', '3-4 days/week', '5+ days/week')
const FOOD_OPTIONS = opts('Omnivore', 'Vegetarian', 'Vegan', 'Keto', 'Gluten-free')
const SLEEP_OPTIONS = ['5', '6', '7', '8', '9'].map((h) => ({ value: h, label: `${h} hours` }))
const OCCUPATION_OPTIONS = opts(
	'Student',
	'Doctor',
	'Engineer',
	'Teacher',
	'Nurse',
	'Business',
	'Farmer',
	'Homemaker',
	'Self-employed',
	'Retired',
	'Other'
)

/** A value saved earlier (by an older version) that is not in the list stays selectable. */
const withCurrent = (options: { value: string; label: string }[], current: string) =>
	current && !options.some((o) => o.value === current) ? [{ value: current, label: current }, ...options] : options

export default function LifeStyleTab({ data, onChange }: LifeStyleTabProps) {
	const sleep = data.sleep_hours && Number(data.sleep_hours) ? String(Math.round(Number(data.sleep_hours))) : ''

	return (
		<>
			<FormSection title="Habits">
				<FieldGrid>
					<FieldCell>
						<AppSelect
							label="Smoking"
							value={data.smoking_status || ''}
							options={withCurrent(SMOKING_OPTIONS, data.smoking_status || '')}
							placeholder="Select smoking"
							onChange={(e) => onChange({ smoking_status: e.target.value as string })}
						/>
					</FieldCell>
					<FieldCell>
						<AppSelect
							label="Alcohol"
							value={data.alcohol_consumption || ''}
							options={withCurrent(ALCOHOL_OPTIONS, data.alcohol_consumption || '')}
							placeholder="Select alcohol"
							onChange={(e) => onChange({ alcohol_consumption: e.target.value as string })}
						/>
					</FieldCell>
				</FieldGrid>
			</FormSection>

			<FormSection title="Activity & diet">
				<FieldGrid>
					<FieldCell>
						<AppSelect
							label="Exercise"
							value={data.activity_level || ''}
							options={withCurrent(ACTIVITY_OPTIONS, data.activity_level || '')}
							placeholder="Select exercise"
							onChange={(e) => onChange({ activity_level: e.target.value as string })}
						/>
					</FieldCell>
					<FieldCell>
						<AppSelect
							label="Food preference"
							value={data.food_preference || ''}
							options={withCurrent(FOOD_OPTIONS, data.food_preference || '')}
							placeholder="Select food preference"
							onChange={(e) => onChange({ food_preference: e.target.value as string })}
						/>
					</FieldCell>
					<FieldCell>
						<AppSelect
							label="Sleep per night"
							value={sleep}
							options={withCurrent(SLEEP_OPTIONS, sleep)}
							placeholder="Select sleep per night"
							onChange={(e) => onChange({ sleep_hours: e.target.value as string })}
						/>
					</FieldCell>
				</FieldGrid>
			</FormSection>

			<FormSection title="Work">
				<FieldGrid>
					<FieldCell>
						<AppSelect
							label="Occupation"
							value={data.occupation || ''}
							options={withCurrent(OCCUPATION_OPTIONS, data.occupation || '')}
							placeholder="Select occupation"
							onChange={(e) => onChange({ occupation: e.target.value as string })}
						/>
					</FieldCell>
				</FieldGrid>
			</FormSection>
		</>
	)
}
