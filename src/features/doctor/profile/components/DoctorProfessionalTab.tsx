// src/features/doctor/profile/components/DoctorProfessionalTab.tsx
//
// "Professional & documents": Practice (specialisation, experience, areas of expertise, treatments), About you (bio),
// Qualifications (one row per degree, opened to edit) and Documents (council registration number and proof).
import { useState, useEffect, useRef } from 'react'
import { Box } from '@mui/material'
import AppInput from '../../../../components/common/Input/AppInput'
import AppSelect from '../../../../components/common/Select/AppSelect'
import type { DoctorProfileProfessional, DoctorDegree, DoctorAdditionalDetail } from '../../../../types/doctor-profile'
import ProfileCard, {
	ProfileGrid,
	FieldGrid,
	FieldCell,
	SaveBar,
	FormSection,
	IconAction,
} from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS, RAIL_TONES } from '../../../../components/common/ProfileShell/profileIcons'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import DeskButton from '../../../../components/common/Button/DeskButton'
import DeskDialog from '../../../../components/common/Modal/DeskDialog'
import { PROFILE_FIELD_SX } from '../../../../components/common/ProfileShell/ProfileShell'
import ViewDocumentButton from '../../../../components/common/ViewDocumentButton/ViewDocumentButton'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import { DESK } from '../../../../styles/deskTokens'
import { ProfileRowsSkeleton } from '../../../../components/common/ProfileShell/ProfileSkeleton'
import DoctorExpertiseFields from './DoctorExpertiseFields'
import { getSpecialities, getProfessionalDetails, updateProfessionalDetails } from '../../doctorService'
import type { ProfessionalDetailsServer } from '../../doctorService'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'

interface DoctorProfessionalTabProps {
	data: DoctorProfileProfessional
	onChange: (updated: Partial<DoctorProfileProfessional>) => void
	onSaveSuccess?: () => void
	/** Areas of expertise and treatments: they have their own save (the page owns that call). */
	additional?: {
		data: DoctorAdditionalDetail
		onChange: (updated: Partial<DoctorAdditionalDetail>) => void
		onSave: () => void | Promise<void>
	}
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

const labelOf = (options: { value: string; label: string }[], value?: string) =>
	options.find((o) => o.value === value)?.label ?? value ?? ''

/** The review state of an uploaded document (`approved`, `pending`, `rejected`, `reupload`) as a chip; nothing when there is no file. */
function ReviewPill({ status }: { status?: string | null }) {
	if (!status) return null
	if (status === 'approved') return <StatusPill tone="ok" label="Verified" />
	if (status === 'rejected') return <StatusPill tone="bad" label="Rejected" />
	if (status === 'reupload') return <StatusPill tone="bad" label="Upload again" />
	return <StatusPill tone="wait" label="In review" />
}

/** A document row: file tile, name, and Upload / Replace. */
function UploadBox({
	label,
	description,
	fileName,
	status,
	fileAsLabel = false,
	file,
	onChange,
}: {
	label: string
	description?: string
	/** The file picked now, or the one already stored: a key or a signed link, shown as its file name. */
	fileName?: string
	/** Review status of the stored file. */
	status?: string | null
	/** Show the file's name as the row's title (and not again under it). */
	fileAsLabel?: boolean
	/** The file picked now (not saved yet): it can be opened with the eye button. */
	file?: File | null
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
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
					<Box sx={{ fontSize: 13, fontWeight: 700, wordBreak: 'break-all' }}>
						{fileAsLabel && fileName ? fileName.split('?')[0].split('/').pop() : label}
					</Box>
					<ReviewPill status={fileName ? status : null} />
				</Box>
				{description && <Box sx={{ fontSize: 12, color: DESK.muted }}>{description}</Box>}
				{fileName && !fileAsLabel && (
					<Box sx={{ fontSize: 12, color: DESK.primary, fontWeight: 700, wordBreak: 'break-all' }}>
						{fileName.split('?')[0].split('/').pop()}
					</Box>
				)}
			</Box>
			<ViewDocumentButton file={file} url={fileName} />
			<IconAction
				icon={fileName ? PROFILE_ICONS.edit : PROFILE_ICONS.upload}
				label={fileName ? 'Replace document' : 'Upload document'}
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
					e.target.value = ''
				}}
			/>
		</Box>
	)
}

