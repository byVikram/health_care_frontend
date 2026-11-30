// src/features/doctor/profile/components/DoctorHospitalsTab.tsx
import { useState } from 'react'
import { Box } from '@mui/material'
import { toast } from 'react-toastify'
import AppInput from '../../../../components/common/Input/AppInput'
import AppSelect from '../../../../components/common/Select/AppSelect'
import type { DoctorHospital } from '../../../../types/doctor-profile'
import ConfirmModal from '../../../../components/common/Modal/ConfirmModal'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import ProfileCard, {
	ProfileGrid,
	FieldGrid,
	FieldCell,
	AddTile,
} from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../../components/common/ProfileShell/profileIcons'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import DeskButton from '../../../../components/common/Button/DeskButton'
import { DESK } from '../../../../styles/deskTokens'
import { createHospital, deleteHospital, updateHospital } from '../../doctorService'

interface DoctorHospitalsTabProps {
	hospitals: DoctorHospital[]
	onChange: (hospitals: DoctorHospital[]) => void
	/** Reloads the profile from the server (used after the primary hospital was deactivated and the server picked another). */
	onRefresh?: () => void
}

const EMPTY_FORM = {
	name: '',
	fullAddress: '',
	phone_number: '',
	video_consultation_fee: '',
	offline_consultation_fee: '',
}

// Pay Later is on for every hospital for now (its toggle was removed), so every save sends it as true.
const DEFAULT_ALLOW_PAY_LATER = true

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
	`Video ₹${hospital.video_consultation_fee ?? 0} · Clinic ₹${hospital.clinic_consultation_fee ?? 0}`

