// src/features/doctor/profile/components/WorkingHoursScheduler.tsx
// The weekly working-hours editor for ONE hospital. It starts from the hours saved for that hospital (GET /api/doctors/hospitals)
// and fills nothing in: a day or session without hours stays empty until the doctor adds a block. The hours at the doctor's
// OTHER hospitals are passed in too, so a block that overlaps one of them (one clinic at a time) is flagged while it is edited,
// before the save would refuse it.
import { useEffect, useRef, useState } from 'react'
import { Box } from '@mui/material'
import { toast } from 'react-toastify'
import DeskButton from '../../../../components/common/Button/DeskButton'
import ProfileCard from '../../../../components/common/ProfileShell/ProfileCard'
import { DESK } from '../../../../styles/deskTokens'
import AppSelect from '../../../../components/common/Select/AppSelect'
import AppSegmentedToggle, { type SegmentedToggleOption } from '../../../../components/common/Switch/AppSegmentedToggle'
import type {
	AppointmentType,
	DoctorHospitalHours,
	SectionSlots,
	TimeSlot,
	WeeklyAvailability,
	WorkingHoursState,
} from '../../../../types/doctor-profile'
import { updateWeeklyAvailability } from '../../doctorService'
import SessionBlocksEditor from './SessionBlocksEditor'
import { SESSIONS, formatTime, toMinutes, toTime } from './sessionBlocks'

interface WorkingHoursSchedulerProps {
	/** The hospital being edited, with its saved weekly hours. */
	hospital: DoctorHospitalHours
	/** The doctor's other hospitals, with their saved hours: what this hospital's blocks are checked against. */
	others: DoctorHospitalHours[]
	/** Called after the hours were saved. */
	onSaved: () => void
}

const SLOT_DURATIONS = [10, 15, 20, 25, 30]
const DEFAULT_SLOT_DURATION = 15 // the length of a day that has no hours yet (what the API reports for it too)
const snapToStep = (time: string, stepMins: number): string => toTime(Math.round(toMinutes(time) / stepMins) * stepMins)

const overlaps = (a: TimeSlot, b: TimeSlot) =>
	toMinutes(a.start) < toMinutes(b.end) && toMinutes(b.start) < toMinutes(a.end)

const APPOINTMENT_TYPE_OPTIONS: SegmentedToggleOption<AppointmentType>[] = [
	{ value: 'clinic', label: 'Clinic Visit' },
	{ value: 'video', label: 'Video Call', disabled: true },
]
const APPOINTMENT_TYPES: AppointmentType[] = ['clinic', 'video']

const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
const DAY_NAMES = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']

const getWeekDates = (start: Date) => {
	return Array.from({ length: 7 }, (_, i) => {
		const d = new Date(start)
		d.setDate(start.getDate() + i)
		return d
	})
}

const cloneMode = (mode: WorkingHoursState): WorkingHoursState => ({
	sections: Object.fromEntries(
		Object.entries(mode.sections).map(([key, blocks]) => [key, blocks.map((block) => ({ ...block }))])
	),
	slotDuration: mode.slotDuration,
})

/** The saved hours as the editor's working copy: all 7 days, both modes, every session present (empty when unset). */
const toWorkingCopy = (saved: WeeklyAvailability): WeeklyAvailability => {
	const mode = (m?: WorkingHoursState): WorkingHoursState => ({
		sections: Object.fromEntries(
			SESSIONS.map((session) => [session.key, (m?.sections?.[session.key] ?? []).map((block) => ({ ...block }))])
		),
		slotDuration: m?.slotDuration ?? DEFAULT_SLOT_DURATION,
	})
	const copy: WeeklyAvailability = {}
	for (let day = 0; day < 7; day++) {
		copy[day] = { clinic: mode(saved[day]?.clinic), video: mode(saved[day]?.video) }
	}
	return copy
}

/** The server sends all 7 days even for a hospital with no hours, so "saved" means at least one time block exists. */
const hasSavedHours = (saved: WeeklyAvailability) =>
	Object.values(saved).some((day) =>
		Object.values(day).some((mode) => Object.values(mode.sections).some((blocks) => blocks.length > 0))
	)

