// src/features/doctor/profile/components/AvailabilitySpecialDays.tsx
//
// "Time off & custom hours" (the special days): the dates on which a clinic's in-clinic hours differ from the weekly hours. The date strip (the next three weeks, each
// date coloured by what it is: unavailable, a break or different hours) and, under it, the chosen date: its usual hours and what happens
// on it: unavailable all day, a break inside the day, or different hours. Saves straight away, per clinic.
import { useCallback, useEffect, useMemo, useState } from 'react'
import { Box } from '@mui/material'
import dayjs from 'dayjs'
import { toast } from 'react-toastify'
import DeskButton from '../../../../components/common/Button/DeskButton'
import ConfirmModal from '../../../../components/common/Modal/ConfirmModal'
import StatusPill from '../../../../components/common/StatusPill/StatusPill'
import ProfileCard from '../../../../components/common/ProfileShell/ProfileCard'
import { ProfileRowsSkeleton } from '../../../../components/common/ProfileShell/ProfileSkeleton'
import { DESK } from '../../../../styles/deskTokens'
import type { DoctorHospitalHours, SectionSlots } from '../../../../types/doctor-profile'
import BlockedTimeConfirmDialog from './BlockedTimeConfirmDialog'
import SessionBlocksEditor from './SessionBlocksEditor'
import { rangesToSections, sectionsToRanges } from './sessionBlocks'
import {
	createSlotOverrideBatch,
	deleteSlotOverride,
	getSlotOverrides,
	idsToCancel,
	previewSlotOverride,
	type SlotOverrideItem,
	type SlotOverridePreview,
} from '../../doctorService'
import {
	DAY_SHORT,
	groupSpecialDays,
	parseIsoDate,
	rangeError,
	specialDayPayload,
	specialDayTitle,
	subtractBreak,
	toIsoDate,
	toMinutes,
	upcomingDates,
	type SpecialDay,
	type TimeRange,
	type VisitMode,
} from '../availabilityOverrides'

interface AvailabilitySpecialDaysProps {
	/** The clinic on screen (its public id) and its name. */
	hospitalId: string
	hospitalName?: string
	/** That clinic's weekly hours (the base a break is cut from). */
	hours?: DoctorHospitalHours
	/** Opens the older view for blocking or opening single slots of a date. */
	onOpenSlots?: () => void
	/** Changes whenever the date slots are saved elsewhere, so the list reloads. */
	refreshKey?: number
}

type DayChoice = 'off' | 'break' | 'hours'

/** Special days are for in-clinic visits (video visits are not offered yet). */
const MODE: VisitMode = 'clinic'

const MONTHS_UPPER = ['JAN', 'FEB', 'MAR', 'APR', 'MAY', 'JUN', 'JUL', 'AUG', 'SEP', 'OCT', 'NOV', 'DEC']

/** "9:00 AM": the design always shows the minutes. */
const clock = (hhmm: string) => {
	const total = toMinutes(hhmm)
	const h = Math.floor(total / 60)
	const m = total % 60
	return `${h % 12 || 12}:${String(m).padStart(2, '0')} ${h < 12 ? 'AM' : 'PM'}`
}
const rangeText = (r: TimeRange) => `${clock(r.start)} – ${clock(r.end)}`

/** No range ends before it starts or overlaps another one. */
const rangesAreValid = (ranges: TimeRange[]) => ranges.every((_, i) => rangeError(ranges, i) === null)

/** What a special day is: unavailable all day, a break (the open time is the weekly hours minus a window) or different hours. */
const kindOf = (d: SpecialDay, weekly: TimeRange[]): DayChoice => {
	if (d.off) return 'off'
	const inside = d.ranges.every((r) =>
		weekly.some((w) => toMinutes(w.start) <= toMinutes(r.start) && toMinutes(r.end) <= toMinutes(w.end))
	)
	return inside && weekly.length > 0 ? 'break' : 'hours'
}

