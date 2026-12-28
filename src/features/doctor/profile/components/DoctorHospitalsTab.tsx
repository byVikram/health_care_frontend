// src/features/doctor/profile/components/DoctorHospitalsTab.tsx
//
// "My hospitals & clinics": a card per place (fees, working hours, Set availability / Edit / Make primary / Remove), the "Add hospital or
// clinic" tile (the form opens in a window) and the Consultation rules that apply to every place.
import { useEffect, useState } from 'react'
import { Box } from '@mui/material'
import { toast } from 'react-toastify'
import AppInput from '../../../../components/common/Input/AppInput'
import AppSelect from '../../../../components/common/Select/AppSelect'
import type { DoctorHospital, DoctorHospitalHours } from '../../../../types/doctor-profile'
import AppSkeleton from '../../../../components/common/Skeleton/AppSkeleton'
import ConfirmModal from '../../../../components/common/Modal/ConfirmModal'
import { PROFILE_FIELD_SX } from '../../../../components/common/ProfileShell/ProfileShell'
import DeskDialog from '../../../../components/common/Modal/DeskDialog'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import ProfileCard, {
	ProfileGrid,
	FieldGrid,
	FieldCell,
	AddTile,
	InfoLine,
	IconAction,
	SaveBar,
} from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../../components/common/ProfileShell/profileIcons'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import DeskButton from '../../../../components/common/Button/DeskButton'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import { createHospital, deleteHospital, getDoctorHospitalHours, updateHospital } from '../../doctorService'

interface DoctorHospitalsTabProps {
	hospitals: DoctorHospital[]
	onChange: (hospitals: DoctorHospital[]) => void
	/** Reloads the profile from the server (used after the primary hospital was deactivated and the server picked another). */
	onRefresh?: () => void
	/** Opens the Availability screen on this clinic. */
	onSetAvailability?: (hospitalId: string) => void
}

const EMPTY_FORM = {
	name: '',
	fullAddress: '',
	phone_number: '',
	video_consultation_fee: '',
	offline_consultation_fee: '',
	// Days after a completed visit in which the same patient's next visit at THIS place is free: 0 = none (the doctor chooses, per place)
	followUp: 0,
}

const FOLLOW_UP_OPTIONS = [
	{ value: 0, label: 'No free follow-up' },
	{ value: 3, label: '3 days' },
	{ value: 5, label: '5 days' },
	{ value: 7, label: '7 days' },
	{ value: 10, label: '10 days' },
	{ value: 15, label: '15 days' },
]

const RESCHEDULE_OPTIONS = [
	{ value: 1, label: '1 hour before' },
	{ value: 2, label: '2 hours before' },
	{ value: 3, label: '3 hours before' },
	{ value: 4, label: '4 hours before' },
	{ value: 6, label: '6 hours before' },
	{ value: 12, label: '12 hours before' },
	{ value: 24, label: '24 hours before' },
]

const PAY_AT_CLINIC_OPTIONS = [
	{ value: 'yes', label: 'Allowed' },
	{ value: 'no', label: 'Not allowed' },
]

const DEFAULT_RESCHEDULE_HOURS = 2

const getSuccessMessage = (response: unknown) => {
	if (
		typeof response === 'object' &&
		response !== null &&
		'message' in response &&
		typeof response.message === 'string'
	) {
		return response.message
	}
	return 'Hospital saved successfully'
}

const getHospitalAddressText = (hospital: DoctorHospital) => {
	const fullAddress = hospital.fullAddress.trim()
	const location = hospital.location.trim()
	if (fullAddress && location && fullAddress !== location) {
		return `${fullAddress} ${location}`.trim()
	}
	return fullAddress || location
}

const feeText = (hospital: DoctorHospital) =>
	`Clinic ₹${hospital.clinic_consultation_fee ?? 0} · Video ₹${hospital.video_consultation_fee ?? 0}`

const DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']

const toMinutes = (time: string) => {
	const [h, m] = time.split(':')
	return Number(h) * 60 + Number(m ?? 0)
}

const clock = (minutes: number) => {
	const h = Math.floor(minutes / 60)
	const m = minutes % 60
	return `${h % 12 === 0 ? 12 : h % 12}${m ? `:${String(m).padStart(2, '0')}` : ''} ${h >= 12 ? 'PM' : 'AM'}`
}