export default function DoctorProfessionalTab({
	data,
	onChange,
	onSaveSuccess,
	additional,
}: DoctorProfessionalTabProps) {
	const [isSaving, setIsSaving] = useState(false)
	const [saved, setSaved] = useState(data)
	const [savedAdditional, setSavedAdditional] = useState(additional?.data)
	const [specialities, setSpecialities] = useState<SpecialityValue[]>([])
	// the qualification open in the edit window; `original` is what it was before (null for a new one), to restore on Cancel
	const [editing, setEditing] = useState<{ index: number; original: DoctorDegree | null } | null>(null)
	// what the server holds for the documents (ID files and review states), and the ID files picked and not saved yet
	const [server, setServer] = useState<ProfessionalDetailsServer>({})
	const [idFiles, setIdFiles] = useState<Record<string, File>>({})
	const [serverLoaded, setServerLoaded] = useState(false)
	// the ID type shown in the Documents card ('' = the first stored one, else the first type)
	const [idType, setIdType] = useState('')

	const professionalDirty = JSON.stringify(data) !== JSON.stringify(saved)
	const additionalDirty = !!additional && JSON.stringify(additional.data) !== JSON.stringify(savedAdditional)
	const idDirty = Object.keys(idFiles).length > 0
	const isDirty = professionalDirty || additionalDirty || idDirty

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

	useEffect(() => {
		const loadServer = async () => {
			try {
				setServer(await getProfessionalDetails())
			} catch (err) {
				console.error('Failed to load the document details', err)
			} finally {
				setServerLoaded(true)
			}
		}
		void loadServer()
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
		const next = [...(data.degrees || []), newDegree]
		onChange({ degrees: next })
		setEditing({ index: next.length - 1, original: null })
	}

	const handleRemoveDegree = (index: number) => {
		const currentDegrees = (data.degrees || []).filter((_, idx) => idx !== index)
		onChange({ degrees: currentDegrees })
		setEditing(null)
	}

	const handleEditDegree = (index: number) => {
		setEditing({ index, original: { ...(data.degrees || [])[index] } })
	}

	// Cancel: a new qualification is dropped, an existing one goes back to what it was.
	const handleCancelEditing = () => {
		if (!editing) return
		if (editing.original === null) {
			onChange({ degrees: (data.degrees || []).filter((_, idx) => idx !== editing.index) })
		} else {
			handleDegreeFieldChange(editing.index, editing.original)
		}
		setEditing(null)
	}

	// Done: closes the window once the required fields are filled (the card's Save keeps it).
	const handleDoneEditing = () => {
		const deg = editing ? (data.degrees || [])[editing.index] : undefined
		if (!deg?.degree || !deg.college || !deg.yearOfPassing) {
			toast.error('Please fill in the degree, college and year of passing.')
			return
		}
		setEditing(null)
	}

	/** Areas of expertise and treatments have their own save. False when it failed (the shared API client shows why): the edits stay. */
	const saveAdditional = async (): Promise<boolean> => {
		if (!additionalDirty || !additional) return true
		try {
			await additional.onSave()
			setSavedAdditional(additional.data)
			return true
		} catch (error) {
			console.error('Failed to save areas of expertise and treatments', error)
			return false
		}
	}

	const handleSave = async () => {
		// Only areas of expertise / treatments changed: just their own save
		if (!professionalDirty && !idDirty) {
			setIsSaving(true)
			try {
				if (await saveAdditional()) toast.success('Professional details saved successfully!')
			} finally {
				setIsSaving(false)
			}
			return
		}

		// Validation: before anything is saved, so a refusal leaves the server and the edits as they were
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

		if (!data.specialization_id) {
			toast.error('Please select your specialisation.')
			return
		}

		if (!data.experience) {
			toast.error('Please select your years of experience.')
			return
		}

		if (!data.registrationNumber) {
			toast.error('Registration number is required.')
			return
		}

		// at least one government ID is compulsory (checked once the document types have loaded)
		if (idTypes.length > 0 && !hasIdDocument) {
			toast.error('Please upload at least one government ID.')
			return
		}

		setIsSaving(true)
		try {
			if (!(await saveAdditional())) return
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
				identityDocuments: idFiles,
			})

			toast.success('Professional details saved successfully!')
			setSaved(data)
			setIdFiles({})
			setEditing(null)
			onSaveSuccess?.()
		} catch (error) {
			toast.error('Something went wrong. Please try again.')
			console.error(error)
		} finally {
			setIsSaving(false)
		}
	}

	const discard = () => {
		onChange(saved)
		if (additional && savedAdditional) additional.onChange(savedAdditional)
		setIdFiles({})
		setEditing(null)
	}

	const idTypes = server.identity_document_types ?? []
	const storedIds = (server.identity_documents ?? []).filter((d) => d.url)
	const hasIdDocument = storedIds.length > 0 || Object.keys(idFiles).length > 0
	const activeIdType = idType || storedIds[0]?.type || idTypes[0]?.code || ''
	const activeId = idTypes.find((t) => t.code === activeIdType)
	const activeStored = storedIds.find((d) => d.type === activeIdType)
	const activePicked = idFiles[activeIdType]
	const registrationVerified = server.registration_status === 'approved'
	const degrees = data.degrees || []
	const editingDeg = editing ? degrees[editing.index] : undefined

	return (
		<ProfileGrid>
			<ProfileCard>
				<FormSection title="Practice">
					<FieldGrid>
						<FieldCell full>
							<AppSelect
								label="Specialisation *"
								value={data.specialization_id || ''}
								options={specialities}
								placeholder="Select your specialization"
								// set at registration: the server does not take a change here (the app shows it read-only too)
								disabled
								onChange={(e) => {
									const selected = specialities.find((s) => s.value === e.target.value)

									onChange({
										specialization_id: selected?.value || '',
										specialization_label: selected?.label || '',
									})
								}}
							/>
						</FieldCell>
						{additional && (
							<FieldCell full>
								<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
									<DoctorExpertiseFields data={additional.data} onChange={additional.onChange} />
								</Box>
							</FieldCell>
						)}
					</FieldGrid>
				</FormSection>

				<FormSection
					title="Medical registration"
					badge={registrationVerified ? 'Verified' : undefined}
					sub="Changes to your registration number or certificate are checked by our team. Patients can still book you meanwhile."
				>
					<FieldGrid>
						<FieldCell>
							<AppInput
								label="Registration number *"
								value={data.registrationNumber}
								placeholder="Enter registration number"
								helperText={
									registrationVerified ? 'Verified · changes go through a separate check.' : undefined
								}
								onChange={(e) => onChange({ registrationNumber: e.target.value })}
							/>
						</FieldCell>
						<FieldCell>
							<AppSelect
								label="Years of experience *"
								value={data.experience || ''}
								options={EXPERIENCE_OPTIONS}
								placeholder="Select years of experience"
								onChange={(e) => onChange({ experience: e.target.value as string })}
							/>
						</FieldCell>
						<FieldCell full>
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
								<Box sx={{ fontSize: 13, fontWeight: 700 }}>
									Registration certificate (state council / NMC)
								</Box>
								<UploadBox
									label="Not uploaded"
									fileAsLabel
									description="Image or PDF of your council registration."
									fileName={data.registrationProof}
									file={data.registrationFile}
									status={server.registration_status}
									onChange={(file) =>
										onChange({ registrationProof: file.name, registrationFile: file })
									}
								/>
							</Box>
						</FieldCell>
					</FieldGrid>
				</FormSection>

				<FormSection title="About you">
					<AppInput
						label="Bio"
						value={data.about}
						placeholder="e.g. I treat heart failure and high BP, and focus on preventive care."
						helperText={
							data.about
								? undefined
								: 'No bio yet. Patients are more likely to book doctors who add 2–3 lines.'
						}
						multiline
						rows={4}
						onChange={(e) => onChange({ about: e.target.value })}
					/>
				</FormSection>

				<FormSection
					title="Qualifications & achievements"
					sub="New qualifications show on your profile after we check the certificate."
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
								label="Add qualification"
								kind="primary"
								size="md"
								icon={PROFILE_ICONS.plus}
								fullWidth={false}
								onClick={handleAddDegree}
							/>
						</Box>
					) : (
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
							{degrees.map((deg, index) => {
								const title = [
									deg.degree ? deg.degree.toUpperCase() : 'New qualification',
									deg.specialization,
								]
									.filter(Boolean)
									.join(', ')
								const detail = [labelOf(COLLEGE_OPTIONS, deg.college), deg.yearOfPassing]
									.filter(Boolean)
									.join(' · ')
								return (
									<Box
										key={deg.id ?? index}
										sx={{
											border: `1px solid ${DESK.line}`,
											borderRadius: '12px',
											p: '12px 14px',
											display: 'flex',
											flexDirection: 'column',
											gap: '16px',
										}}
									>
										<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
											<Box
												sx={{
													width: 36,
													height: 36,
													borderRadius: '10px',
													bgcolor: RAIL_TONES.lilac[0],
													color: RAIL_TONES.lilac[1],
													display: 'flex',
													alignItems: 'center',
													justifyContent: 'center',
													flexShrink: 0,
												}}
											>
												<DeskIcon d={PROFILE_ICONS.grad} size={18} />
											</Box>
											<Box sx={{ flex: 1, minWidth: 0 }}>
												<Box
													sx={{
														display: 'flex',
														alignItems: 'center',
														gap: '8px',
														flexWrap: 'wrap',
													}}
												>
													<Box sx={{ fontSize: 14, fontWeight: 800 }}>{title}</Box>
													{deg.qualificationProof ? (
														<ReviewPill
															status={
																server.degrees?.find((d) => d.id === deg.id)
																	?.certificate_status ?? 'pending'
															}
														/>
													) : (
														<StatusPill tone="wait" label="Certificate needed" />
													)}
												</Box>
												{detail && <Box sx={{ fontSize: 13, color: DESK.muted }}>{detail}</Box>}
											</Box>
											<IconAction
												icon={PROFILE_ICONS.edit}
												label="Edit qualification"
												onClick={() => handleEditDegree(index)}
											/>
											{degrees.length > 1 && (
												<IconAction
													icon={PROFILE_ICONS.trash}
													label="Remove qualification"
													danger
													onClick={() => handleRemoveDegree(index)}
												/>
											)}
										</Box>
									</Box>
								)
							})}
						</Box>
					)}
				</FormSection>

				<FormSection
					title="Documents"
					sub="Upload at least one government ID. Our team checks each upload, usually within 1–2 working days."
				>
					{!serverLoaded ? (
						<ProfileRowsSkeleton rows={2} />
					) : idTypes.length === 0 ? (
						<Box sx={{ fontSize: 13, color: DESK.muted }}>Document types could not be loaded.</Box>
					) : (
						<>
							<AppSelect
								label="Government ID type"
								value={activeIdType}
								options={idTypes.map((t) => ({
									value: t.code,
									label:
										storedIds.some((d) => d.type === t.code) || idFiles[t.code]
											? `${t.label} (added)`
											: t.label,
								}))}
								onChange={(e) => setIdType(e.target.value as string)}
							/>
							{activeId && (
								<UploadBox
									label="Not uploaded"
									fileAsLabel
									fileName={activePicked ? activePicked.name : (activeStored?.url ?? undefined)}
									file={activePicked}
									status={activePicked ? 'pending' : activeStored?.status}
									description={
										activePicked || activeStored?.url ? undefined : 'Image or PDF, up to 10 MB.'
									}
									onChange={(file) => setIdFiles((prev) => ({ ...prev, [activeId.code]: file }))}
								/>
							)}
							{!hasIdDocument && (
								<Box sx={{ fontSize: 12, color: DESK.danger }}>A government ID is required.</Box>
							)}
						</>
					)}
				</FormSection>

				<DeskDialog
					open={editing !== null && !!editingDeg}
					title={editing?.original === null ? 'Add qualification' : 'Edit qualification'}
					sub="Your degree, with the certificate our team checks."
					okLabel="Done"
					hideCancel
					width={600}
					onClose={handleCancelEditing}
					onOk={handleDoneEditing}
				>
					{editing && editingDeg && (
						<Box sx={PROFILE_FIELD_SX}>
							<FieldGrid>
								<FieldCell>
									<AppSelect
										label="Degree *"
										value={editingDeg.degree || ''}
										options={DEGREE_OPTIONS}
										onChange={(e) =>
											handleDegreeFieldChange(editing.index, { degree: e.target.value as string })
										}
									/>
								</FieldCell>
								<FieldCell>
									<AppInput
										label="Specialization / field (optional)"
										value={editingDeg.specialization || ''}
										placeholder="e.g. Cardiology, Pediatrics"
										onChange={(e) =>
											handleDegreeFieldChange(editing.index, { specialization: e.target.value })
										}
									/>
								</FieldCell>
								<FieldCell>
									<AppSelect
										label="College / university *"
										value={editingDeg.college || ''}
										options={COLLEGE_OPTIONS}
										placeholder="Select college or university"
										onChange={(e) =>
											handleDegreeFieldChange(editing.index, {
												college: e.target.value as string,
											})
										}
									/>
								</FieldCell>
								<FieldCell>
									<AppInput
										label="Year of passing *"
										value={editingDeg.yearOfPassing || ''}
										placeholder="YYYY"
										onChange={(e) =>
											handleDegreeFieldChange(editing.index, { yearOfPassing: e.target.value })
										}
									/>
								</FieldCell>
								<FieldCell full>
									<UploadBox
										label="Certificate *"
										description="Passing certificate (image or PDF)."
										fileName={editingDeg.qualificationProof}
										file={editingDeg.qualificationFile}
										onChange={(file) =>
											handleDegreeFieldChange(editing.index, {
												qualificationProof: file.name,
												qualificationFile: file,
											})
										}
									/>
								</FieldCell>
							</FieldGrid>
						</Box>
					)}
				</DeskDialog>
				<SaveBar bare dirty={isDirty} saving={isSaving} onSave={() => void handleSave()} onDiscard={discard} />
			</ProfileCard>
		</ProfileGrid>
	)
}
