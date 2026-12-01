// src/features/doctor/profile/components/DoctorPersonalTab.tsx
import { useState, useEffect } from 'react'
import { InputAdornment } from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import AppInput from '../../../../components/common/Input/AppInput'
import AppSelect from '../../../../components/common/Select/AppSelect'
import type { DoctorProfilePersonal } from '../../../../types/doctor-profile'
import AppDatePicker from '../../../../components/common/DatePicker/AppDatePicker'
import ProfileCard, { ProfileGrid, FieldGrid, FieldCell, SaveBar, FormSection } from '../../../../components/common/ProfileShell/ProfileCard'
import { updatePersonalDetails } from '../../doctorService'
import 'react-toastify/dist/ReactToastify.css'
import { toast } from 'react-toastify'
import AppMultiSelect from '../../../../components/common/Select/AppMultiSelect'
import dayjs from 'dayjs'

interface DoctorPersonalTabProps {
	data: DoctorProfilePersonal
	onChange: (updated: Partial<DoctorProfilePersonal>) => void
	onSaveSuccess?: () => void
}

const GENDER_OPTIONS = [
	{ value: 'male', label: 'Male' },
	{ value: 'female', label: 'Female' },
	{ value: 'other', label: 'Other' },
]
const LANGUAGE_OPTIONS = ['English', 'Hindi', 'Kannada', 'Tamil', 'Telugu', 'Malayalam', 'Marathi'].map((l) => ({
	value: l.toLowerCase(),
	label: l,
}))

const verifiedAdornment = (
	<InputAdornment position="end">
		<CheckCircleIcon sx={{ fontSize: 18, color: 'success.main' }} />
	</InputAdornment>
)

export default function DoctorPersonalTab({ data, onChange, onSaveSuccess }: DoctorPersonalTabProps) {
	const [isDirty, setIsDirty] = useState(false)
	const [isSaving, setIsSaving] = useState(false)
	const [saved, setSaved] = useState(data)

	useEffect(() => {
		setIsDirty(JSON.stringify(data) !== JSON.stringify(saved))
	}, [data, saved])

	const handleSave = async () => {
		// a profile photo is compulsory for doctors (added from the picture in the sidebar)
		if (!data.avatar) {
			toast.error('Please add a profile photo to continue.')
			return
		}
		setIsSaving(true)
		try {
			const payload: Record<string, unknown> = {
				name: data.name,
				location: data.location,
				gender: data.gender,
				date_of_birth: data.dateOfBirth ? dayjs(data.dateOfBirth, 'DD/MM/YYYY').format('YYYY-MM-DD') : null,
				languages: data.languages,
				email: data.email,
				social_media_handles: {
					instagram: data.instagram,
					facebook: data.facebook,
					twitter: data.twitter,
				},
			}

			await updatePersonalDetails(payload)

			toast.success('Personal details saved successfully!')
			setSaved(data)
			setIsDirty(false)
			onSaveSuccess?.()
		} catch (error) {
			toast.error('Something went wrong. Please try again.')
			console.error(error)
		} finally {
			setIsSaving(false)
		}
	}

	return (
		<ProfileGrid>
			<ProfileCard>
				<FormSection title="Basic details" sub="Shown to patients on your public profile.">
					<FieldGrid>
						<FieldCell>
							<AppInput
								label="Full name *"
								value={data.name}
								placeholder="Enter your full name"
								onChange={(e) => onChange({ name: e.target.value })}
							/>
						</FieldCell>
						<FieldCell>
							<AppSelect
								label="Gender *"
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
								valueFormat="DD/MM/YYYY"
								value={data.dateOfBirth}
								onChange={(val) => onChange({ dateOfBirth: val ?? '' })}
								disableFuture
							/>
						</FieldCell>
						<FieldCell>
							<AppInput
								label="City *"
								value={data.location}
								placeholder="Enter your city"
								onChange={(e) => onChange({ location: e.target.value })}
							/>
						</FieldCell>
						<FieldCell full>
							<AppMultiSelect
								label="Languages you consult in"
								value={data.languages || []}
								options={LANGUAGE_OPTIONS}
								placeholder="Select language"
								onChange={(selected) => onChange({ languages: selected as string[] })}
							/>
						</FieldCell>
					</FieldGrid>
				</FormSection>

				<FormSection title="Contact" sub="How patients and the care team reach you.">
					<FieldGrid>
						<FieldCell>
							<AppInput
								label="Mobile number *"
								value={data.contactNumber}
								placeholder="+91 XXXXXXXXXX"
								type="tel"
								disabled
								slotProps={{ inputLabel: { shrink: true } }}
								InputProps={{ endAdornment: data.contactVerified ? verifiedAdornment : undefined }}
							/>
						</FieldCell>
						<FieldCell>
							<AppInput
								label="Email ID *"
								value={data.email}
								placeholder="Enter your email"
								type="email"
								onChange={(e) => onChange({ email: e.target.value })}
								InputProps={{ endAdornment: data.emailVerified ? verifiedAdornment : undefined }}
							/>
						</FieldCell>
					</FieldGrid>
				</FormSection>

				<FormSection title="Social links" sub="Optional links shown on your profile.">
					<FieldGrid>
						<FieldCell full>
							<AppInput
								label="Instagram"
								value={data.instagram}
								placeholder="https://instagram.com/your-handle"
								type="url"
								slotProps={{ inputLabel: { shrink: true } }}
								onChange={(e) => onChange({ instagram: e.target.value })}
							/>
						</FieldCell>
						<FieldCell full>
							<AppInput
								label="Facebook"
								value={data.facebook}
								placeholder="https://facebook.com/your-profile"
								type="url"
								slotProps={{ inputLabel: { shrink: true } }}
								onChange={(e) => onChange({ facebook: e.target.value })}
							/>
						</FieldCell>
						<FieldCell full>
							<AppInput
								label="Twitter"
								value={data.twitter}
								placeholder="https://twitter.com/your-handle"
								type="url"
								slotProps={{ inputLabel: { shrink: true } }}
								onChange={(e) => onChange({ twitter: e.target.value })}
							/>
						</FieldCell>
					</FieldGrid>
				</FormSection>
				<SaveBar bare dirty={isDirty} saving={isSaving} onSave={() => void handleSave()} onDiscard={() => onChange(saved)} />
			</ProfileCard>
		</ProfileGrid>
	)
}
