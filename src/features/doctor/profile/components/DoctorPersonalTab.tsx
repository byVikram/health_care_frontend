// src/features/doctor/profile/components/DoctorPersonalTab.tsx
import { useState } from 'react'
import { Autocomplete, Box, InputAdornment, TextField } from '@mui/material'
import CheckCircleIcon from '@mui/icons-material/CheckCircle'
import AppInput from '../../../../components/common/Input/AppInput'
import AppSelect from '../../../../components/common/Select/AppSelect'
import type { DoctorProfilePersonal } from '../../../../types/doctor-profile'
import AppDatePicker from '../../../../components/common/DatePicker/AppDatePicker'
import ProfileCard, {
	ProfileGrid,
	FieldGrid,
	FieldCell,
	SaveBar,
	FormSection,
} from '../../../../components/common/ProfileShell/ProfileCard'
import { updatePersonalDetails } from '../../doctorService'
import { toast } from 'react-toastify'
import { DESK } from '../../../../styles/deskTokens'
import { EMAIL_ERROR, isValidEmail } from '../../../../utils/regex'
import dayjs from 'dayjs'
import customParseFormat from 'dayjs/plugin/customParseFormat'

// the date of birth is parsed from DD/MM/YYYY below; without this plugin dayjs ignores the format
dayjs.extend(customParseFormat)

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

// The name always shows a fixed, non-editable "Dr."; the name itself is kept without it.
const DR_PREFIX = /^\s*dr\.?\s+/i
const stripDr = (name?: string) => (name ?? '').replace(DR_PREFIX, '')
const drAdornment = (
	<InputAdornment position="start">
		<Box component="span" sx={{ fontWeight: 600, color: 'text.primary' }}>
			Dr.
		</Box>
	</InputAdornment>
)

const verifiedAdornment = (
	<InputAdornment position="end">
		<CheckCircleIcon sx={{ fontSize: 18, color: 'success.main' }} />
	</InputAdornment>
)

export default function DoctorPersonalTab({ data, onChange, onSaveSuccess }: DoctorPersonalTabProps) {
	const [isSaving, setIsSaving] = useState(false)
	const [saved, setSaved] = useState(data)

	const isDirty = JSON.stringify(data) !== JSON.stringify(saved)

	// the errors show once Save was pressed and go as the fields are fixed
	const [tried, setTried] = useState(false)
	const problems: Partial<Record<'name' | 'gender' | 'location' | 'email', string>> = {}
	if (!data.name?.trim()) problems.name = 'Full name is required'
	if (!data.gender) problems.gender = 'Gender is required'
	if (!data.location?.trim()) problems.location = 'City is required'
	if (!data.email?.trim()) problems.email = 'Email is required'
	else if (!isValidEmail(data.email.trim())) problems.email = EMAIL_ERROR
	const errors = tried ? problems : {}

	const handleSave = async () => {
		setTried(true)
		if (Object.keys(problems).length) {
			toast.error('Please fill in the required fields.')
			return
		}
		// a profile photo is compulsory for doctors (added from the picture in the sidebar)
		if (!data.avatar) {
			toast.error('Please add a profile photo to continue.')
			return
		}
		setIsSaving(true)
		try {
			const payload: Record<string, unknown> = {
				name: stripDr(data.name).trim(),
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
				<FormSection title="Basic details">
					<FieldGrid>
						<FieldCell>
							<AppInput
								label="Full name *"
								value={stripDr(data.name)}
								InputProps={{ startAdornment: drAdornment }}
								error={Boolean(errors.name)}
								helperText={errors.name}
								placeholder="Enter your full name"
								onChange={(e) => onChange({ name: stripDr(e.target.value) })}
							/>
						</FieldCell>
						<FieldCell>
							<AppSelect
								label="Gender *"
								value={data.gender || ''}
								error={Boolean(errors.gender)}
								helperText={errors.gender}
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
								error={Boolean(errors.location)}
								helperText={errors.location}
								placeholder="Enter your city"
								onChange={(e) => onChange({ location: e.target.value })}
							/>
						</FieldCell>
						<FieldCell full>
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px', minWidth: 0 }}>
								<Box component="span" sx={{ fontSize: 13, fontWeight: 700, color: DESK.ink }}>
									Languages you consult in
								</Box>
								<Autocomplete
									multiple
									options={LANGUAGE_OPTIONS}
									getOptionLabel={(option) => option.label}
									value={LANGUAGE_OPTIONS.filter((o) =>
										(data.languages || []).some((l) => l.toLowerCase() === o.value)
									)}
									isOptionEqualToValue={(option, selected) => option.value === selected.value}
									onChange={(_, next) => onChange({ languages: next.map((o) => o.value) })}
									renderInput={(params) => (
										<TextField
											{...params}
											placeholder={data.languages?.length ? '' : 'Select language'}
										/>
									)}
									slotProps={{
										chip: {
											size: 'small',
											sx: {
												bgcolor: DESK.primarySoft,
												color: DESK.primary,
												fontWeight: 700,
												borderRadius: '8px',
											},
										},
									}}
								/>
							</Box>
						</FieldCell>
					</FieldGrid>
				</FormSection>

				<FormSection title="Contact">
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
								error={Boolean(errors.email)}
								helperText={errors.email}
								placeholder="Enter your email"
								type="email"
								onChange={(e) => onChange({ email: e.target.value })}
								InputProps={{
									endAdornment:
										data.emailVerified && data.email === saved.email
											? verifiedAdornment
											: undefined,
								}}
							/>
						</FieldCell>
					</FieldGrid>
				</FormSection>

				<FormSection title="Social links">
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
				<SaveBar
					bare
					dirty={isDirty}
					saving={isSaving}
					onSave={() => void handleSave()}
					onDiscard={() => onChange(saved)}
				/>
			</ProfileCard>
		</ProfileGrid>
	)
}