const KIND_STYLE: Record<DayChoice, { bg: string; line: string; dot: string; label: string }> = {
	off: { bg: DESK.dangerSoft, line: DESK.dangerLine, dot: DESK.danger, label: 'Unavailable' },
	break: { bg: DESK.warningSoft, line: '#F3DDB4', dot: '#C26A00', label: 'Break' },
	hours: { bg: DESK.infoSoft, line: '#BCD6F2', dot: DESK.info, label: 'Different hours' },
}

function ChoiceCard({
	title,
	sub,
	selected,
	onClick,
}: {
	title: string
	sub: string
	selected: boolean
	onClick: () => void
}) {
	return (
		<Box
			component="button"
			type="button"
			role="radio"
			aria-checked={selected}
			onClick={onClick}
			sx={{
				display: 'flex',
				alignItems: 'center',
				gap: '12px',
				width: '100%',
				p: '14px 16px',
				textAlign: 'left',
				fontFamily: 'inherit',
				color: DESK.ink,
				bgcolor: selected ? DESK.primarySoft : DESK.raised,
				border: `1.5px solid ${selected ? DESK.primary : DESK.line}`,
				borderRadius: '14px',
				cursor: 'pointer',
			}}
		>
			<Box
				component="span"
				sx={{
					width: 20,
					height: 20,
					borderRadius: '50%',
					border: `2px solid ${selected ? DESK.primary : DESK.lineChoice}`,
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					flexShrink: 0,
				}}
			>
				{selected && (
					<Box component="span" sx={{ width: 9, height: 9, borderRadius: '50%', bgcolor: DESK.primary }} />
				)}
			</Box>
			<Box sx={{ flex: 1, minWidth: 0 }}>
				<Box sx={{ fontSize: 14, fontWeight: 800 }}>{title}</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>{sub}</Box>
			</Box>
		</Box>
	)
}

interface DayPanelProps {
	date: string
	/** The special day this date already has. */
	existing: SpecialDay | undefined
	/** The usual hours on this weekday. */
	weekly: TimeRange[]
	/** The length of a slot on this weekday, in minutes. */
	slotDuration: number
	hospitalId: string
	hospitalName?: string
	onSaved: () => Promise<void>
	onRemove: (d: SpecialDay) => void
}

