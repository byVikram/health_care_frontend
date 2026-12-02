// src/features/patient/components/BodyBloodCards.tsx
//
// The cards of the Health details screen that live on the patient's personal record (the same ones the app shows there):
// "Body & blood" (blood group, height, weight) and, for the account holder, "Emergency contact".
import AppInput from '../../../components/common/Input/AppInput'
import AppSelect from '../../../components/common/Select/AppSelect'
import { FormSection, FieldGrid, FieldCell } from '../../../components/common/ProfileShell/ProfileCard'
import type { PatientPersonal } from '../../../types/patient'

const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((v) => ({ value: v, label: v }))

interface BodyBloodCardsProps {
	data: PatientPersonal
	onChange: (updated: Partial<PatientPersonal>) => void
}

export function BodyBloodCard({ data, onChange }: BodyBloodCardsProps) {
	return (
		<FormSection title="Body & blood" sub="Used by your doctors to prepare for your visits.">
			<FieldGrid>
				<FieldCell>
					<AppSelect
						label="Blood group"
						value={data.blood_group || ''}
						options={BLOOD_GROUP_OPTIONS}
						placeholder="Select blood group"
						onChange={(e) => onChange({ blood_group: e.target.value as string })}
					/>
				</FieldCell>
				<FieldCell>
					<AppInput
						label="Height (cm)"
						value={data.height}
						placeholder="e.g. 170"
						onChange={(e) => onChange({ height: e.target.value })}
					/>
				</FieldCell>
				<FieldCell>
					<AppInput
						label="Weight (kg)"
						value={data.weight}
						placeholder="e.g. 65"
						onChange={(e) => onChange({ weight: e.target.value })}
					/>
				</FieldCell>
			</FieldGrid>
		</FormSection>
	)
}

export function EmergencyContactCard({ data, onChange }: BodyBloodCardsProps) {
	return (
		<FormSection title="Emergency contact" sub="Who we call if we cannot reach you.">
			<FieldGrid>
				<FieldCell>
					<AppInput
						label="Contact name"
						value={data.emergency_contact.name}
						placeholder="Enter contact name"
						onChange={(e) => onChange({ emergency_contact: { ...data.emergency_contact, name: e.target.value } })}
					/>
				</FieldCell>
				<FieldCell>
					<AppInput
						label="Contact number"
						value={data.emergency_contact.number}
						placeholder="+91 XXXXXXXXXX"
						type="tel"
						onChange={(e) => onChange({ emergency_contact: { ...data.emergency_contact, number: e.target.value } })}
					/>
				</FieldCell>
			</FieldGrid>
		</FormSection>
	)
}