/** "Mon–Sat · 10 AM – 1 PM" from a clinic's saved weekly hours (both visit types), or '' when none are set. */
const hoursText = (hours?: DoctorHospitalHours) => {
	if (!hours) return ''
	const days = new Set<number>()
	const windows: { start: number; end: number }[] = []
	for (const [day, modes] of Object.entries(hours.availability)) {
		for (const mode of Object.values(modes)) {
			for (const blocks of Object.values(mode.sections)) {
				for (const block of blocks) {
					days.add(Number(day))
					windows.push({ start: toMinutes(block.start), end: toMinutes(block.end) })
				}
			}
		}
	}
	if (days.size === 0) return ''
	// runs of days in a row become "Mon–Fri"
	const sorted = [...days].sort((a, b) => a - b)
	const runs: number[][] = []
	for (const d of sorted) {
		const last = runs[runs.length - 1]
		if (last && d === last[last.length - 1] + 1) last.push(d)
		else runs.push([d])
	}
	const dayText = runs
		.map((run) =>
			run.length > 2
				? `${DAY_LABELS[run[0]]}–${DAY_LABELS[run[run.length - 1]]}`
				: run.map((d) => DAY_LABELS[d]).join(', ')
		)
		.join(', ')
	// the times of the blocks as they are (10 AM – 1 PM, 4 – 5 PM), not one span that hides the gap; a long list becomes one span
	const merged: { start: number; end: number }[] = []
	for (const w of windows.sort((a, b) => a.start - b.start)) {
		const last = merged[merged.length - 1]
		if (last && w.start <= last.end) last.end = Math.max(last.end, w.end)
		else merged.push({ ...w })
	}
	const timeText =
		merged.length <= 3
			? merged.map((w) => `${clock(w.start)} – ${clock(w.end)}`).join(', ')
			: `${clock(merged[0].start)} – ${clock(merged[merged.length - 1].end)}`
	return `${dayText} · ${timeText}`
}

