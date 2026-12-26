// src/features/doctor/profile/components/DoctorAchievementsTab.tsx
//
// "Achievements": the doctor's awards, research, publications, conferences, certifications and recognitions. The list shows one card per
// achievement (edit and remove on it); Add / Edit opens the form in place of the list. Same flow as the mobile app: a supporting document
// is optional and goes in the same request, an achievement can be hidden from the public profile, and removing asks first.
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { ChangeEvent, DragEvent, ReactNode } from 'react'
import { Box, ButtonBase } from '@mui/material'
import EmojiEventsOutlinedIcon from '@mui/icons-material/EmojiEventsOutlined'
import ScienceOutlinedIcon from '@mui/icons-material/ScienceOutlined'
import ArticleOutlinedIcon from '@mui/icons-material/ArticleOutlined'
import GroupsOutlinedIcon from '@mui/icons-material/GroupsOutlined'
import WorkspacePremiumOutlinedIcon from '@mui/icons-material/WorkspacePremiumOutlined'
import MilitaryTechOutlinedIcon from '@mui/icons-material/MilitaryTechOutlined'
import dayjs from 'dayjs'
import { toast } from 'react-toastify'

import ProfileCard, { AddTile, IconAction, ProfileGrid } from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../../components/common/ProfileShell/profileIcons'
import ViewDocumentButton from '../../../../components/common/ViewDocumentButton/ViewDocumentButton'
import DeskButton from '../../../../components/common/Button/DeskButton'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import ConfirmModal from '../../../../components/common/Modal/ConfirmModal'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import AppInput from '../../../../components/common/Input/AppInput'
import AppDatePicker from '../../../../components/common/DatePicker/AppDatePicker'
import AppSwitch from '../../../../components/common/Switch/AppSwitch'
import AppSkeleton from '../../../../components/common/Skeleton/AppSkeleton'
import type { DoctorAchievementItem, DoctorAchievementType } from '../../../../types/doctor-profile'
import {
	getAchievements,
	createAchievement,
	updateAchievement,
	deleteAchievement,
	type AchievementPayload,
} from '../../doctorService'

/** What the page shows while the form is open: nothing (the list), a new achievement, or one being edited. */
export type AchievementsFormMode = 'add' | 'edit' | null

// ── Category metadata ──────────────────────────────────────────────────────────

interface CategoryMeta {
	value: DoctorAchievementType
	label: string
	icon: ReactNode
	color: string
}

const CATEGORIES: CategoryMeta[] = [
	{ value: 'Award', label: 'Award', icon: <EmojiEventsOutlinedIcon sx={{ fontSize: 18 }} />, color: '#B4532A' },
	{ value: 'Research', label: 'Research', icon: <ScienceOutlinedIcon sx={{ fontSize: 18 }} />, color: '#2B6F71' },
	{
		value: 'Publication',
		label: 'Publication',
		icon: <ArticleOutlinedIcon sx={{ fontSize: 18 }} />,
		color: '#6A4BB5',
	},
	{ value: 'Conference', label: 'Conference', icon: <GroupsOutlinedIcon sx={{ fontSize: 18 }} />, color: '#2463A8' },
	{
		value: 'Certification',
		label: 'Certification',
		icon: <WorkspacePremiumOutlinedIcon sx={{ fontSize: 18 }} />,
		color: '#1E7A4E',
	},
	{
		value: 'Recognition',
		label: 'Recognition',
		icon: <MilitaryTechOutlinedIcon sx={{ fontSize: 18 }} />,
		color: '#8A5300',
	},
]

const getCategoryMeta = (type: string): CategoryMeta => CATEGORIES.find((c) => c.value === type) ?? CATEGORIES[0]

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024
const ACCEPTED_FILE_TYPES = ['application/pdf', 'image/jpeg', 'image/jpg', 'image/png']

// ── Form state ──────────────────────────────────────────────────────────────────

interface AchievementFormState {
	title: string
	achievement_type: DoctorAchievementType | ''
	achievement_date: string | null
	organization: string
	description: string
	is_public: boolean
	documentFile: File | null
	documentName: string | null
	/** The link of the document already stored for this achievement. */
	documentUrl: string | null
}

