// src/features/patient/components/PersonalTab.tsx
import { useState } from 'react'
import { Box } from '@mui/material'
import AppInput from '../../../components/common/Input/AppInput'
import AppDatePicker from '../../../components/common/DatePicker/AppDatePicker'
import AppSelect from '../../../components/common/Select/AppSelect'
import ProfileCard, { ProfileGrid, FieldGrid, FieldCell, SaveBar } from '../../../components/common/ProfileShell/ProfileCard'
import { DESK } from '../../../styles/deskTokens'
import type { PatientPersonal } from '../../../types/patient'

interface PersonalTabProps {
	data: PatientPersonal
	onChange: (updated: Partial<PatientPersonal>) => void
	onAvatarChange?: (file: File) => void
	handleSave: () => void | Promise<void>
}

const GENDER_OPTIONS = [
	{ value: 'male', label: 'Male' },
	{ value: 'female', label: 'Female' },
	{ value: 'other', label: 'Other' },
]
const BLOOD_GROUP_OPTIONS = ['A+', 'A-', 'B+', 'B-', 'O+', 'O-', 'AB+', 'AB-'].map((v) => ({ value: v, label: v }))
const MARITAL_STATUS_OPTIONS = [
	{ value: 'single', label: 'Single' },
	{ value: 'married', label: 'Married' },
	{ value: 'divorced', label: 'Divorced' },
	{ value: 'widowed', label: 'Widowed' },
]

export default function PersonalTab({ data, onChange, handleSave }: PersonalTabProps) {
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

	const saveBar = <SaveBar dirty={isDirty} saving={saving} onSave={onSave} />

	return (
		<ProfileGrid>
			<ProfileCard title="Basic details" sub="Your name and the details on your health record.">
				<FieldGrid>
					<FieldCell full>
						<AppInput
							label="Full name*"
							value={data.name}
							placeholder="Enter your full name"
							onChange={(e) => onChange({ name: e.target.value })}
						/>
					</FieldCell>
					<FieldCell>
						<AppSelect
							label="Gender*"
							value={data.gender || ''}
							options={GENDER_OPTIONS}
							placeholder="Select gender"
							onChange={(e) => onChange({ gender: e.target.value as string })}
						/>
					</FieldCell>
					<FieldCell>
						<AppDatePicker
							label="Date of birth"
							labelPosition="top"
							format="DD/MM/YYYY"
							valueFormat="YYYY-MM-DD"
							value={data.date_of_birth}
							disableFuture
							onChange={(val) => onChange({ date_of_birth: val ?? '' })}
						/>
					</FieldCell>
					<FieldCell>
						<AppSelect
							label="Marital status"
							value={data.marital_status || ''}
							options={MARITAL_STATUS_OPTIONS}
							placeholder="Select marital status"
							onChange={(e) => onChange({ marital_status: e.target.value as string })}
						/>
					</FieldCell>
					<FieldCell>
						<AppInput
							label="Location*"
							value={data.location}
							placeholder="Enter your location"
							onChange={(e) => onChange({ location: e.target.value })}
						/>
					</FieldCell>
				</FieldGrid>
				{saveBar}
			</ProfileCard>

			<ProfileCard
				title="Contact"
				sub="Where we send OTPs, reminders and receipts."
				badge={data.contact_verified ? 'Verified' : undefined}
			>
				<FieldGrid>
					<FieldCell>
						<AppInput
							label="Mobile number*"
							value={data.contact_number}
							placeholder="+91 XXXXXXXXXX"
							type="tel"
							disabled
						/>
					</FieldCell>
					<FieldCell>
						<AppInput
							label="Email*"
							value={data.email}
							placeholder="Enter your email"
							type="email"
							onChange={(e) => onChange({ email: e.target.value })}
						/>
					</FieldCell>
				</FieldGrid>
				<Box sx={{ fontSize: 13, color: DESK.muted }}>Changing your mobile number needs a new OTP.</Box>
				{saveBar}
			</ProfileCard>

			<ProfileCard title="Body & blood" sub="Used by your doctors to prepare for your visits.">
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
				{saveBar}
			</ProfileCard>

			<ProfileCard title="Emergency contact" sub="Who we call if we cannot reach you.">
				<FieldGrid>
					<FieldCell>
						<AppInput
							label="Contact name"
							value={data.emergency_contact.name}
							placeholder="Enter contact name"
							onChange={(e) =>
								onChange({ emergency_contact: { ...data.emergency_contact, name: e.target.value } })
							}
						/>
					</FieldCell>
					<FieldCell>
						<AppInput
							label="Contact number"
							value={data.emergency_contact.number}
							placeholder="+91 XXXXXXXXXX"
							type="tel"
							onChange={(e) =>
								onChange({ emergency_contact: { ...data.emergency_contact, number: e.target.value } })
							}
						/>
					</FieldCell>
				</FieldGrid>
				{saveBar}
			</ProfileCard>
		</ProfileGrid>
	)
}
