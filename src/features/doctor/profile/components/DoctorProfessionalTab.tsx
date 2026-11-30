// src/features/doctor/profile/components/DoctorProfessionalTab.tsx
import { useState, useEffect, useRef } from 'react'
import { Box } from '@mui/material'
import AppInput from '../../../../components/common/Input/AppInput'
import AppSelect from '../../../../components/common/Select/AppSelect'
import type { DoctorProfileProfessional, DoctorDegree } from '../../../../types/doctor-profile'
import ProfileCard, {
	ProfileGrid,
	FieldGrid,
	FieldCell,
	SaveBar,
	IconAction,
	Notice,
} from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../../components/common/ProfileShell/profileIcons'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import DeskButton from '../../../../components/common/Button/DeskButton'
import { DESK } from '../../../../styles/deskTokens'
import { getSpecialities, updateProfessionalDetails } from '../../doctorService'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

interface DoctorProfessionalTabProps {
	data: DoctorProfileProfessional
	onChange: (updated: Partial<DoctorProfileProfessional>) => void
	onSaveSuccess?: () => void
}

const DEGREE_OPTIONS = ['MBBS', 'MD', 'MS', 'BDS', 'MDS', 'BAMS', 'BHMS', 'BPT', 'DNB'].map((d) => ({
	value: d.toLowerCase(),
	label: d,
}))

const COLLEGE_OPTIONS = [
	{ value: 'kms', label: 'Karnataka Medical Science (KMS)' },
	{ value: 'aiims', label: 'AIIMS' },
	{ value: 'afmc', label: 'Armed Forces Medical College' },
	{ value: 'jipmer', label: 'JIPMER' },
	{ value: 'mmc', label: 'Madras Medical College' },
	{ value: 'other', label: 'Other' },
]

const EXPERIENCE_OPTIONS = Array.from({ length: 30 }, (_, i) => ({
	value: String(i + 1),
	label: `${i + 1} ${i + 1 === 1 ? 'year' : 'years'}`,
}))

type SpecialityId = {
	id: string
	label: string
}

type SpecialityValue = {
	value: string
	label: string
}

function UploadBox({
	label,
	description,
	fileName,
	onChange,
}: {
	label: string
	description?: string
	/** The file picked now, or the one already stored: a key or a signed link, shown as its file name. */
	fileName?: string
	onChange?: (f: File) => void
}) {
	const ref = useRef<HTMLInputElement>(null)

	return (
		<Box
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: '14px',
				p: '12px 14px',
				border: `1.5px dashed ${DESK.field}`,
				borderRadius: '12px',
				bgcolor: DESK.primaryTint,
			}}
		>
			<Box
				sx={{
					width: 40,
					height: 40,
					borderRadius: '10px',
					bgcolor: DESK.primarySoft,
					color: DESK.primary,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					flexShrink: 0,
				}}
			>
				<DeskIcon d={PROFILE_ICONS.file} size={18} />
			</Box>
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Box sx={{ fontSize: 13, fontWeight: 700 }}>{label}</Box>
				{description && <Box sx={{ fontSize: 12, color: DESK.muted }}>{description}</Box>}
				{fileName && (
					<Box sx={{ fontSize: 12, color: DESK.primary, fontWeight: 700, wordBreak: 'break-all' }}>
						{fileName.split('?')[0].split('/').pop()}
					</Box>
				)}
			</Box>
			<DeskButton
				label={fileName ? 'Replace' : 'Upload'}
				kind="secondary"
				size="sm"
				fullWidth={false}
				onClick={() => ref.current?.click()}
			/>
			<input
				ref={ref}
				type="file"
				accept="image/*,.pdf"
				hidden
				onChange={(e) => {
					const f = e.target.files?.[0]
					if (f) onChange?.(f)
				}}
			/>
		</Box>
	)
}