export default function WorkingHoursScheduler({ hospital, others, onSaved }: WorkingHoursSchedulerProps) {
	const [weeklyAvailability, setWeeklyAvailability] = useState<WeeklyAvailability>(() =>
		toWorkingCopy(hospital.availability)
	)
	const [isSaving, setIsSaving] = useState(false)

	const [selectedDate, setSelectedDate] = useState<Date>(new Date())
	const [weekStart] = useState(() => {
		const today = new Date()
		const d = new Date(today)
		d.setDate(today.getDate() - today.getDay())
		return d
	})

	const weekDates = getWeekDates(weekStart)

	const isSameDay = (a: Date, b: Date) =>
		a.getDate() === b.getDate() && a.getMonth() === b.getMonth() && a.getFullYear() === b.getFullYear()

	const [selectedAppointmentType, setSelectedAppointmentType] = useState<AppointmentType>('clinic')

	// Clinic / Video switch: the hours change at once, so a short skeleton makes the change visible to the doctor.
	const [isSwitching, setIsSwitching] = useState(false)
	const switchTimer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined)
	useEffect(() => () => clearTimeout(switchTimer.current), [])
	const handleAppointmentTypeChange = (type: AppointmentType) => {
		if (type === selectedAppointmentType) return
		setSelectedAppointmentType(type)
		setIsSwitching(true)
		clearTimeout(switchTimer.current)
		switchTimer.current = setTimeout(() => setIsSwitching(false), 300)
	}

	const selectedDay = selectedDate.getDay()
	const selectedWorkingHours = weeklyAvailability[selectedDay][selectedAppointmentType]

	/**
	 * The saved blocks at the doctor's other hospitals that this block overlaps: the same day and the same kind (clinic with
	 * clinic, video with video; clinic and video hours may share a time), which is what the save refuses.
	 */
	const clashesFor = (block: TimeSlot, day: number, mode: AppointmentType) =>
		others.flatMap((other) =>
			Object.values(other.availability[day]?.[mode]?.sections ?? {})
				.flat()
				.filter((theirs) => overlaps(block, theirs))
				.map((theirs) => ({ hospital: other.name, block: theirs }))
		)

	const describeClashes = (block: TimeSlot, day: number, mode: AppointmentType) =>
		clashesFor(block, day, mode)
			.map((c) => `${c.hospital} ${formatTime(c.block.start)} - ${formatTime(c.block.end)}`)
			.join(', ')

	const dayClashCount = (day: number) =>
		APPOINTMENT_TYPES.reduce(
			(total, mode) =>
				total +
				Object.values(weeklyAvailability[day][mode].sections)
					.flat()
					.filter((block) => clashesFor(block, day, mode).length > 0).length,
			0
		)
	const clashCount = weekDates.reduce((total, date) => total + dayClashCount(date.getDay()), 0)

	/** Changes the selected day's hours for the selected mode (clinic or video). */
	const updateMode = (update: (current: WorkingHoursState) => WorkingHoursState) => {
		setWeeklyAvailability((prev) => {
			const day = selectedDate.getDay()
			return {
				...prev,
				[day]: { ...prev[day], [selectedAppointmentType]: update(prev[day][selectedAppointmentType]) },
			}
		})
	}

	const handleApplyAvailability = (mode: 'weekdays' | 'all') => {
		const day = selectedDate.getDay()
		const source = weeklyAvailability[day]
		const targetDays = mode === 'weekdays' ? [1, 2, 3, 4, 5] : [0, 1, 2, 3, 4, 5, 6]

		setWeeklyAvailability((prev) => {
			const updated = { ...prev }
			for (const d of targetDays) {
				if (d === day) continue
				updated[d] = { clinic: cloneMode(source.clinic), video: cloneMode(source.video) }
			}
			return updated
		})
		toast.success(`Applied availability to ${mode === 'weekdays' ? 'all weekdays' : 'all days'}`)
	}

	/** Clears the selected day's blocks for the selected visit type (saved with Save working hours). */
	const markNotAvailable = () => {
		updateMode((current) => ({
			...current,
			sections: Object.fromEntries(Object.keys(current.sections).map((key) => [key, []])) as SectionSlots,
		}))
	}

	const updateSlotDuration = (value: number) => {
		updateMode((current) => ({
			sections: Object.fromEntries(
				Object.entries(current.sections).map(([key, blocks]) => [
					key,
					blocks.map((slot) => ({ start: snapToStep(slot.start, value), end: snapToStep(slot.end, value) })),
				])
			) as SectionSlots,
			slotDuration: value,
		}))
	}

	const handleSave = async () => {
		setIsSaving(true)
		try {
			const res = await updateWeeklyAvailability({
				hospital_id: hospital.hospitalId,
				availability: weeklyAvailability,
			})
			const message = (res.data as { message?: string } | undefined)?.message
			onSaved()
			toast.success(message || 'Working hours saved successfully')
		} catch (err) {
			// The shared API client already shows the server's reason (for example the "hours at two clinics can't
			// overlap" rule), so there is no second toast here. The edits stay on screen to be fixed and saved again.
			console.error('Failed to save working hours:', err)
		} finally {
			setIsSaving(false)
		}
	}

	// The slot lengths on offer; a length saved earlier that is not on offer any more is still shown as itself.
	const durationChoices = SLOT_DURATIONS.includes(selectedWorkingHours.slotDuration)
		? SLOT_DURATIONS
		: [...SLOT_DURATIONS, selectedWorkingHours.slotDuration].sort((a, b) => a - b)

	/** All blocks of a day (every session) in time order, for the mode on screen. */
	const dayBlocks = (day: number) =>
		Object.values(weeklyAvailability[day][selectedAppointmentType].sections)
			.flat()
			.sort((a, b) => a.start.localeCompare(b.start))

	const selectedBlocks = dayBlocks(selectedDay)

	return (
		<>
			<ProfileCard
				title="Weekly hours"
				joinTabs
				sub="Pick a day, then add the blocks of time patients can book. Each block is split into slots by the slot length."
				action={
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '10px',
							flexWrap: 'wrap',
							justifyContent: 'flex-end',
						}}
					>
						<AppSegmentedToggle
							variant="pill"
							fullWidth={false}
							value={selectedAppointmentType}
							onChange={handleAppointmentTypeChange}
							options={APPOINTMENT_TYPE_OPTIONS}
						/>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
							<Box
								component="span"
								sx={{ fontSize: 13, fontWeight: 700, color: DESK.muted, whiteSpace: 'nowrap' }}
							>
								Slot length
							</Box>
							<AppSelect
								value={selectedWorkingHours.slotDuration}
								onChange={(e) => updateSlotDuration(Number(e.target.value))}
								size="small"
								options={durationChoices.map((d) => ({ value: d, label: `${d} min` }))}
								sx={{ width: 110 }}
							/>
						</Box>
					</Box>
				}
			>
				{!hasSavedHours(hospital.availability) && (
					<Box sx={{ fontSize: 13, color: DESK.muted }}>
						No working hours are saved for this hospital yet. Add the hours below and press Save working
						hours.
					</Box>
				)}

				{/* Weekday picker, with the copy shortcuts */}
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							gap: '12px',
							flexWrap: 'wrap',
						}}
					>
						<Box component="span" sx={{ fontSize: 13, fontWeight: 700, color: DESK.muted }}>
							Select a weekday to edit availability
						</Box>
						<Box sx={{ display: 'flex', gap: '18px' }}>
							{[
								{ label: 'Copy to weekdays (Mon-Fri)', mode: 'weekdays' as const },
								{ label: 'Copy to all days', mode: 'all' as const },
							].map((c) => (
								<Box
									key={c.mode}
									component="button"
									type="button"
									onClick={() => handleApplyAvailability(c.mode)}
									sx={{
										p: 0,
										border: 0,
										bgcolor: 'transparent',
										color: DESK.primary,
										fontFamily: 'inherit',
										fontSize: 13,
										fontWeight: 800,
										cursor: 'pointer',
										'&:hover': { textDecoration: 'underline' },
									}}
								>
									{c.label}
								</Box>
							))}
						</Box>
					</Box>
					<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, minmax(0, 1fr))', gap: '10px' }}>
						{weekDates.map((date) => {
							const isSelected = isSameDay(date, selectedDate)
							const dayVal = date.getDay()
							const hasClash = dayClashCount(dayVal) > 0
							const hasHours = dayBlocks(dayVal).length > 0
							return (
								<Box
									key={date.toISOString()}
									component="button"
									type="button"
									aria-pressed={isSelected}
									onClick={() => setSelectedDate(date)}
									title={hasClash ? 'This day has hours that clash with another hospital' : undefined}
									sx={{
										display: 'flex',
										flexDirection: 'column',
										alignItems: 'center',
										justifyContent: 'center',
										gap: '2px',
										height: 64,
										borderRadius: '12px',
										border: `1px solid ${isSelected ? DESK.primary : DESK.lineStrong}`,
										bgcolor: isSelected ? DESK.primary : DESK.raised,
										color: isSelected ? '#fff' : DESK.ink,
										fontFamily: 'inherit',
										cursor: 'pointer',
										'&:hover': { borderColor: DESK.primary },
									}}
								>
									<Box
										component="span"
										sx={{
											fontSize: 10,
											fontWeight: 800,
											letterSpacing: '0.06em',
											textTransform: 'uppercase',
											opacity: isSelected ? 0.85 : 0.65,
										}}
									>
										{DAYS[dayVal]}
									</Box>
									<Box component="span" sx={{ fontSize: 17, fontWeight: 800, lineHeight: '20px' }}>
										{DAYS[dayVal].charAt(0)}
									</Box>
									<Box
										component="span"
										sx={{
											width: 5,
											height: 5,
											borderRadius: '50%',
											bgcolor: hasClash
												? DESK.danger
												: hasHours
													? isSelected
														? '#fff'
														: DESK.primary
													: 'transparent',
										}}
									/>
								</Box>
							)
						})}
					</Box>
				</Box>

				{/* The chosen day in one line, and "Mark as not available" */}
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						justifyContent: 'space-between',
						gap: '12px',
						flexWrap: 'wrap',
						p: '10px 14px',
						borderRadius: '10px',
						bgcolor: DESK.primaryTint,
						fontSize: 13,
						color: DESK.inkSoft,
					}}
				>
					<Box component="span">
						<Box component="b" sx={{ color: DESK.ink }}>
							{DAY_NAMES[selectedDay]}
						</Box>
						{selectedBlocks.length > 0
							? ` · ${selectedBlocks.map((b) => `${formatTime(b.start)} – ${formatTime(b.end)}`).join(', ')}`
							: ' · not available'}
					</Box>
					{selectedBlocks.length > 0 && (
						<Box
							component="button"
							type="button"
							onClick={markNotAvailable}
							sx={{
								p: 0,
								border: 0,
								bgcolor: 'transparent',
								color: DESK.danger,
								fontFamily: 'inherit',
								fontSize: 13,
								fontWeight: 800,
								cursor: 'pointer',
								'&:hover': { textDecoration: 'underline' },
							}}
						>
							Mark as not available
						</Box>
					)}
				</Box>

				{/* Time blocks by session */}
				<SessionBlocksEditor
					key={selectedAppointmentType}
					sections={selectedWorkingHours.sections}
					slotDuration={selectedWorkingHours.slotDuration}
					loading={isSwitching}
					clashFor={(block) => describeClashes(block, selectedDay, selectedAppointmentType)}
					onChange={(next) => updateMode((current) => ({ ...current, sections: next }))}
				/>

				{clashCount > 0 && (
					<Box role="alert" sx={{ fontSize: 13, color: DESK.danger, fontWeight: 700 }}>
						{clashCount === 1 ? '1 time block clashes' : `${clashCount} time blocks clash`} with the hours
						at your other hospitals (days marked with a red dot). A doctor can only be at one clinic at a
						time: change them to save.
					</Box>
				)}

				<Box
					sx={{
						display: 'flex',
						justifyContent: 'flex-end',
						pt: '16px',
						borderTop: `1px solid ${DESK.lineSoft}`,
					}}
				>
					<DeskButton
						label="Save working hours"
						kind="primary"
						loading={isSaving}
						disabled={clashCount > 0}
						onClick={handleSave}
					/>
				</Box>
			</ProfileCard>
		</>
	)
}