const EMPTY_FORM: AchievementFormState = {
	title: '',
	achievement_type: '',
	achievement_date: null,
	organization: '',
	description: '',
	is_public: true,
	documentFile: null,
	documentName: null,
	documentUrl: null,
}

interface FormErrors {
	title?: string
	achievement_type?: string
	document?: string
}

interface DoctorAchievementsTabProps {
	/** Which screen is open: the page changes its title and back link to match (null = the list). */
	formMode: AchievementsFormMode
	onFormModeChange: (mode: AchievementsFormMode) => void
}

export default function DoctorAchievementsTab({ formMode, onFormModeChange }: DoctorAchievementsTabProps) {
	const [achievements, setAchievements] = useState<DoctorAchievementItem[]>([])
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	const [editingId, setEditingId] = useState<string | null>(null)
	const [form, setForm] = useState<AchievementFormState>(EMPTY_FORM)
	const [formErrors, setFormErrors] = useState<FormErrors>({})
	const [saving, setSaving] = useState(false)
	const [isDragging, setIsDragging] = useState(false)
	const fileInputRef = useRef<HTMLInputElement | null>(null)

	// the achievement waiting for "Remove?" to be confirmed
	const [removing, setRemoving] = useState<DoctorAchievementItem | null>(null)
	const [removeBusy, setRemoveBusy] = useState(false)

	const fetchAchievements = useCallback(async () => {
		setLoading(true)
		setError(null)
		try {
			const res = await getAchievements()
			if (res.success) {
				setAchievements(res.data ?? [])
			} else {
				setError(res.message || 'Failed to load achievements')
			}
		} catch {
			setError('Failed to load achievements')
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		fetchAchievements()
	}, [fetchAchievements])

	const sortedAchievements = useMemo(
		() =>
			[...achievements].sort((a, b) => {
				const da = a.achievement_date ? dayjs(a.achievement_date).valueOf() : 0
				const db = b.achievement_date ? dayjs(b.achievement_date).valueOf() : 0
				return db - da
			}),
		[achievements]
	)

	// ── Form helpers ─────────────────────────────────────────────────────────────

	const resetForm = () => {
		setEditingId(null)
		setForm(EMPTY_FORM)
		setFormErrors({})
	}

	const openAdd = () => {
		resetForm()
		onFormModeChange('add')
	}

	const openEdit = (item: DoctorAchievementItem) => {
		setEditingId(item.id)
		setForm({
			title: item.title,
			achievement_type: item.achievement_type,
			achievement_date: item.achievement_date ?? null,
			organization: item.organization ?? '',
			description: item.description ?? '',
			is_public: item.is_public,
			documentFile: null,
			documentName: item.document_s3_key
				? (item.document_s3_key.split('?')[0].split('/').pop() ?? 'Document')
				: null,
			documentUrl: item.document_s3_key ?? null,
		})
		setFormErrors({})
		onFormModeChange('edit')
	}

	const closeForm = () => {
		resetForm()
		onFormModeChange(null)
	}

	// ── File handling ────────────────────────────────────────────────────────────

	const applyFile = (file: File | null) => {
		if (!file) return
		if (!ACCEPTED_FILE_TYPES.includes(file.type)) {
			setFormErrors((prev) => ({ ...prev, document: 'Only PDF, JPG, or PNG files are supported' }))
			return
		}
		if (file.size > MAX_FILE_SIZE_BYTES) {
			setFormErrors((prev) => ({ ...prev, document: 'File size must be 5MB or less' }))
			return
		}
		setFormErrors((prev) => ({ ...prev, document: undefined }))
		setForm((prev) => ({ ...prev, documentFile: file, documentName: file.name, documentUrl: null }))
	}

	const handleFileInputChange = (e: ChangeEvent<HTMLInputElement>) => {
		applyFile(e.target.files?.[0] ?? null)
		e.target.value = ''
	}

	const handleDrop = (e: DragEvent<HTMLDivElement>) => {
		e.preventDefault()
		setIsDragging(false)
		applyFile(e.dataTransfer.files?.[0] ?? null)
	}

	const handleRemoveFile = () => {
		setForm((prev) => ({ ...prev, documentFile: null, documentName: null, documentUrl: null }))
		setFormErrors((prev) => ({ ...prev, document: undefined }))
	}

	// ── Validation & save ────────────────────────────────────────────────────────

	const validate = (): boolean => {
		const errors: FormErrors = {}
		if (!form.title.trim()) errors.title = 'Achievement title is required'
		if (!form.achievement_type) errors.achievement_type = 'Please select a category'
		setFormErrors((prev) => ({ ...prev, ...errors }))
		return !errors.title && !errors.achievement_type
	}

	const handleSave = async () => {
		if (!validate()) return
		setSaving(true)
		try {
			const payload: AchievementPayload = {
				title: form.title.trim(),
				achievement_type: form.achievement_type as DoctorAchievementType,
				organization: form.organization.trim() || null,
				achievement_date: form.achievement_date || null,
				description: form.description.trim() || null,
				is_public: form.is_public,
			}

			if (editingId) {
				const res = await updateAchievement(editingId, payload, form.documentFile)
				toast.success(res.message || 'Achievement updated successfully')
			} else {
				const res = await createAchievement(payload, form.documentFile)
				toast.success(res.message || 'Achievement added successfully')
			}

			closeForm()
			await fetchAchievements()
		} catch {
			// Global API interceptor already surfaces a toast for the failure.
		} finally {
			setSaving(false)
		}
	}

	// "Remove": a soft delete on the server; the list follows once it worked.
	const handleConfirmRemove = async () => {
		if (!removing) return
		setRemoveBusy(true)
		try {
			await deleteAchievement(removing.id)
			toast.success('Achievement removed')
			setRemoving(null)
			await fetchAchievements()
		} catch {
			// Global API interceptor already surfaces a toast for the failure.
		} finally {
			setRemoveBusy(false)
		}
	}

	// ── Loading / error guards ───────────────────────────────────────────────────

	if (loading) {
		return (
			<ProfileGrid>
				{[1, 2, 3, 4].map((i) => (
					<ProfileCard key={i} span={1}>
						<AppSkeleton height={20} width={120} />
						<AppSkeleton height={60} />
					</ProfileCard>
				))}
			</ProfileGrid>
		)
	}

	if (error) {
		return (
			<ProfileCard>
				<Box sx={{ color: DESK.danger, fontSize: 14 }}>{error}</Box>
				<Box>
					<DeskButton label="Retry" kind="secondary" fullWidth={false} onClick={fetchAchievements} />
				</Box>
			</ProfileCard>
		)
	}

	// ── Form view ────────────────────────────────────────────────────────────────

	if (formMode !== null) {
		return (
			<ProfileGrid>
				<ProfileCard title="Achievement info" sub="What you achieved and when.">
					<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
						<AppInput
							label="Achievement title *"
							placeholder="e.g. Outstanding contribution to cardiology 2024"
							value={form.title}
							onChange={(e) => {
								setForm((prev) => ({ ...prev, title: e.target.value }))
								if (formErrors.title) setFormErrors((prev) => ({ ...prev, title: undefined }))
							}}
							error={Boolean(formErrors.title)}
							helperText={formErrors.title}
						/>

						<Box>
							<Box sx={{ fontSize: 13, fontWeight: 700, mb: '8px' }}>Category *</Box>
							<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
								{CATEGORIES.map((cat) => {
									const selected = form.achievement_type === cat.value
									return (
										<ButtonBase
											key={cat.value}
											onClick={() => {
												setForm((prev) => ({ ...prev, achievement_type: cat.value }))
												if (formErrors.achievement_type)
													setFormErrors((prev) => ({ ...prev, achievement_type: undefined }))
											}}
											aria-pressed={selected}
											sx={{
												height: 38,
												px: '14px',
												gap: '6px',
												borderRadius: '9999px',
												border: `1px solid ${selected ? DESK.primary : DESK.lineStrong}`,
												bgcolor: selected ? DESK.primarySoft : DESK.raised,
												color: selected ? DESK.primary : DESK.inkSoft,
												fontFamily: 'inherit',
												fontSize: 14,
												fontWeight: selected ? 800 : 600,
											}}
										>
											{cat.icon}
											{cat.label}
										</ButtonBase>
									)
								})}
							</Box>
							{formErrors.achievement_type && (
								<Box sx={{ fontSize: 12, color: DESK.danger, mt: '6px' }}>
									{formErrors.achievement_type}
								</Box>
							)}
						</Box>

						<Box
							sx={{
								display: 'grid',
								gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(2, minmax(0, 1fr))' },
								gap: '18px 24px',
							}}
						>
							<Box>
								<AppDatePicker
									label="Date awarded"
									labelPosition="top"
									value={form.achievement_date}
									onChange={(val) => setForm((prev) => ({ ...prev, achievement_date: val }))}
									format="DD/MM/YYYY"
									valueFormat="YYYY-MM-DD"
									placeholder="DD/MM/YYYY"
									disableFuture
								/>
								<Box sx={{ mt: '4px', fontSize: 12, color: DESK.muted }}>Optional</Box>
							</Box>
							<AppInput
								label="Issuing organisation / hospital"
								placeholder="e.g. Royal College of Surgeons"
								value={form.organization}
								onChange={(e) => setForm((prev) => ({ ...prev, organization: e.target.value }))}
							/>
						</Box>

						<AppInput
							label="Description"
							placeholder="A line or two about it (optional)"
							value={form.description}
							multiline
							rows={4}
							helperText="Shown under the title on your public profile."
							onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
						/>
					</Box>
				</ProfileCard>

				<ProfileCard
					title="Verification document"
					sub="Optional · our team checks it in 1–2 working days."
					span={1}
				>
					<input
						ref={fileInputRef}
						type="file"
						hidden
						accept=".pdf,.jpg,.jpeg,.png"
						onChange={handleFileInputChange}
					/>
					<Box
						onDragOver={(e) => {
							e.preventDefault()
							setIsDragging(true)
						}}
						onDragLeave={() => setIsDragging(false)}
						onDrop={handleDrop}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '12px',
							p: '12px 14px',
							border: `1.5px dashed ${isDragging ? DESK.primary : DESK.field}`,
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
						<Box
							sx={{
								flex: 1,
								minWidth: 0,
								display: 'flex',
								alignItems: 'center',
								gap: '8px',
								flexWrap: 'wrap',
							}}
						>
							<Box sx={{ fontSize: 13, fontWeight: 700, wordBreak: 'break-all' }}>
								{form.documentName ?? 'No file chosen'}
							</Box>
							{form.documentName ? (
								<StatusPill tone="wait" label="In review" />
							) : (
								<StatusPill tone="done" label="Optional" />
							)}
						</Box>
						<ViewDocumentButton file={form.documentFile} url={form.documentUrl} />
						{form.documentName && (
							<IconAction
								icon={PROFILE_ICONS.trash}
								label="Remove file"
								danger
								onClick={handleRemoveFile}
							/>
						)}
						<IconAction
							icon={form.documentName ? PROFILE_ICONS.edit : PROFILE_ICONS.upload}
							label={form.documentName ? 'Replace document' : 'Upload document'}
							onClick={() => fileInputRef.current?.click()}
						/>
					</Box>
					<Box sx={{ fontSize: 12, color: formErrors.document ? DESK.danger : DESK.muted }}>
						{formErrors.document ?? 'PDF, JPG or PNG · max 5 MB'}
					</Box>
				</ProfileCard>

				<ProfileCard title="Profile visibility" sub="Choose who can see this achievement." span={1}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
						<Box sx={{ flex: 1 }}>
							<Box sx={{ fontSize: 14, fontWeight: 700 }}>Show on public profile</Box>
							<Box sx={{ fontSize: 12, color: DESK.muted }}>
								Visible to patients on your public profile
							</Box>
						</Box>
						<AppSwitch
							checked={form.is_public}
							onChange={(e) => setForm((prev) => ({ ...prev, is_public: e.target.checked }))}
						/>
					</Box>
				</ProfileCard>

				<ProfileCard>
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: '12px',
							flexWrap: 'wrap',
						}}
					>
						<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
							Fields marked * are required
						</Box>
						<Box sx={{ display: 'flex', gap: '8px' }}>
							<DeskButton label="Cancel" kind="secondary" onClick={closeForm} />
							<DeskButton
								label="Save achievement"
								kind="primary"
								loading={saving}
								onClick={() => void handleSave()}
							/>
						</Box>
					</Box>
				</ProfileCard>
			</ProfileGrid>
		)
	}

	// ── List view ────────────────────────────────────────────────────────────────

	const publicCount = achievements.filter((a) => a.is_public).length

	return (
		<>
			<ProfileGrid>
				<Box
					sx={{
						gridColumn: 'span 2',
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '12px',
						flexWrap: 'wrap',
					}}
				>
					<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
						{achievements.length === 0
							? 'Nothing added yet'
							: `${achievements.length} ${achievements.length === 1 ? 'achievement' : 'achievements'} · ${publicCount} shown on your public profile`}
					</Box>
					<DeskButton
						label="Add achievement"
						kind="primary"
						icon={DESK_ICONS.plus}
						fullWidth={false}
						onClick={openAdd}
					/>
				</Box>

				{sortedAchievements.map((item) => {
					const meta = getCategoryMeta(item.achievement_type)
					const date = item.achievement_date ? dayjs(item.achievement_date, 'YYYY-MM-DD') : null
					const subLine = [item.organization, date?.isValid() ? date.format('DD/MM/YYYY') : null]
						.filter(Boolean)
						.join(' · ')
					return (
						<ProfileCard key={item.id} span={1}>
							<Box sx={{ display: 'flex', gap: '12px', alignItems: 'flex-start' }}>
								<Box
									sx={{
										width: 40,
										height: 40,
										borderRadius: '10px',
										bgcolor: `${meta.color}18`,
										color: meta.color,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0,
									}}
								>
									{meta.icon}
								</Box>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Box
										sx={{
											fontSize: 11,
											fontWeight: 800,
											letterSpacing: '0.06em',
											textTransform: 'uppercase',
											color: meta.color,
										}}
									>
										{item.achievement_type}
									</Box>
									<Box sx={{ fontSize: 16, fontWeight: 800, overflowWrap: 'anywhere' }}>
										{item.title}
									</Box>
									{subLine && <Box sx={{ fontSize: 13, color: DESK.muted }}>{subLine}</Box>}
								</Box>
							</Box>
							{item.description && (
								<Box
									sx={{
										fontSize: 13,
										color: DESK.inkSoft,
										display: '-webkit-box',
										WebkitLineClamp: 2,
										WebkitBoxOrient: 'vertical',
										overflow: 'hidden',
									}}
								>
									{item.description}
								</Box>
							)}
							<Box
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '8px',
									pt: '14px',
									mt: 'auto',
									borderTop: `1px solid ${DESK.lineSoft}`,
								}}
							>
								<Box sx={{ flex: 1, display: 'flex', gap: '6px', flexWrap: 'wrap' }}>
									<StatusPill
										tone={item.is_public ? 'ok' : 'done'}
										label={item.is_public ? 'Public' : 'Only you'}
									/>
									{item.document_s3_key ? (
										<StatusPill tone="wait" label="In review" />
									) : (
										<StatusPill tone="done" label="No document" />
									)}
								</Box>
								<IconAction
									icon={PROFILE_ICONS.edit}
									label="Edit achievement"
									onClick={() => openEdit(item)}
								/>
								<IconAction
									icon={PROFILE_ICONS.trash}
									label="Remove achievement"
									danger
									onClick={() => setRemoving(item)}
								/>
							</Box>
						</ProfileCard>
					)
				})}

				{achievements.length === 0 && (
					<AddTile
						label="Add your first achievement"
						sub="Highlight your awards, certifications, research and publications to build trust with patients and peers."
						onClick={openAdd}
					/>
				)}
			</ProfileGrid>

			<ConfirmModal
				open={Boolean(removing)}
				onClose={() => !removeBusy && setRemoving(null)}
				onConfirm={() => void handleConfirmRemove()}
				variant="delete"
				title={`Remove "${removing?.title ?? ''}"?`}
				description="It will no longer show on your profile."
				confirmLabel="Remove"
				loading={removeBusy}
			/>
		</>
	)
}