export default function DoctorHospitalsTab({ hospitals, onChange, onRefresh }: DoctorHospitalsTabProps) {
	const [showForm, setShowForm] = useState(false)
	const [form, setForm] = useState(EMPTY_FORM)
	const [isSaving, setIsSaving] = useState(false)

	const [editingHospitalId, setEditingHospitalId] = useState<string | null>(null)
	const [hospitalToDeactivate, setHospitalToDeactivate] = useState<DoctorHospital | null>(null)
	// the hospital a set-primary / deactivate call is running for (blocks a second click)
	const [busyHospitalId, setBusyHospitalId] = useState<string | null>(null)

	const [followUpDays, setFollowUpDays] = useState(7)
	const [rescheduleCutoff, setRescheduleCutoff] = useState(2)

	const resetFormState = () => {
		setForm(EMPTY_FORM)
		setEditingHospitalId(null)
		setFollowUpDays(7)
		setRescheduleCutoff(2)
	}

	const handleEdit = (hospitalId: string) => {
		const h = hospitals.find((h) => h.id === hospitalId)
		if (!h) return

		setForm({
			name: h.name,
			fullAddress: h.fullAddress,
			phone_number: h.phone_number ?? '',
			video_consultation_fee: h.video_consultation_fee !== undefined && h.video_consultation_fee !== null ? String(h.video_consultation_fee) : '',
			offline_consultation_fee: h.clinic_consultation_fee !== undefined && h.clinic_consultation_fee !== null ? String(h.clinic_consultation_fee) : '',
		})

		setFollowUpDays(h.free_followup_validity_days ?? 7)
		setRescheduleCutoff(h.reschedule_allowed_until_hours ?? 2)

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
				await updateHospital({
					hospital_id: editingHospitalId,
					name: trimmedName,
					full_address: trimmedAddress,
					phone_number: form.phone_number.trim(),
					video_consultation_fee: form.video_consultation_fee.trim(),
					offline_consultation_fee: form.offline_consultation_fee.trim(),
					free_followup_validity_days: followUpDays,
					reschedule_allowed_until_hours: rescheduleCutoff,
					allow_pay_later: DEFAULT_ALLOW_PAY_LATER,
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
							free_followup_validity_days: followUpDays,
							reschedule_allowed_until_hours: rescheduleCutoff,
							allow_pay_later: DEFAULT_ALLOW_PAY_LATER,
						}
						: h
				)
				onChange(updatedHospitals)
				toast.success('Hospital updated successfully')
			} else {
				const response = await createHospital({
					name: trimmedName,
					phone_number: form.phone_number.trim(),
					full_address: trimmedAddress,
					is_primary: isPrimary,
					video_consultation_fee: form.video_consultation_fee.trim(),
					offline_consultation_fee: form.offline_consultation_fee.trim(),
					appointment_rules: {
						free_followup_validity_days: followUpDays,
						reschedule_allowed_until_hours: rescheduleCutoff,
						allow_pay_later: DEFAULT_ALLOW_PAY_LATER,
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
					free_followup_validity_days: followUpDays,
					reschedule_allowed_until_hours: rescheduleCutoff,
					allow_pay_later: DEFAULT_ALLOW_PAY_LATER,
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

	const handleCancelForm = () => {
		setShowForm(false)
		resetFormState()
	}

	const handleAdd = () => {
		resetFormState()
		setShowForm(true)
	}

	if (showForm) {
		return (
			<ProfileGrid>
				<ProfileCard
					title={editingHospitalId ? 'Edit hospital details' : 'Add hospital or clinic'}
					sub="Location, consultation fees and patient booking rules. Set working hours in the Availability tab."
					action={
						<DeskButton
							label="Back to clinic list"
							kind="secondary"
							size="md"
							icon={PROFILE_ICONS.chevL}
							fullWidth={false}
							onClick={handleCancelForm}
						/>
					}
				>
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
								label="Video consultation fee"
								value={form.video_consultation_fee}
								placeholder="e.g. 500"
								onChange={(e) => setForm((prev) => ({ ...prev, video_consultation_fee: e.target.value }))}
							/>
						</FieldCell>
						<FieldCell>
							<AppInput
								label="Clinic consultation fee"
								value={form.offline_consultation_fee}
								placeholder="e.g. 500"
								onChange={(e) => setForm((prev) => ({ ...prev, offline_consultation_fee: e.target.value }))}
							/>
						</FieldCell>
					</FieldGrid>
				</ProfileCard>

				<ProfileCard title="Consultation rules" sub="Free follow-up and rescheduling for this clinic.">
					<FieldGrid>
						<FieldCell>
							<AppSelect
								label="Free follow-up window"
								value={followUpDays}
								onChange={(e) => setFollowUpDays(Number(e.target.value))}
								options={[
									{ value: 0, label: 'No Follow-up' },
									{ value: 3, label: '3 Days' },
									{ value: 5, label: '5 Days' },
									{ value: 7, label: '7 Days' },
									{ value: 10, label: '10 Days' },
									{ value: 15, label: '15 Days' },
								]}
							/>
						</FieldCell>
						<FieldCell>
							<AppSelect
								label="Patients can reschedule until"
								value={rescheduleCutoff}
								onChange={(e) => setRescheduleCutoff(Number(e.target.value))}
								options={[
									{ value: 1, label: '1 Hour' },
									{ value: 2, label: '2 Hours' },
									{ value: 3, label: '3 Hours' },
									{ value: 4, label: '4 Hours' },
									{ value: 6, label: '6 Hours' },
									{ value: 12, label: '12 Hours' },
									{ value: 24, label: '1 Day' },
								]}
							/>
						</FieldCell>
					</FieldGrid>
					{/* Cancel / Save the hospital's details. The weekly working hours are set in the Availability tab. */}
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: '12px',
							pt: '16px',
							borderTop: `1px solid ${DESK.lineSoft}`,
						}}
					>
						<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
							* fields are required
						</Box>
						<Box sx={{ display: 'flex', gap: '8px' }}>
							<DeskButton label="Cancel" kind="secondary" onClick={handleCancelForm} />
							<DeskButton label="Save" kind="primary" loading={isSaving} onClick={() => void handleSave()} />
						</Box>
					</Box>
				</ProfileCard>
			</ProfileGrid>
		)
	}

	return (
		<>
			<ProfileGrid>
				{hospitals.map((hospital) => {
					const addressText = getHospitalAddressText(hospital)
					const busy = busyHospitalId === hospital.id

					return (
						<ProfileCard key={hospital.id} span={1} accent={hospital.isPrimary}>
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
									<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
										<Box sx={{ fontSize: 15, fontWeight: 800 }}>{hospital.name}</Box>
										{hospital.isPrimary && (
											<StatusPill tone="ok" label="Primary" />
										)}
									</Box>
									{addressText && (
										<Box sx={{ fontSize: 13, color: DESK.muted, mt: '2px', overflowWrap: 'anywhere' }}>
											{addressText}
										</Box>
									)}
									{hospital.phone_number && (
										<Box sx={{ fontSize: 13, color: DESK.muted }}>{hospital.phone_number}</Box>
									)}
								</Box>
							</Box>
							<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 13, color: DESK.inkSoft }}>
								<DeskIcon d={PROFILE_ICONS.file} size={14} />
								<Box component="span">
									Fees: <strong>{feeText(hospital)}</strong>
								</Box>
							</Box>
							<Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
								{!hospital.isPrimary && (
									<DeskButton
										label="Set as primary"
										kind="primary"
										size="md"
										fullWidth={false}
										loading={busy}
										disabled={Boolean(busyHospitalId)}
										onClick={() => void handleSetPrimary(hospital.id)}
									/>
								)}
								<DeskButton
									label="Edit"
									kind="secondary"
									size="md"
									icon={PROFILE_ICONS.edit}
									fullWidth={false}
									onClick={() => handleEdit(hospital.id)}
								/>
								<DeskButton
									label="Remove"
									kind="danger"
									size="md"
									icon={PROFILE_ICONS.trash}
									fullWidth={false}
									onClick={() => handleAskDeactivate(hospital.id)}
								/>
							</Box>
						</ProfileCard>
					)
				})}

				<AddTile
					label={hospitals.length === 0 ? 'Register your first clinic or hospital' : 'Add hospital or clinic'}
					onClick={handleAdd}
				/>
			</ProfileGrid>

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