export default function DoctorProfessionalTab({ data, onChange, onSaveSuccess }: DoctorProfessionalTabProps) {
	const [isDirty, setIsDirty] = useState(false)
	const [isSaving, setIsSaving] = useState(false)
	const [saved, setSaved] = useState(data)
	const [specialities, setSpecialities] = useState<SpecialityValue[]>([])

	useEffect(() => {
		setIsDirty(JSON.stringify(data) !== JSON.stringify(saved))
	}, [data, saved])

	useEffect(() => {
		const fetchSpecialities = async () => {
			try {
				const res = await getSpecialities()
				const formattedRoles = res.data.map((role: SpecialityId) => ({
					value: role.id,
					label: role.label,
				}))
				setSpecialities(formattedRoles)
			} catch (err) {
				console.log(err)
			}
		}
		fetchSpecialities()
	}, [])

	const handleDegreeFieldChange = (index: number, updatedField: Partial<DoctorDegree>) => {
		const currentDegrees = [...(data.degrees || [])]
		currentDegrees[index] = { ...currentDegrees[index], ...updatedField }
		onChange({ degrees: currentDegrees })
	}

	const handleAddDegree = () => {
		const newDegree: DoctorDegree = {
			degree: '',
			specialization: '',
			college: '',
			yearOfPassing: '',
			qualificationProof: '',
		}
		onChange({ degrees: [...(data.degrees || []), newDegree] })
	}

	const handleRemoveDegree = (index: number) => {
		const currentDegrees = (data.degrees || []).filter((_, idx) => idx !== index)
		onChange({ degrees: currentDegrees })
	}

	const handleSave = async () => {
		// Validation
		const degrees = data.degrees || []
		if (degrees.length === 0) {
			toast.error('Please add at least one educational qualification.')
			return
		}

		for (let i = 0; i < degrees.length; i++) {
			const deg = degrees[i]
			if (!deg.degree) {
				toast.error(`Please select a degree for qualification #${i + 1}`)
				return
			}
			if (!deg.college) {
				toast.error(`Please select or enter college for qualification #${i + 1}`)
				return
			}
			if (!deg.yearOfPassing) {
				toast.error(`Please enter the passing year for qualification #${i + 1}`)
				return
			}
		}

		if (!data.registrationNumber) {
			toast.error('Registration number is required.')
			return
		}

		setIsSaving(true)
		try {
			const payload: Record<string, unknown> = {
				experience_years: data.experience ? Number(data.experience) : undefined,
				registration_number: data.registrationNumber,
				about: data.about,
				// (a proof is never sent as text: a picked file goes in the same request, see below)
				specialities: [data.specialization_id],
				degrees: degrees.map((d) => ({
					degree: d.degree,
					specialization: d.specialization || null,
					college: d.college,
					year_of_passing: d.yearOfPassing,
					id: d.id, // keeps the degree, and its saved certificate, when no new file is picked
				})),
			}

			await updateProfessionalDetails(payload, {
				degreeCertificates: degrees.map((d) => d.qualificationFile),
				registrationProof: data.registrationFile,
			})

			toast.success('Professional details saved successfully!')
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

	const selectedLabel = data.specialization_label
	const degrees = data.degrees || []

	const saveBar = (
		<SaveBar dirty={isDirty} saving={isSaving} onSave={() => void handleSave()} onDiscard={() => onChange(saved)} />
	)

	return (
		<ProfileGrid>
			<ProfileCard title="Practice" sub="What you practise and how long you have been doing it.">
				<FieldGrid>
					<FieldCell>
						<AppSelect
							label="Specialisation *"
							value={data.specialization_id || ''}
							options={specialities}
							placeholder="Select your specialization"
							onChange={(e) => {
								const selected = specialities.find((s) => s.value === e.target.value)

								onChange({
									specialization_id: selected?.value || '',
									specialization_label: selected?.label || '',
								})
							}}
						/>
					</FieldCell>
					<FieldCell>
						<AppSelect
							label="Years of experience"
							value={data.experience || ''}
							options={EXPERIENCE_OPTIONS}
							placeholder="Select years of experience"
							onChange={(e) => onChange({ experience: e.target.value as string })}
						/>
					</FieldCell>
				</FieldGrid>
				{saveBar}
			</ProfileCard>

			<ProfileCard title="About you" sub="A short bio patients read before booking." span={1}>
				<AppInput
					label="About / Bio"
					value={data.about}
					placeholder="Write a short bio about yourself"
					multiline
					rows={4}
					onChange={(e) => onChange({ about: e.target.value })}
				/>
				{saveBar}
			</ProfileCard>

			<ProfileCard title="Medical registration" sub="Your council registration and its proof." span={1}>
				{data.specialization_label && (
					<Notice>
						We are asking you for registration details because you have selected <strong>{selectedLabel}</strong> as
						a speciality
					</Notice>
				)}
				<AppInput
					label="Registration number *"
					value={data.registrationNumber}
					placeholder="Enter registration number"
					onChange={(e) => onChange({ registrationNumber: e.target.value })}
				/>
				<UploadBox
					label="Registration proof"
					description="Image or PDF of your council registration."
					fileName={data.registrationProof}
					onChange={(file) => onChange({ registrationProof: file.name, registrationFile: file })}
				/>
				{saveBar}
			</ProfileCard>

			<ProfileCard
				title="Education & certificates"
				sub="Your degrees, with a proof for each."
				action={
					<DeskButton
						label="Add qualification"
						kind="secondary"
						size="md"
						icon={PROFILE_ICONS.plus}
						fullWidth={false}
						onClick={handleAddDegree}
					/>
				}
			>
				{degrees.length === 0 ? (
					<Box
						sx={{
							border: `1.5px dashed ${DESK.field}`,
							borderRadius: '12px',
							p: '24px',
							textAlign: 'center',
							bgcolor: DESK.primaryTint,
						}}
					>
						<Box sx={{ fontSize: 13, color: DESK.muted, mb: '10px' }}>No qualifications added yet.</Box>
						<DeskButton
							label="Add your first degree"
							kind="primary"
							size="md"
							icon={PROFILE_ICONS.plus}
							fullWidth={false}
							onClick={handleAddDegree}
						/>
					</Box>
				) : (
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
						{degrees.map((deg, index) => (
							<Box
								key={index}
								sx={{
									border: `1px solid ${DESK.line}`,
									borderRadius: '12px',
									p: '18px',
									display: 'flex',
									flexDirection: 'column',
									gap: '16px',
								}}
							>
								<Box sx={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
									<Box sx={{ fontSize: 14, fontWeight: 800, color: DESK.primary }}>Qualification #{index + 1}</Box>
									{degrees.length > 1 && (
										<IconAction
											icon={PROFILE_ICONS.trash}
											label="Remove qualification"
											danger
											onClick={() => handleRemoveDegree(index)}
										/>
									)}
								</Box>

								<FieldGrid>
									<FieldCell>
										<AppSelect
											label="Degree *"
											value={deg.degree || ''}
											options={DEGREE_OPTIONS}
											onChange={(e) => handleDegreeFieldChange(index, { degree: e.target.value as string })}
										/>
									</FieldCell>
									<FieldCell>
										<AppInput
											label="Specialization / field (optional)"
											value={deg.specialization || ''}
											placeholder="e.g. Cardiology, Pediatrics"
											onChange={(e) => handleDegreeFieldChange(index, { specialization: e.target.value })}
										/>
									</FieldCell>
									<FieldCell>
										<AppSelect
											label="College / university *"
											value={deg.college || ''}
											options={COLLEGE_OPTIONS}
											placeholder="Select college or university"
											onChange={(e) => handleDegreeFieldChange(index, { college: e.target.value as string })}
										/>
									</FieldCell>
									<FieldCell>
										<AppInput
											label="Year of passing *"
											value={deg.yearOfPassing || ''}
											placeholder="YYYY"
											onChange={(e) => handleDegreeFieldChange(index, { yearOfPassing: e.target.value })}
										/>
									</FieldCell>
									<FieldCell full>
										<UploadBox
											label="Qualification proof *"
											description="Submit council registration proof or passing certificate (image or PDF)."
											fileName={deg.qualificationProof}
											onChange={(file) =>
												handleDegreeFieldChange(index, {
													qualificationProof: file.name,
													qualificationFile: file,
												})
											}
										/>
									</FieldCell>
								</FieldGrid>
							</Box>
						))}
					</Box>
				)}
				{saveBar}
			</ProfileCard>
		</ProfileGrid>
	)
}
