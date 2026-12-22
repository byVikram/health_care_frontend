import { useState, useEffect, useCallback } from 'react'
import { Box } from '@mui/material'
import { toast } from 'react-toastify'
import DeskButton from '../../../../components/common/Button/DeskButton'
import ProfileCard, { ProfileGrid } from '../../../../components/common/ProfileShell/ProfileCard'
import { DESK } from '../../../../styles/deskTokens'
import AppSkeleton from '../../../../components/common/Skeleton/AppSkeleton'
import DateSlotPicker, { SlotGroup, TimeSlot } from '../../../../components/common/DateSlotPicker/DateSlotPicker'
import { DoctorHospital, DoctorAvailability, DoctorHospitalHours } from '../../../../types/doctor-profile'
import { BOOKING_WINDOW_DAYS } from '../../../../constants/constants'
import {
	getDoctorAvailability,
	getDoctorHospitalHours,
	createSlotOverrideBatch,
	idsToCancel,
	mergeOverridePreviews,
	previewSlotOverride,
	SlotOverridePayload,
	SlotOverrideBatchPayload,
	type SlotOverridePreview,
} from '../../doctorService'
import WorkingHoursScheduler from './WorkingHoursScheduler'
import FolderTabs from '../../../../components/common/Tabs/FolderTabs'
import AvailabilityGlance from './AvailabilityGlance'
import AvailabilitySpecialDays from './AvailabilitySpecialDays'
import BlockedTimeConfirmDialog from './BlockedTimeConfirmDialog'

interface DoctorAvailabilityTabProps {
	hospitals: DoctorHospital[]
	availability: DoctorAvailability
	onChange: (availability: DoctorAvailability) => void
	/** The clinic to open on (from "Set availability" on the hospitals screen). */
	initialHospitalId?: string
}

type UnselectedSlotsByDate = Record<string, string[]>
type AvailabilityMode = 'clinic' | 'video'
type ApiAvailabilityMode = 'clinic_visit' | 'video_call'
type ApiAvailabilityBlock = {
	appointment_mode?: ApiAvailabilityMode
	sessions?: SlotGroup[]
}

const EMPTY_MODE_SLOTS: Record<AvailabilityMode, SlotGroup[]> = { clinic: [], video: [] }

type AvailabilityView = 'hours' | 'special' | 'dates'

/** A colour square per clinic (the same colours as the week-at-a-glance legend). */
const CLINIC_COLOURS = [DESK.primary, DESK.info, DESK.lilac, DESK.warning, '#A0306B']

const normalizeAvailabilityByMode = (payload: unknown): Record<AvailabilityMode, SlotGroup[]> => {
	const data = Array.isArray(payload)
		? payload
		: payload && typeof payload === 'object' && Array.isArray((payload as { data?: unknown[] }).data)
			? (payload as { data: unknown[] }).data
			: []

	if (data.length === 0) return EMPTY_MODE_SLOTS

	// Backward compatibility: older API returned SlotGroup[] directly.
	if (data[0] && typeof data[0] === 'object' && 'label' in (data[0] as object) && 'slots' in (data[0] as object)) {
		return { clinic: data as SlotGroup[], video: [] }
	}

	const mapped: Record<AvailabilityMode, SlotGroup[]> = { clinic: [], video: [] }
	for (const item of data as ApiAvailabilityBlock[]) {
		const mode = item.appointment_mode
		const sessions = Array.isArray(item.sessions) ? item.sessions : []
		if (mode === 'clinic_visit') mapped.clinic = sessions
		if (mode === 'video_call') mapped.video = sessions
	}
	return mapped
}