/** The chosen date: its usual hours, the three choices and Save. Mounted with a key per date, so it starts from that date's own values. */
function DayPanel({
	date,
	existing,
	weekly,
	slotDuration,
	hospitalId,
	hospitalName,
	onSaved,
	onRemove,
}: DayPanelProps) {
	const initialChoice: DayChoice | null = existing ? kindOf(existing, weekly) : null
	const [choice, setChoice] = useState<DayChoice | null>(initialChoice)
	// the breaks (what is cut out of the usual hours) and the different hours, as session blocks
	const [breaks, setBreaks] = useState<SectionSlots>(() =>
		rangesToSections(
			existing && kindOf(existing, weekly) === 'break'
				? existing.ranges.reduce((left, r) => subtractBreak(left, toMinutes(r.start), toMinutes(r.end)), weekly)
				: []
		)
	)
	const [open, setOpen] = useState<SectionSlots>(() =>
		rangesToSections(existing && !existing.off ? existing.ranges : [])
	)
	const [changed, setChanged] = useState(false)
	const [saving, setSaving] = useState(false)
	// the bookings the save would cancel, shown for the doctor's confirmation before anything is saved
	const [toCancel, setToCancel] = useState<SlotOverridePreview | null>(null)

	const kind = existing ? kindOf(existing, weekly) : null
	const pick = (c: DayChoice) => {
		setChoice(c)
		setChanged(true)
	}

	const breakRanges = sectionsToRanges(breaks)
	const openRanges = sectionsToRanges(open)
	const afterBreak = breakRanges.reduce(
		(left, r) => subtractBreak(left, toMinutes(r.start), toMinutes(r.end)),
		weekly
	)
	const breakValid =
		breakRanges.length > 0 &&
		rangesAreValid(breakRanges) &&
		afterBreak.length > 0 &&
		JSON.stringify(afterBreak) !== JSON.stringify(weekly)
	const hoursValid = openRanges.length > 0 && rangesAreValid(openRanges)
	const canSave =
		!saving &&
		changed &&
		choice !== null &&
		(choice === 'off' || (choice === 'hours' && hoursValid) || (choice === 'break' && breakValid))

	/** The request for the chosen day; `confirmedIds` are the appointments the doctor agreed to cancel (see the preview). */
	const dayPayload = (confirmedIds: string[] = []) => {
		const ranges = choice === 'off' ? [] : choice === 'break' ? afterBreak : openRanges
		return {
			...specialDayPayload(hospitalId, MODE, { date, off: choice === 'off', ranges }, weekly),
			confirmed_appointment_ids: confirmedIds,
		}
	}

	/** Saving blocks time, which cancels what is booked in it: look first, and ask the doctor when something would be cancelled. */
	const handleSave = async () => {
		if (!choice) return
		setSaving(true)
		let preview: SlotOverridePreview
		try {
			preview = await previewSlotOverride(dayPayload())
		} catch (err) {
			// nothing is saved when the bookings cannot be checked (the shared API client shows the server's reason)
			console.error('Failed to check the bookings on the date', err)
			setSaving(false)
			return
		}
		if (preview.accepted.length + preview.requests.length + preview.checked_in.length > 0) {
			setToCancel(preview)
			setSaving(false)
			return
		}
		await save()
	}

	/** Saves the day; the confirmed ids are what the doctor was shown (none when nothing is booked in the blocked time). */
	const save = async (confirmedIds: string[] = []) => {
		if (!choice) return
		setSaving(true)
		try {
			if (existing) for (const id of existing.ids) await deleteSlotOverride(id)
			try {
				await createSlotOverrideBatch(dayPayload(confirmedIds))
			} catch (err) {
				// the old rows are already gone: put the day back as it was, so a failed save does not lose it
				if (existing) {
					try {
						await createSlotOverrideBatch(specialDayPayload(hospitalId, MODE, existing, weekly))
					} catch (restoreErr) {
						console.error('Could not put the special day back', restoreErr)
					}
				}
				throw err
			}
			toast.success('Saved')
		} catch (err) {
			// the shared API client already shows the server's reason
			console.error('Failed to save the special day', err)
		} finally {
			setSaving(false)
			setToCancel(null)
			await onSaved()
		}
	}

	return (
		<Box
			sx={{
				display: 'flex',
				flexDirection: 'column',
				gap: '14px',
				pt: '18px',
				borderTop: `1px solid ${DESK.lineSoft}`,
			}}
		>
			<Box sx={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: '12px' }}>
				<Box>
					<Box sx={{ fontSize: 17, fontWeight: 800 }}>{dayjs(date).format('dddd, D MMMM')}</Box>
					<Box sx={{ fontSize: 13, color: DESK.muted }}>
						{weekly.length
							? `Usual hours${hospitalName ? ` at ${hospitalName}` : ''}: ${weekly.map(rangeText).join(', ')}`
							: 'No usual hours on this day.'}
					</Box>
				</Box>
				<StatusPill
					tone={kind === 'off' ? 'bad' : kind === 'break' ? 'wait' : kind === 'hours' ? 'move' : 'done'}
					label={kind ? KIND_STYLE[kind].label : 'Regular hours'}
				/>
			</Box>

			<Box sx={{ fontSize: 13, fontWeight: 700 }}>On this date</Box>
			<Box
				role="radiogroup"
				sx={{
					display: 'grid',
					gridTemplateColumns: { xs: 'minmax(0, 1fr)', md: 'repeat(3, minmax(0, 1fr))' },
					gap: '12px',
				}}
			>
				<ChoiceCard
					title="Unavailable all day"
					sub="No bookings on this date"
					selected={choice === 'off'}
					onClick={() => pick('off')}
				/>
				<ChoiceCard
					title="Take a break"
					sub="Block part of the day, e.g. 1–2 PM"
					selected={choice === 'break'}
					onClick={() => pick('break')}
				/>
				<ChoiceCard
					title="Different hours"
					sub="Replace this day's weekly hours"
					selected={choice === 'hours'}
					onClick={() => pick('hours')}
				/>
			</Box>

			{choice && (
				<Box sx={{ fontSize: 12, color: DESK.muted }}>
					{choice === 'hours'
						? 'Bookings and booking requests outside the new hours are cancelled and the patients are notified.'
						: 'Bookings and booking requests in the time you are off are cancelled and the patients are notified. You will see them before you save.'}
				</Box>
			)}

			{choice === 'break' && (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
					<Box sx={{ fontSize: 13, fontWeight: 700 }}>Time off during the day</Box>
					{weekly.length ? (
						<>
							<SessionBlocksEditor
								sections={breaks}
								slotDuration={slotDuration}
								onChange={(next) => {
									setBreaks(next)
									setChanged(true)
								}}
							/>
							<Box sx={{ fontSize: 13, color: DESK.muted }}>
								{breakValid
									? `You'll be available ${afterBreak.map(rangeText).join(', ')} on this day.`
									: breakRanges.length && afterBreak.length === 0
										? 'That break covers all your hours. Choose "Unavailable all day" instead.'
										: 'Add the time you need off, inside your usual hours for this day.'}
							</Box>
						</>
					) : (
						<Box sx={{ fontSize: 13, color: DESK.muted }}>
							There are no usual hours on this day, so there is nothing to take a break from.
						</Box>
					)}
				</Box>
			)}

			{choice === 'hours' && (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '4px' }}>
					<Box sx={{ fontSize: 13, fontWeight: 700 }}>Hours for this date</Box>
					<SessionBlocksEditor
						sections={open}
						slotDuration={slotDuration}
						onChange={(next) => {
							setOpen(next)
							setChanged(true)
						}}
					/>
				</Box>
			)}

			<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
				{existing && (
					<DeskButton
						label="Remove for this date"
						kind="danger"
						fullWidth={false}
						disabled={saving}
						onClick={() => onRemove(existing)}
					/>
				)}
				<DeskButton
					label="Save"
					kind="primary"
					fullWidth={false}
					loading={saving}
					disabled={!canSave}
					onClick={() => void handleSave()}
				/>
			</Box>

			<BlockedTimeConfirmDialog
				open={toCancel !== null}
				date={date}
				preview={toCancel}
				busy={saving}
				onClose={() => setToCancel(null)}
				onConfirm={() => void save(toCancel ? idsToCancel(toCancel) : [])}
			/>
		</Box>
	)
}

