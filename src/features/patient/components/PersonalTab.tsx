// src/features/patient/components/PersonalTab.tsx
import { useState } from 'react'
import { Box } from '@mui/material'
import AppInput from '../../../components/common/Input/AppInput'
import AppDatePicker from '../../../components/common/DatePicker/AppDatePicker'
import AppSelect from '../../../components/common/Select/AppSelect'
import ProfileCard, { ProfileGrid, FieldGrid, FieldCell, SaveBar, FormSection } from '../../../components/common/ProfileShell/ProfileCard'
import { DESK } from '../../../styles/deskTokens'
import type { PatientPersonal } from '../../../types/patient'

interface PersonalTabProps {
	data: PatientPersonal
	onChange: (updated: Partial<PatientPersonal>) => void
	onAvatarChange?: (file: File) => void
	handleSave: () => void | Promise<void>
	/** A family member: only their name, gender, date of birth and mobile number (as in the app). */
	member?: boolean
}

const GENDER_OPTIONS = [
	{ value: 'male', label: 'Male' },
	{ value: 'female', label: 'Female' },
	{ value: 'other', label: 'Other' },
]
const MARITAL_STATUS_OPTIONS = [
	{ value: 'single', label: 'Single' },
	{ value: 'married', label: 'Married' },
	{ value: 'divorced', label: 'Divorced' },
	{ value: 'widowed', label: 'Widowed' },
]

export default function PersonalTab({ data, onChange, handleSave, member = false }: PersonalTabProps) {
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
		<ProfileGrid>
			<ProfileCard>
				<FormSection title="Basic details" sub="Your name and the details on your health record.">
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
						{!member && (
							<FieldCell>
								<AppSelect
									label="Marital status"
									value={data.marital_status || ''}
									options={MARITAL_STATUS_OPTIONS}
									placeholder="Select marital status"
									onChange={(e) => onChange({ marital_status: e.target.value as string })}
								/>
							</FieldCell>
						)}
					</FieldGrid>
				</FormSection>

				<FormSection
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
						{!member && (
							<FieldCell>
								<AppInput
									label="Email*"
									value={data.email}
									placeholder="Enter your email"
									type="email"
									onChange={(e) => onChange({ email: e.target.value })}
								/>
							</FieldCell>
						)}
					</FieldGrid>
					{!member && <Box sx={{ fontSize: 13, color: DESK.muted }}>Changing your mobile number needs a new OTP.</Box>}
				</FormSection>
				<SaveBar bare dirty={isDirty} saving={saving} onSave={onSave} />
			</ProfileCard>
		</ProfileGrid>
	)
}
