// src/features/patient/components/PersonalTab.tsx
import { useState } from 'react'
import { Box, Typography } from '@mui/material'
import { toast } from 'react-toastify'
import AppInput from '../../../components/common/Input/AppInput'
import AppDatePicker from '../../../components/common/DatePicker/AppDatePicker'
import AppSelect from '../../../components/common/Select/AppSelect'
import ProfileCard, {
	ProfileGrid,
	FieldGrid,
	FieldCell,
	SaveBar,
	FormSection,
} from '../../../components/common/ProfileShell/ProfileCard'
import { DESK } from '../../../styles/deskTokens'
import type { PatientPersonal } from '../../../types/patient'
import { validatePersonal } from '../personalValidation'
import { FAMILY_RELATION_OPTIONS, withCurrent } from '../familyMemberForm'

interface PersonalTabProps {
	data: PatientPersonal
	onChange: (updated: Partial<PatientPersonal>) => void
	onAvatarChange?: (file: File) => void
	/** Returns false when the save was refused (the screen already said why). */
	handleSave: () => void | boolean | Promise<void | boolean>
	/** A family member: only their name, gender, date of birth and mobile number (as in the app). */
	member?: boolean
	/** A family member: how they are related to the account holder (an upper-case value such as SPOUSE) and its change. */
	relation?: string
	onRelationChange?: (value: string) => void
	/** The relationship was changed and is not saved yet. */
	relationDirty?: boolean
	/** An existing family member: a Delete next to Save (the screen asks to confirm). */
	onDelete?: () => void
	/** Show the errors now (the new member screen: the Save of the Health card was pressed). */
	showErrors?: boolean
}

const opts = (...labels: string[]) => labels.map((l) => ({ value: l, label: l }))
// the app's lists (the values the server stores)
const GENDER_OPTIONS = opts('Female', 'Male', 'Other', 'Prefer not to say')
const MARITAL_STATUS_OPTIONS = opts('Single', 'Married', 'Divorced', 'Widowed', 'Prefer not to say')

/** A value saved earlier in lower case ("female") is shown as the list's own wording ("Female"); anything else stays selectable. */
const canonical = (options: { value: string }[], value: string) =>
	options.find((o) => o.value.toLowerCase() === (value || '').toLowerCase())?.value ?? value ?? ''

export default function PersonalTab({
	data,
	onChange,
	handleSave,
	member = false,
	relation = '',
	onRelationChange,
	relationDirty = false,
	onDelete,
	showErrors = false,
}: PersonalTabProps) {
	const [saving, setSaving] = useState(false)
	const [saved, setSaved] = useState(data)

	const isDirty = JSON.stringify(data) !== JSON.stringify(saved) || relationDirty

	// the errors show once Save was pressed and go as the fields are fixed
	const [tried, setTried] = useState(false)
	const errors = tried || showErrors ? validatePersonal(data, member, relation) : {}

	const onSave = async () => {
		setTried(true)
		if (Object.keys(validatePersonal(data, member, relation)).length) {
			toast.error('Please fill in the required fields.')
			return
		}
		setSaving(true)
		try {
			const ok = await handleSave()
			if (ok !== false) setSaved(data)
		} catch {
			// Keep the form dirty if save fails.
		} finally {
			setSaving(false)
		}
	}

	return (
		<ProfileGrid>
			<ProfileCard>
				<FormSection title="Basic details">
					<FieldGrid>
						<FieldCell full>
							<AppInput
								label="Full name *"
								value={data.name}
								error={Boolean(errors.name)}
								helperText={errors.name}
								placeholder={member ? 'As on their ID' : 'Enter your full name'}
								onChange={(e) => onChange({ name: e.target.value })}
							/>
						</FieldCell>
						{member && (
							<FieldCell>
								<AppSelect
									label="Relationship to you *"
									value={relation}
									options={withCurrent(FAMILY_RELATION_OPTIONS, relation)}
									placeholder="Select relationship"
									error={Boolean(errors.relation)}
									helperText={errors.relation}
									onChange={(e) => onRelationChange?.(e.target.value as string)}
								/>
							</FieldCell>
						)}
						<FieldCell>
							<AppSelect
								label="Gender *"
								value={canonical(GENDER_OPTIONS, data.gender)}
								error={Boolean(errors.gender)}
								helperText={errors.gender}
								options={withCurrent(GENDER_OPTIONS, canonical(GENDER_OPTIONS, data.gender))}
								placeholder="Select gender"
								onChange={(e) => onChange({ gender: e.target.value as string })}
							/>
						</FieldCell>
						<FieldCell>
							<AppDatePicker
								label="Date of birth *"
								labelPosition="top"
								format="DD/MM/YYYY"
								valueFormat="YYYY-MM-DD"
								value={data.date_of_birth}
								disableFuture
								onChange={(val) => onChange({ date_of_birth: val ?? '' })}
								sx={
									errors.date_of_birth
										? {
												'& .MuiPickersOutlinedInput-notchedOutline, & .MuiOutlinedInput-notchedOutline':
													{ borderColor: 'error.main' },
											}
										: undefined
								}
							/>
							{errors.date_of_birth && (
								<Typography
									variant="caption"
									color="error"
									sx={{ display: 'block', mt: '3px', mx: '14px' }}
								>
									{errors.date_of_birth}
								</Typography>
							)}
						</FieldCell>
						{!member && (
							<FieldCell>
								<AppSelect
									label="Marital status"
									value={canonical(MARITAL_STATUS_OPTIONS, data.marital_status)}
									options={withCurrent(
										MARITAL_STATUS_OPTIONS,
										canonical(MARITAL_STATUS_OPTIONS, data.marital_status)
									)}
									placeholder="Select marital status"
									onChange={(e) => onChange({ marital_status: e.target.value as string })}
								/>
							</FieldCell>
						)}
					</FieldGrid>
				</FormSection>

				<FormSection title="Contact" badge={data.contact_verified ? 'Verified' : undefined}>
					<FieldGrid>
						<FieldCell>
							{member ? (
								<AppInput
									label="Their mobile number (optional)"
									value={data.contact_number}
									placeholder="For visit reminders to them"
									type="tel"
									error={Boolean(errors.contact_number)}
									helperText={errors.contact_number}
									onChange={(e) => onChange({ contact_number: e.target.value })}
								/>
							) : (
								<AppInput
									label="Mobile number *"
									value={data.contact_number}
									placeholder="+91 XXXXXXXXXX"
									type="tel"
									disabled
								/>
							)}
						</FieldCell>
						{!member && (
							<FieldCell>
								<AppInput
									label="Email *"
									value={data.email}
									error={Boolean(errors.email)}
									helperText={errors.email}
									placeholder="Enter your email"
									type="email"
									onChange={(e) => onChange({ email: e.target.value })}
								/>
							</FieldCell>
						)}
					</FieldGrid>
					{!member && (
						<Box sx={{ fontSize: 13, color: DESK.muted }}>Changing your mobile number needs a new OTP.</Box>
					)}
				</FormSection>
				<SaveBar
					bare
					dirty={isDirty}
					saving={saving}
					onSave={onSave}
					onDiscard={onDelete}
					discardLabel="Delete"
					discardKind="danger"
				/>
			</ProfileCard>
		</ProfileGrid>
	)
}