export default function DoctorHospitalsTab({
	hospitals,
	onChange,
	onRefresh,
	onSetAvailability,
}: DoctorHospitalsTabProps) {
	const [showForm, setShowForm] = useState(false)
	const [form, setForm] = useState(EMPTY_FORM)
	const [isSaving, setIsSaving] = useState(false)

	const [editingHospitalId, setEditingHospitalId] = useState<string | null>(null)
	const [hospitalToDeactivate, setHospitalToDeactivate] = useState<DoctorHospital | null>(null)
	// the hospital a set-primary / deactivate call is running for (blocks a second click)
	const [busyHospitalId, setBusyHospitalId] = useState<string | null>(null)

	// the working hours of each clinic, for the "Hours" line of its card
	const [hours, setHours] = useState<DoctorHospitalHours[]>([])
	const [hoursLoaded, setHoursLoaded] = useState(false)
	useEffect(() => {
		const loadHours = async () => {
			try {
				setHours(await getDoctorHospitalHours())
			} catch (err) {
				console.error('Failed to load the working hours', err)
			} finally {
				setHoursLoaded(true)
			}
		}
		void loadHours()
	}, [])

	// The reschedule and pay-at-clinic rules apply to every place: shown from the primary one (or the first) and saved to all. The free
	// follow-up days are NOT among them: each place has its own (in its edit form).
	const ruleSource = hospitals.find((h) => h.isPrimary) ?? hospitals[0]
	const savedRules = {
		reschedule: ruleSource?.reschedule_allowed_until_hours ?? DEFAULT_RESCHEDULE_HOURS,
		payLater: ruleSource?.allow_pay_later ?? true,
	}
	const [rules, setRules] = useState<typeof savedRules | null>(null)
	const [isSavingRules, setIsSavingRules] = useState(false)
	const shownRules = rules ?? savedRules
	const rulesDirty = shownRules.reschedule !== savedRules.reschedule || shownRules.payLater !== savedRules.payLater

	const resetFormState = () => {
		setForm(EMPTY_FORM)
		setEditingHospitalId(null)
	}

	const handleEdit = (hospitalId: string) => {
		const h = hospitals.find((h) => h.id === hospitalId)
		if (!h) return

		setForm({
			name: h.name,
			fullAddress: h.fullAddress,
			phone_number: h.phone_number ?? '',
			video_consultation_fee:
				h.video_consultation_fee !== undefined && h.video_consultation_fee !== null
					? String(h.video_consultation_fee)
					: '',
			offline_consultation_fee:
				h.clinic_consultation_fee !== undefined && h.clinic_consultation_fee !== null
					? String(h.clinic_consultation_fee)
					: '',
			followUp: h.free_followup_validity_days ?? 0,
		})

		setEditingHospitalId(hospitalId)
		setShowForm(true)
	}

	// "Set as Primary": the server makes this hospital the only primary one; the list follows only once that worked.
	const handleSetPrimary = async (id: string) => {
		if (busyHospitalId) return
		setBusyHospitalId(id)
		try {
			const res = await updateHospital({ hospital_id: id, is_primary: true })
			onChange(hospitals.map((h) => ({ ...h, isPrimary: h.id === id })))
			toast.success(getSuccessMessage(res.data))
		} catch {
			// the shared API client already shows the server's reason
		} finally {
			setBusyHospitalId(null)
		}
	}

	const handleAskDeactivate = (hospitalId: string) => {
		setHospitalToDeactivate(hospitals.find((h) => h.id === hospitalId) ?? null)
	}

	// "Deactivate": the server removes the hospital (soft delete) and, when it was the primary one, promotes another.
	const handleConfirmDeactivate = async () => {
		if (!hospitalToDeactivate) return
		const removed = hospitalToDeactivate
		setBusyHospitalId(removed.id)
		try {
			const res = await deleteHospital(removed.id)
			onChange(hospitals.filter((h) => h.id !== removed.id))
			toast.success(getSuccessMessage(res))
			setHospitalToDeactivate(null)
			// which hospital the server made primary is only known from the server
			if (removed.isPrimary) onRefresh?.()
		} catch {
			// the shared API client already shows the server's reason
		} finally {
			setBusyHospitalId(null)
		}
	}

	const handleSave = async () => {
		const trimmedName = form.name.trim()
		const trimmedAddress = form.fullAddress.trim()
		const isPrimary = hospitals.length === 0

		if (!trimmedName) {
			toast.error('Hospital name is required')
			return
		}
		if (!trimmedAddress) {
			toast.error('Full address is required')
			return
		}

		setIsSaving(true)
		try {
			if (editingHospitalId) {
				const current = hospitals.find((h) => h.id === editingHospitalId)
				const followUp = form.followUp
				const reschedule = current?.reschedule_allowed_until_hours ?? shownRules.reschedule
				const payLater = current?.allow_pay_later ?? shownRules.payLater
				await updateHospital({
					hospital_id: editingHospitalId,
					name: trimmedName,
					full_address: trimmedAddress,
					phone_number: form.phone_number.trim(),
					video_consultation_fee: form.video_consultation_fee.trim(),
					offline_consultation_fee: form.offline_consultation_fee.trim(),
					free_followup_validity_days: followUp,
					reschedule_allowed_until_hours: reschedule,
					allow_pay_later: payLater,
				})
				const updatedHospitals = hospitals.map((h) =>
					h.id === editingHospitalId
						? {
								...h,
								name: trimmedName,
								fullAddress: trimmedAddress,
								location: trimmedAddress,
								phone_number: form.phone_number.trim(),
								video_consultation_fee: Number(form.video_consultation_fee.trim()) || 0,
								clinic_consultation_fee: Number(form.offline_consultation_fee.trim()) || 0,
								free_followup_validity_days: followUp,
								reschedule_allowed_until_hours: reschedule,
								allow_pay_later: payLater,
							}
						: h
				)
				onChange(updatedHospitals)
				toast.success('Hospital updated successfully')
			} else {
				// a new place starts with the rules that apply to the other places
				const response = await createHospital({
					name: trimmedName,
					phone_number: form.phone_number.trim(),
					full_address: trimmedAddress,
					is_primary: isPrimary,
					video_consultation_fee: form.video_consultation_fee.trim(),
					offline_consultation_fee: form.offline_consultation_fee.trim(),
					appointment_rules: {
						free_followup_validity_days: form.followUp,
						reschedule_allowed_until_hours: shownRules.reschedule,
						allow_pay_later: shownRules.payLater,
					},
				})
				const hospitalId = response.data.hospital_id
				const newHospital: DoctorHospital = {
					id: hospitalId,
					name: trimmedName,
					location: trimmedAddress,
					fullAddress: trimmedAddress,
					isPrimary: isPrimary,
					phone_number: form.phone_number.trim(),
					video_consultation_fee: Number(form.video_consultation_fee.trim()) || 0,
					clinic_consultation_fee: Number(form.offline_consultation_fee.trim()) || 0,
					free_followup_validity_days: form.followUp,
					reschedule_allowed_until_hours: shownRules.reschedule,
					allow_pay_later: shownRules.payLater,
				}
				onChange([...hospitals, newHospital])
				toast.success(getSuccessMessage(response))
			}
			resetFormState()
			setShowForm(false)
		} catch (err: unknown) {
			const apiError = err as { response?: { data?: { message?: string } } }
			console.error('Failed to save:', apiError?.response?.data)
			toast.error(apiError?.response?.data?.message ?? 'Failed to save')
		} finally {
			setIsSaving(false)
		}
	}

	// Saves the consultation rules to every place (one update per hospital).
	const handleSaveRules = async () => {
		setIsSavingRules(true)
		const applied = new Set<string>()
		const withRules = (h: DoctorHospital): DoctorHospital => ({
			...h,
			reschedule_allowed_until_hours: shownRules.reschedule,
			allow_pay_later: shownRules.payLater,
		})
		try {
			// the place the rules are shown from goes last: if a save fails half way, the rules still differ from what is shown
			// and can be saved again
			const order = [
				...hospitals.filter((h) => h.id !== ruleSource?.id),
				...hospitals.filter((h) => h.id === ruleSource?.id),
			]
			for (const h of order) {
				await updateHospital({
					hospital_id: h.id,
					reschedule_allowed_until_hours: shownRules.reschedule,
					allow_pay_later: shownRules.payLater,
				})
				applied.add(h.id)
			}
			onChange(hospitals.map(withRules))
			setRules(null)
			toast.success('Consultation rules saved')
		} catch {
			// the shared API client already shows the server's reason; the places that did take the rules show them
			if (applied.size > 0) onChange(hospitals.map((h) => (applied.has(h.id) ? withRules(h) : h)))
		} finally {
			setIsSavingRules(false)
		}
	}

	const handleCancelForm = () => {
		setShowForm(false)
		resetFormState()
	}

	const handleAdd = () => {
		resetFormState()
		setShowForm(true)
	}

	return (
		<>
			<ProfileGrid>
				{hospitals.map((hospital) => {
					const addressText = getHospitalAddressText(hospital)
					const busy = busyHospitalId === hospital.id
					const clinicHours = hoursText(hours.find((x) => x.hospitalId === hospital.id))

					return (
						<ProfileCard key={hospital.id} span={1}>
							<Box sx={{ display: 'flex', gap: '14px', alignItems: 'flex-start' }}>
								<Box
									sx={{
										width: 44,
										height: 44,
										borderRadius: '12px',
										bgcolor: DESK.primarySoft,
										color: DESK.primary,
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0,
									}}
								>
									<DeskIcon d={PROFILE_ICONS.hosp} size={20} />
								</Box>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Box sx={{ fontSize: 16, fontWeight: 800, overflowWrap: 'anywhere' }}>
										{hospital.name}
									</Box>
									{hospital.isPrimary && (
										<Box sx={{ mt: '4px' }}>
											<StatusPill tone="ok" label="Primary" />
										</Box>
									)}
									{addressText && (
										<Box
											sx={{
												fontSize: 13,
												color: DESK.muted,
												mt: '4px',
												overflowWrap: 'anywhere',
											}}
										>
											{addressText}
										</Box>
									)}
								</Box>
							</Box>
							<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
								<InfoLine label="Fees" value={feeText(hospital)} />
								<InfoLine
									label="Free follow-up"
									value={
										hospital.free_followup_validity_days
											? `${hospital.free_followup_validity_days} days after a visit`
											: 'None'
									}
								/>
								<InfoLine
									label="Hours"
									value={
										hoursLoaded ? (
											clinicHours || 'Not set yet'
										) : (
											<AppSkeleton variant="text" width={140} height={20} />
										)
									}
								/>
							</Box>
							<Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap', mt: 'auto' }}>
								<DeskButton
									label="Set availability"
									kind="primary"
									size="md"
									fullWidth={false}
									onClick={() => onSetAvailability?.(hospital.id)}
								/>
								{!hospital.isPrimary && (
									<DeskButton
										label="Make primary"
										kind="secondary"
										size="md"
										fullWidth={false}
										loading={busy}
										disabled={Boolean(busyHospitalId)}
										onClick={() => void handleSetPrimary(hospital.id)}
									/>
								)}
								<Box sx={{ ml: 'auto', display: 'flex', gap: '8px' }}>
									<IconAction
										icon={PROFILE_ICONS.edit}
										label="Edit hospital"
										onClick={() => handleEdit(hospital.id)}
									/>
									<IconAction
										icon={PROFILE_ICONS.trash}
										label="Remove hospital"
										danger
										onClick={() => handleAskDeactivate(hospital.id)}
									/>
								</Box>
							</Box>
						</ProfileCard>
					)
				})}

				<AddTile
					label={hospitals.length === 0 ? 'Register your first clinic or hospital' : 'Add hospital or clinic'}
					sub="We check new places before patients can book them"
					onClick={handleAdd}
				/>

				{hospitals.length > 0 && (
					<ProfileCard
						title="Consultation rules"
						sub="Apply to all your places. Free follow-up is set for each place."
					>
						<FieldGrid>
							<FieldCell>
								<AppSelect
									label="Patients can reschedule until"
									value={shownRules.reschedule}
									onChange={(e) => setRules({ ...shownRules, reschedule: Number(e.target.value) })}
									options={RESCHEDULE_OPTIONS}
								/>
								<Box sx={{ mt: '6px', fontSize: 12, color: DESK.muted }}>
									Latest time before the visit to change the slot
								</Box>
							</FieldCell>
							<FieldCell>
								<AppSelect
									label="Pay at clinic"
									value={shownRules.payLater ? 'yes' : 'no'}
									onChange={(e) => setRules({ ...shownRules, payLater: e.target.value === 'yes' })}
									options={PAY_AT_CLINIC_OPTIONS}
								/>
								<Box sx={{ mt: '6px', fontSize: 12, color: DESK.muted }}>
									Let patients book now and pay at the visit
								</Box>
							</FieldCell>
						</FieldGrid>
						<SaveBar
							dirty={rulesDirty}
							saving={isSavingRules}
							onSave={() => void handleSaveRules()}
							onDiscard={() => setRules(null)}
						/>
					</ProfileCard>
				)}
			</ProfileGrid>

			<DeskDialog
				icon={DESK_ICONS.clinic}
				open={showForm}
				title={editingHospitalId ? 'Edit hospital or clinic' : 'Add hospital or clinic'}
				sub="Location and consultation fees. Set working hours with Set availability."
				okLabel={editingHospitalId ? 'Save' : 'Add'}
				busy={isSaving}
				width={560}
				onClose={handleCancelForm}
				onOk={() => void handleSave()}
			>
				<Box sx={PROFILE_FIELD_SX}>
					<FieldGrid>
						<FieldCell>
							<AppInput
								label="Hospital name *"
								value={form.name}
								placeholder="e.g. Arogya Clinic"
								onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
							/>
						</FieldCell>
						<FieldCell>
							<AppInput
								label="Phone number"
								value={form.phone_number}
								placeholder="+91 00000 00000"
								onChange={(e) => setForm((prev) => ({ ...prev, phone_number: e.target.value }))}
							/>
						</FieldCell>
						<FieldCell full>
							<AppInput
								label="Full address *"
								value={form.fullAddress}
								placeholder="Enter complete hospital address..."
								multiline
								rows={2}
								onChange={(e) => setForm((prev) => ({ ...prev, fullAddress: e.target.value }))}
							/>
						</FieldCell>
						<FieldCell>
							<AppInput
								label="Clinic consultation fee"
								value={form.offline_consultation_fee}
								placeholder="e.g. 800"
								onChange={(e) =>
									setForm((prev) => ({ ...prev, offline_consultation_fee: e.target.value }))
								}
							/>
						</FieldCell>
						<FieldCell>
							<AppInput
								label="Video consultation fee"
								value={form.video_consultation_fee}
								placeholder="e.g. 600"
								onChange={(e) =>
									setForm((prev) => ({ ...prev, video_consultation_fee: e.target.value }))
								}
							/>
						</FieldCell>
						<FieldCell full>
							<AppSelect
								label="Free follow-up within"
								value={form.followUp}
								onChange={(e) => setForm((prev) => ({ ...prev, followUp: Number(e.target.value) }))}
								options={
									FOLLOW_UP_OPTIONS.some((o) => o.value === form.followUp)
										? FOLLOW_UP_OPTIONS
										: [
												...FOLLOW_UP_OPTIONS,
												{ value: form.followUp, label: `${form.followUp} days` },
											]
								}
							/>
							<Box sx={{ mt: '6px', fontSize: 12, color: DESK.muted }}>
								A patient's next visit at this place is free within this many days of a completed visit
								here
							</Box>
						</FieldCell>
					</FieldGrid>
				</Box>
			</DeskDialog>

			<ConfirmModal
				open={Boolean(hospitalToDeactivate)}
				onClose={() => !busyHospitalId && setHospitalToDeactivate(null)}
				onConfirm={() => void handleConfirmDeactivate()}
				variant="delete"
				title="Deactivate this hospital?"
				description={`${hospitalToDeactivate?.name ?? 'This hospital'} will be removed from your profile and its working hours will stop giving slots. Existing appointments are not changed.`}
				confirmLabel="Deactivate"
				loading={Boolean(busyHospitalId)}
			/>
		</>
	)
}