export default function AvailabilitySpecialDays({
	hospitalId,
	hospitalName,
	hours,
	onOpenSlots,
	refreshKey = 0,
}: AvailabilitySpecialDaysProps) {
	const [rows, setRows] = useState<SlotOverrideItem[]>([])
	const [loading, setLoading] = useState(true)
	const [date, setDate] = useState(() => toIsoDate(new Date()))
	const [removing, setRemoving] = useState<SpecialDay | null>(null)
	const [removeBusy, setRemoveBusy] = useState(false)

	const load = useCallback(async () => {
		try {
			setRows(await getSlotOverrides())
		} catch (err) {
			console.error('Failed to load the time off and custom hours', err)
		} finally {
			setLoading(false)
		}
	}, [])

	useEffect(() => {
		void load()
	}, [load, refreshKey])

	const today = toIsoDate(new Date())
	const days = useMemo(() => groupSpecialDays(rows, hospitalId, MODE, today), [rows, hospitalId, today])
	const dates = useMemo(() => upcomingDates(21), [])

	// the usual hours of a weekday, for this clinic
	const weeklyOn = useCallback(
		(iso: string): TimeRange[] => {
			const sections = hours?.availability?.[parseIsoDate(iso).getDay()]?.[MODE]?.sections ?? {}
			return Object.values(sections)
				.flat()
				.map((b) => ({ start: b.start.slice(0, 5), end: b.end.slice(0, 5) }))
				.sort((a, b) => toMinutes(a.start) - toMinutes(b.start))
		},
		[hours]
	)

	const existing = days.find((d) => d.date === date)

	const handleRemove = async () => {
		if (!removing) return
		setRemoveBusy(true)
		try {
			for (const id of removing.ids) await deleteSlotOverride(id)
			toast.success('Removed')
			setRemoving(null)
		} catch (err) {
			console.error('Failed to remove the special day', err)
		} finally {
			setRemoveBusy(false)
			await load()
		}
	}

	return (
		<ProfileCard
			title="Time off & custom hours"
			sub="Leave, a break, or different hours on one particular day at this clinic. Pick a date to add or change it."
			span={2}
		>
			{/* The date strip: each date is coloured by what it is; the chosen one is teal */}
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
				<Box
					role="group"
					aria-label="Pick a date"
					sx={{
						display: 'flex',
						gap: '8px',
						overflowX: 'auto',
						// it still scrolls (touch, trackpad, Shift + wheel), but without the scrollbar
						scrollbarWidth: 'none',
						msOverflowStyle: 'none',
						'&::-webkit-scrollbar': { display: 'none' },
					}}
				>
					{dates.map((d) => {
						const iso = toIsoDate(d)
						const special = days.find((x) => x.date === iso)
						const kind = special ? kindOf(special, weeklyOn(iso)) : null
						const selected = iso === date
						return (
							<Box
								key={iso}
								component="button"
								type="button"
								aria-pressed={selected}
								aria-label={d.toDateString()}
								onClick={() => setDate(iso)}
								sx={{
									flexShrink: 0,
									width: 56,
									height: 70,
									borderRadius: '12px',
									border: `1.5px solid ${selected ? DESK.primary : kind ? KIND_STYLE[kind].line : DESK.lineStrong}`,
									bgcolor: selected ? DESK.primary : kind ? KIND_STYLE[kind].bg : DESK.raised,
									color: selected ? '#fff' : DESK.ink,
									fontFamily: 'inherit',
									display: 'flex',
									flexDirection: 'column',
									alignItems: 'center',
									justifyContent: 'center',
									gap: '1px',
									cursor: 'pointer',
								}}
							>
								<Box
									component="span"
									sx={{ fontSize: 11, fontWeight: 600, color: selected ? '#fff' : DESK.muted }}
								>
									{DAY_SHORT[d.getDay()]}
								</Box>
								<Box component="span" sx={{ fontSize: 18, fontWeight: 800, lineHeight: '22px' }}>
									{d.getDate()}
								</Box>
								<Box
									component="span"
									sx={{
										fontSize: 9,
										fontWeight: 700,
										letterSpacing: '0.04em',
										color: selected ? '#fff' : DESK.muted,
									}}
								>
									{MONTHS_UPPER[d.getMonth()]}
								</Box>
							</Box>
						)
					})}
				</Box>
				<Box sx={{ display: 'flex', gap: '18px', fontSize: 12, color: DESK.muted }}>
					{(['off', 'break', 'hours'] as DayChoice[]).map((k) => (
						<Box key={k} component="span" sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px' }}>
							<Box
								component="span"
								sx={{ width: 6, height: 6, borderRadius: '50%', bgcolor: KIND_STYLE[k].dot }}
							/>
							{KIND_STYLE[k].label}
						</Box>
					))}
				</Box>
			</Box>

			{loading ? (
				<ProfileRowsSkeleton rows={1} />
			) : (
				<DayPanel
					key={`${date}:${existing?.ids.join(',') ?? 'new'}`}
					date={date}
					existing={existing}
					weekly={weeklyOn(date)}
					slotDuration={hours?.availability?.[parseIsoDate(date).getDay()]?.[MODE]?.slotDuration ?? 15}
					hospitalId={hospitalId}
					hospitalName={hospitalName}
					onSaved={load}
					onRemove={setRemoving}
				/>
			)}

			{onOpenSlots && (
				<Box>
					<Box
						component="button"
						type="button"
						onClick={onOpenSlots}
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
						Block or open single slots on a date
					</Box>
				</Box>
			)}

			<ConfirmModal
				open={Boolean(removing)}
				onClose={() => !removeBusy && setRemoving(null)}
				onConfirm={() => void handleRemove()}
				variant="delete"
				title={`Remove ${removing ? specialDayTitle(removing) : 'this change'}?`}
				description="Your weekly hours will apply on this date again."
				confirmLabel="Remove"
				loading={removeBusy}
			/>
		</ProfileCard>
	)
}