export default function DoctorAvailabilityTab({
	hospitals,
	availability,
	onChange,
	initialHospitalId,
}: DoctorAvailabilityTabProps) {
	const [selectedHospitalId, setSelectedHospitalId] = useState<string>(
		hospitals.find((h) => h.id === initialHospitalId)?.id ??
			hospitals.find((h) => h.isPrimary)?.id ??
			hospitals[0]?.id ??
			''
	)
	const [selectedDate, setSelectedDate] = useState<Date>(new Date())
	const [availableSlotGroups, setAvailableSlotGroups] = useState<SlotGroup[]>([])
	const [slotsLoading, setSlotsLoading] = useState(false)
	const [unselectedSlotsByDate, setUnselectedSlotsByDate] = useState<UnselectedSlotsByDate>({})
	const [pendingOverrides, setPendingOverrides] = useState<SlotOverridePayload[]>([])
	const [saveLoading, setSaveLoading] = useState(false)
	// the bookings a save would cancel, shown for the doctor's confirmation before anything is saved
	const [bookingsToCancel, setBookingsToCancel] = useState<SlotOverridePreview | null>(null)
	const [pendingSaveToast, setPendingSaveToast] = useState<string | null>(null)
	const [selectedAppointmentType, setSelectedAppointmentType] = useState<'clinic' | 'video'>('clinic')
	const [toggleRefreshing, setToggleRefreshing] = useState(false)
	const [activeView, setActiveView] = useState<AvailabilityView>('hours')
	const [overridesVersion, setOverridesVersion] = useState(0)
	// First API of this tab: the doctor's hospitals with the weekly working hours of each (GET /api/doctors/hospitals)
	const [hospitalHours, setHospitalHours] = useState<DoctorHospitalHours[] | null>(null)
	const [hoursLoading, setHoursLoading] = useState(true)
	const [hoursFailed, setHoursFailed] = useState(false)

	const formatDateForApi = (date: Date) => {
		const year = date.getFullYear()
		const month = String(date.getMonth() + 1).padStart(2, '0')
		const day = String(date.getDate()).padStart(2, '0')
		return `${year}-${month}-${day}`
	}

	const getDayKey = (date: Date): keyof DoctorAvailability => {
		switch (date.getDay()) {
			case 0:
				return 'sunday'
			case 1:
				return 'monday'
			case 2:
				return 'tuesday'
			case 3:
				return 'wednesday'
			case 4:
				return 'thursday'
			case 5:
				return 'friday'
			default:
				return 'saturday'
		}
	}

	// const fetchAvailability = async () => {
	// 	if (!selectedHospitalId || !selectedDate) return

	// 	try {
	// 		setSlotsLoading(true)

	// 		const res = await getDoctorAvailability({
	// 			hospital_id: selectedHospitalId,
	// 			date: formatDateForApi(selectedDate),
	// 		})

	// 		const byMode = normalizeAvailabilityByMode(res)

	// 		setAvailableSlotGroups(byMode[selectedAppointmentType] ?? [])
	// 		setPendingOverrides([])
	// 		setUnselectedSlotsByDate({})
	// 	} catch (err) {
	// 		console.log(err)
	// 		setAvailableSlotGroups([])
	// 	} finally {
	// 		setSlotsLoading(false)
	// 	}
	// }

	const fetchAvailability = useCallback(async () => {
		if (!selectedHospitalId || !selectedDate) return

		try {
			setSlotsLoading(true)

			const res = await getDoctorAvailability({
				hospital_id: selectedHospitalId,
				date: formatDateForApi(selectedDate),
			})

			const byMode = normalizeAvailabilityByMode(res)

			setAvailableSlotGroups(byMode[selectedAppointmentType] ?? [])
			setPendingOverrides([])
			setUnselectedSlotsByDate({})
		} catch (err) {
			console.log(err)
			setAvailableSlotGroups([])
		} finally {
			setSlotsLoading(false)
		}
	}, [selectedHospitalId, selectedDate, selectedAppointmentType])

	useEffect(() => {
		fetchAvailability()
	}, [fetchAvailability])

	// useEffect(() => {
	// 	fetchAvailability()
	// }, [selectedHospitalId, selectedDate, selectedAppointmentType])

	const selectedHospital = hospitals.find((h) => h.id === selectedHospitalId)

	// Loaded once for all hospitals: the hours of the OTHER hospitals are what a block is checked against for a clash.
	// The second API of this tab is the per-date slots (`fetchAvailability` above).
	const loadHours = useCallback(async (quiet = false) => {
		if (!quiet) setHoursLoading(true)
		setHoursFailed(false)
		try {
			setHospitalHours(await getDoctorHospitalHours())
		} catch (err) {
			// the shared API client already shows the server's reason; a failed quiet refresh keeps what is on screen
			console.error('Failed to load working hours:', err)
			if (!quiet) {
				setHospitalHours(null)
				setHoursFailed(true)
			}
		} finally {
			setHoursLoading(false)
		}
	}, [])

	useEffect(() => {
		void loadHours()
	}, [loadHours])

	const selectedHours = hospitalHours?.find((h) => h.hospitalId === selectedHospitalId)
	const otherHours = (hospitalHours ?? []).filter((h) => h.hospitalId !== selectedHospitalId)

	// The weekly hours were saved: the day's slots depend on them, and the other hospitals' clash checks use them.
	const handleWorkingHoursSaved = () => {
		void fetchAvailability()
		void loadHours(true)
	}

	const dayKey = getDayKey(selectedDate)
	const selectedDateKey = formatDateForApi(selectedDate)

	const allSelectableSlots = Array.from(
		new Set(
			availableSlotGroups.flatMap((group) =>
				(group.slots ?? [])
					.filter((slot: TimeSlot) => Boolean(slot.start_time) && slot.can_toggle !== false)
					.map((slot: TimeSlot) => slot.start_time)
			)
		)
	)

	const apiBlockedSlots = Array.from(
		new Set(
			availableSlotGroups.flatMap((group) =>
				(group.slots ?? [])
					.filter(
						(slot: TimeSlot) =>
							Boolean(slot.start_time) && slot.can_toggle !== false && slot.status === 'BLOCKED'
					)
					.map((slot: TimeSlot) => slot.start_time)
			)
		)
	)

	const todayUnselected: string[] = unselectedSlotsByDate[selectedDateKey] ?? apiBlockedSlots
	const selectedSlots: string[] = allSelectableSlots.filter((s) => !todayUnselected.includes(s))

	const slotGroupsForPicker: SlotGroup[] = availableSlotGroups.map((group) => ({
		...group,
		slots: group.slots.map((slot) => {
			if (slot.can_toggle === false) return slot
			if (todayUnselected.includes(slot.start_time)) {
				return { ...slot, status: 'BLOCKED', is_enabled: true }
			}
			if (slot.status === 'BLOCKED') {
				return { ...slot, status: 'AVAILABLE', is_enabled: true }
			}
			return slot
		}),
	}))

	const getSlotEndTime = (startTime: string): string => {
		for (const group of availableSlotGroups) {
			const match = group.slots.find((s) => s.start_time === startTime)
			if (match) return match.end_time
		}
		return startTime
	}

	const stageSlotSelection = (slots: string[]) => {
		const newlyBlocked = selectedSlots.filter((s) => !slots.includes(s))
		const newlyUnblocked = todayUnselected.filter((s) => slots.includes(s))

		const updatedUnselected = [...todayUnselected.filter((s) => !newlyUnblocked.includes(s)), ...newlyBlocked]

		const updated: UnselectedSlotsByDate = { ...unselectedSlotsByDate, [selectedDateKey]: updatedUnselected }
		setUnselectedSlotsByDate(updated)
		localStorage.setItem('doctorBlockedSlots', JSON.stringify(updated))
		onChange({ ...availability, [dayKey]: slots })

		const changedOverrides: SlotOverridePayload[] = [
			...newlyBlocked.map((s) => ({
				hospital_id: selectedHospitalId,
				date: formatDateForApi(selectedDate),
				start_time: s,
				end_time: getSlotEndTime(s),
				is_blocked: true,
			})),
			...newlyUnblocked.map((s) => ({
				hospital_id: selectedHospitalId,
				date: formatDateForApi(selectedDate),
				start_time: s,
				end_time: getSlotEndTime(s),
				is_blocked: false,
			})),
		]

		const initialBlockedSlots = new Set(apiBlockedSlots)
		setPendingOverrides((prev) => {
			const filtered = prev.filter(
				(p) =>
					!changedOverrides.some(
						(c) =>
							c.hospital_id === p.hospital_id &&
							c.date === p.date &&
							c.start_time === p.start_time &&
							c.end_time === p.end_time
					)
			)
			const effectiveOverrides = changedOverrides.filter(
				(override) => initialBlockedSlots.has(override.start_time) !== override.is_blocked
			)
			return [...filtered, ...effectiveOverrides]
		})
	}

	const handleTimeChange = (slots: string[]) => {
		setPendingSaveToast(null)
		stageSlotSelection(slots)
	}

	/** One request per clinic and date, from the slots the doctor blocked or opened. */
	const batchPayloads = (): SlotOverrideBatchPayload[] => {
		const overridesByHospitalAndDate = pendingOverrides.reduce<Record<string, SlotOverrideBatchPayload>>(
			(acc, override) => {
				const groupKey = `${override.hospital_id ?? ''}__${override.date}`
				if (!acc[groupKey]) {
					acc[groupKey] = {
						hospital_id: override.hospital_id ?? null,
						date: override.date,
						slots: [],
						appointment_mode: selectedAppointmentType === 'clinic' ? 'clinic_visit' : 'video_call',
					}
				}
				acc[groupKey].slots.push({
					start_time: override.start_time,
					end_time: override.end_time,
					is_blocked: override.is_blocked,
				})
				return acc
			},
			{}
		)
		return Object.values(overridesByHospitalAndDate)
	}

	/** Blocking time cancels what is booked in it: look first, and ask the doctor when something would be cancelled. */
	const handleSaveAvailability = async () => {
		if (pendingOverrides.length === 0) {
			setPendingSaveToast(null)
			return
		}
		setSaveLoading(true)
		let preview: SlotOverridePreview
		try {
			preview = mergeOverridePreviews(await Promise.all(batchPayloads().map((p) => previewSlotOverride(p))))
		} catch (err) {
			// nothing is saved when the bookings cannot be checked (the shared API client shows the server's reason)
			console.error('Failed to check the bookings on the dates', err)
			setSaveLoading(false)
			return
		}
		if (preview.accepted.length + preview.requests.length + preview.checked_in.length > 0) {
			setBookingsToCancel(preview)
			setSaveLoading(false)
			return
		}
		await saveAvailability([])
	}

	/** Saves the blocked and opened slots; `confirmedIds` are the appointments the doctor agreed to cancel. */
	const saveAvailability = async (confirmedIds: string[]) => {
		setSaveLoading(true)
		try {
			let backendMessage = ''
			for (const payload of batchPayloads()) {
				const response = await createSlotOverrideBatch({ ...payload, confirmed_appointment_ids: confirmedIds })
				if (response?.message) {
					backendMessage = response.message
				}
			}

			setPendingOverrides([])
			setOverridesVersion((v) => v + 1)
			toast.success(backendMessage || pendingSaveToast || 'Saved successfully')
			await fetchAvailability()
			setPendingSaveToast(null)
		} catch (err) {
			console.error('Save availability error:', err)
		} finally {
			setSaveLoading(false)
			setBookingsToCancel(null)
		}
	}

	/** "4 days a week · 10 blocks" for a clinic card, from its saved hours (both visit types). */
	const hoursSummary = (hours?: DoctorHospitalHours) => {
		if (!hours) return ''
		let blocks = 0
		const days = new Set<string>()
		const lengths = new Set<number>()
		for (const [day, modes] of Object.entries(hours.availability)) {
			for (const mode of Object.values(modes)) {
				for (const list of Object.values(mode.sections)) {
					if (list.length > 0) {
						days.add(day)
						lengths.add(mode.slotDuration)
					}
					blocks += list.length
				}
			}
		}
		if (blocks === 0) return 'No hours set'
		const slot = lengths.size === 1 ? `${[...lengths][0]} min slots` : 'mixed slot lengths'
		return `${days.size} ${days.size === 1 ? 'day' : 'days'} a week · ${slot}`
	}

	return (
		<ProfileGrid>
			{/* Hospital switcher */}
			{hospitals.length === 0 ? (
				<ProfileCard title="Availability">
					<Box sx={{ fontSize: 13, color: DESK.muted }}>No hospitals added. Please add a hospital first.</Box>
				</ProfileCard>
			) : (
				<Box
					sx={{
						gridColumn: 'span 2',
						display: 'grid',
						gridTemplateColumns: { xs: 'minmax(0, 1fr)', sm: 'repeat(auto-fit, minmax(240px, 1fr))' },
						gap: '12px',
					}}
				>
					{hospitals.map((h, index) => {
						const selected = h.id === selectedHospitalId
						return (
							<Box
								key={h.id}
								component="button"
								type="button"
								aria-pressed={selected}
								onClick={() => {
									setSelectedHospitalId(h.id)
									if (activeView === 'dates') setActiveView('special')
								}}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '10px',
									p: '12px 16px',
									textAlign: 'left',
									fontFamily: 'inherit',
									bgcolor: DESK.raised,
									border: `${selected ? 2 : 1}px solid ${selected ? DESK.primary : DESK.line}`,
									borderRadius: '14px',
									cursor: 'pointer',
									minWidth: 0,
								}}
							>
								<Box
									component="span"
									sx={{
										width: 10,
										height: 10,
										flexShrink: 0,
										borderRadius: '3px',
										bgcolor: CLINIC_COLOURS[index % CLINIC_COLOURS.length],
									}}
								/>
								<Box sx={{ minWidth: 0 }}>
									<Box
										sx={{
											fontSize: 14,
											fontWeight: 800,
											color: DESK.ink,
											overflowWrap: 'anywhere',
										}}
									>
										{h.name}
									</Box>
									<Box sx={{ fontSize: 12, color: DESK.muted }}>
										{hoursSummary(hospitalHours?.find((x) => x.hospitalId === h.id))}
									</Box>
								</Box>
							</Box>
						)
					})}
				</Box>
			)}

			{/* Two views: the weekly working hours (landing view) and the follow-up date / slots. Both stay mounted and are
			    only hidden, so unsaved edits in one survive a switch to the other. */}
			{selectedHospital && (
				<Box
					sx={{
						gridColumn: 'span 2',
						display: 'grid',
						gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(2, minmax(0, 1fr))' },
						gap: '18px',
					}}
				>
					<Box
						sx={{
							gridColumn: 'span 2',
							mb: '-18px',
							position: 'relative',
							zIndex: 1,
							// only the tab bar is grey; the chosen tab is white and flows into the white card below
							bgcolor: DESK.segmentTrack,
							border: `1px solid ${DESK.line}`,
							borderBottom: 'none',
							borderRadius: '16px 16px 0 0',
							pt: '8px',
						}}
					>
						<FolderTabs
							value={activeView === 'dates' ? 'special' : activeView}
							onChange={(v) => setActiveView(v as AvailabilityView)}
							ariaLabel="Availability"
							options={[
								{ value: 'hours', label: 'Weekly hours' },
								{ value: 'special', label: 'Time off & custom hours' },
							]}
						/>
					</Box>
					{/* Weekly working hours of the chosen hospital (the scheduler renders its own cards into the grid) */}
					<Box sx={{ display: activeView === 'hours' ? 'contents' : 'none' }}>
						{hoursLoading ? (
							<Box sx={{ gridColumn: 'span 2' }}>
								<AppSkeleton height={360} />
							</Box>
						) : selectedHours ? (
							<WorkingHoursScheduler
								key={selectedHours.hospitalId}
								hospital={selectedHours}
								others={otherHours}
								onSaved={handleWorkingHoursSaved}
							/>
						) : (
							<ProfileCard title="Weekly hours">
								<Box sx={{ display: 'flex', alignItems: 'center', gap: '16px', flexWrap: 'wrap' }}>
									<Box sx={{ fontSize: 13, color: DESK.muted }}>
										{hoursFailed
											? 'The working hours could not be loaded.'
											: 'No working hours were found for this hospital.'}
									</Box>
									<DeskButton
										label="Try again"
										kind="secondary"
										size="sm"
										onClick={() => void loadHours()}
									/>
								</Box>
							</ProfileCard>
						)}
					</Box>

					{activeView === 'hours' && hospitalHours && (
						<AvailabilityGlance
							clinics={hospitals.map((h) => ({
								id: h.id,
								name: h.name,
								hours: hospitalHours.find((x) => x.hospitalId === h.id),
							}))}
						/>
					)}
					{activeView === 'special' && (
						<AvailabilitySpecialDays
							hospitalId={selectedHospitalId}
							hospitalName={selectedHospital?.name}
							hours={hospitalHours?.find((x) => x.hospitalId === selectedHospitalId)}
							refreshKey={overridesVersion}
							onOpenSlots={() => setActiveView('dates')}
						/>
					)}

					{/* Follow-up date and per-date slots */}
					<Box sx={{ display: activeView === 'dates' ? 'contents' : 'none' }}>
						<ProfileCard
							title="Follow-up date and slots"
							sub="Block or open single slots on a date."
							action={
								<Box sx={{ display: 'flex', gap: '8px' }}>
									<DeskButton
										label="Today"
										kind="secondary"
										size="sm"
										onClick={() => setSelectedDate(new Date())}
									/>
									<DeskButton
										label="Back to time off & custom hours"
										kind="secondary"
										size="sm"
										onClick={() => setActiveView('special')}
									/>
								</Box>
							}
						>
							<DateSlotPicker
								multiSelect
								selectedDate={selectedDate}
								onDateChange={setSelectedDate}
								selectedTime={selectedSlots}
								onTimeChange={handleTimeChange}
								dateLabel="Select follow up date"
								rollingDays={BOOKING_WINDOW_DAYS}
								timeSlotColumns={5}
								disableBookedSlots={false}
								availableSlots={slotGroupsForPicker.length > 0 ? slotGroupsForPicker : undefined}
								slotsLoading={slotsLoading || toggleRefreshing}
								slotVariant="card"
								onSelectAll={() => {
									stageSlotSelection(allSelectableSlots)
									setPendingSaveToast('Selected All Successfully')
								}}
								onUnselectAll={() => {
									stageSlotSelection([])
									setPendingSaveToast('Unselected All Successfully')
								}}
								selectedAppointmentType={selectedAppointmentType}
								videoDisabled
								onAppointmentTypeChange={(type) => {
									setToggleRefreshing(true)
									setSelectedAppointmentType(type)
									setTimeout(() => setToggleRefreshing(false), 300)
								}}
							/>
							<Box
								sx={{
									display: 'flex',
									justifyContent: 'flex-end',
									gap: '10px',
									pt: '16px',
									borderTop: `1px solid ${DESK.lineSoft}`,
								}}
							>
								<DeskButton
									label="Cancel"
									kind="secondary"
									onClick={() => {
										onChange({ ...availability, [dayKey]: [] })
										setPendingOverrides([])
										setPendingSaveToast(null)
									}}
								/>
								<DeskButton
									label="Save Availability"
									kind="primary"
									loading={saveLoading}
									onClick={handleSaveAvailability}
								/>
							</Box>
						</ProfileCard>
					</Box>
				</Box>
			)}
			<BlockedTimeConfirmDialog
				open={bookingsToCancel !== null}
				date={null}
				preview={bookingsToCancel}
				busy={saveLoading}
				onClose={() => setBookingsToCancel(null)}
				onConfirm={() => void saveAvailability(bookingsToCancel ? idsToCancel(bookingsToCancel) : [])}
			/>
		</ProfileGrid>
	)
}
