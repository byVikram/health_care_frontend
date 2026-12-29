// src/features/nursing/components/NursingVisitDialogs.tsx
//
// The two edits of a scheduled order, one visit at a time (the native app's CancelVisitsSheet and RescheduleVisitSheet):
// (Mount each dialog only while it is open: it starts from a clean choice every time.)
//   - Cancel visits: pick the visits to cancel (or all that are left) and a reason; all of them are cancelled or none. A visit that can't be
//     cancelled any more is shown locked with the reason.
//   - Reschedule a visit: another day (a day another open visit uses is greyed) and time, from the same hourly grid as booking; the visit keeps its length.
// The server decides what is allowed (can_cancel / can_reschedule on each visit); these dialogs only show it and send the choice.
import { Box } from '@mui/material'
import { Fragment, useEffect, useState } from 'react'
import DateSlotPicker from '../../../components/common/DateSlotPicker/DateSlotPicker'
import { slotGroupsFromTimes } from '../../../components/common/DateSlotPicker/slotGroups'
import ReasonList from '../../../components/common/Modal/ReasonList'
import AppDrawer from '../../../components/common/Drawer/AppDrawer'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import { DESK } from '../../../styles/deskTokens'
import { timeLabel, toIso } from '../../booking/bookingFormat'
import { VISIT_CANCEL_REASONS } from '../nursingConstants'
import type { OrderVisit, VisitPolicy } from '../nursingService'
import { SLOT_GROUPS, chipTime, dayLabel, istTodayIso, minutesOf, slotTooSoon } from '../nursingTime'
import { isOpenVisit, lockedReason, visitTitle } from '../nursingVisit'
import { useCareService } from '../useCareService'

const ALL_TIMES = SLOT_GROUPS.flatMap((g) => g.slots)

/** '2026-12-16' -> 'Wed 16 Dec'. */
const shortDay = (iso: string) => dayLabel(iso).replace(/^(Today|Tomorrow), /, '')

// ---------------------------------------------------------------------------------------------------------

interface CancelVisitsDialogProps {
	open: boolean
	visits: OrderVisit[]
	policy: VisitPolicy
	busy: boolean
	onClose: () => void
	onConfirm: (visitIds: string[], reason: string) => void
}

export function NursingCancelVisitsDialog({ open, visits, policy, busy, onClose, onConfirm }: CancelVisitsDialogProps) {
	const care = useCareService()
	const open_ = visits.filter(isOpenVisit)
	const cancellable = open_.filter((v) => v.can_cancel !== false)
	// The page mounts the dialog only while it is open, so each opening starts from here.
	const [picked, setPicked] = useState<string[]>(() =>
		cancellable.length === 1 ? [cancellable[0].visit_public_id] : []
	)
	const [reason, setReason] = useState('')

	// One visit to cancel: no list to pick from, just the reasons (the app's cancel sheet)
	const single = cancellable.length === 1 && open_.length === 1 ? cancellable[0] : null

	const toggle = (id: string) => setPicked((cur) => (cur.includes(id) ? cur.filter((c) => c !== id) : [...cur, id]))
	const allPicked = cancellable.length > 0 && cancellable.every((v) => picked.includes(v.visit_public_id))

	return (
		<DeskDialog
			open={open}
			title={single ? 'Cancel this visit?' : 'Cancel visits'}
			sub={
				single
					? `${dayLabel(single.date)} at ${timeLabel(single.start_time)} · nothing is charged.`
					: 'Nothing is charged. A visit can be cancelled until shortly before it starts.'
			}
			okLabel={picked.length > 1 ? `Cancel ${picked.length} visits` : 'Cancel visit'}
			danger
			variant="destructive"
			cancelLabel="Keep it"
			busy={busy}
			okDisabled={picked.length === 0}
			width={540}
			onClose={onClose}
			onOk={() => onConfirm(picked, reason)}
		>
			{single ? null : (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
					{cancellable.length > 1 ? (
						<Box
							component="label"
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '10px',
								p: '10px 12px',
								borderRadius: '10px',
								bgcolor: DESK.page,
								fontSize: 14,
								fontWeight: 800,
								cursor: 'pointer',
							}}
						>
							<Box
								component="input"
								type="checkbox"
								checked={allPicked}
								onChange={() => setPicked(allPicked ? [] : cancellable.map((v) => v.visit_public_id))}
								sx={{ width: 18, height: 18, m: 0, accentColor: DESK.primary }}
							/>
							All remaining visits
						</Box>
					) : null}
					{open_.map((v, i) => {
						const locked = v.can_cancel === false
						return (
							<Box
								key={v.visit_public_id}
								component="label"
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '10px',
									p: '10px 12px',
									borderRadius: '10px',
									border: `1px solid ${DESK.lineSoft}`,
									opacity: locked ? 0.6 : 1,
									cursor: locked ? 'not-allowed' : 'pointer',
								}}
							>
								<Box
									component="input"
									type="checkbox"
									disabled={locked}
									checked={picked.includes(v.visit_public_id)}
									onChange={() => toggle(v.visit_public_id)}
									sx={{ width: 18, height: 18, m: 0, accentColor: DESK.primary }}
								/>
								<Box component="span" sx={{ display: 'flex', flexDirection: 'column' }}>
									<Box component="b" sx={{ fontSize: 14 }}>
										{visitTitle(v, i)}
									</Box>
									<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
										{locked
											? lockedReason(
													v.status,
													!!v.provider,
													policy.cancelCutoffMinutes,
													care.noun
												)
											: timeLabel(v.start_time)}
									</Box>
								</Box>
							</Box>
						)
					})}
				</Box>
			)}
			<ReasonList
				reasons={VISIT_CANCEL_REASONS}
				value={reason}
				onChange={setReason}
				label="Reason"
				optional
				disabled={busy}
			/>
		</DeskDialog>
	)
}

// ---------------------------------------------------------------------------------------------------------

interface RescheduleDialogProps {
	open: boolean
	/** The visit being moved (null = closed). */
	visit: OrderVisit | null
	/** All the order's visits: the days another open visit uses cannot be picked. */
	visits: OrderVisit[]
	policy: VisitPolicy
	busy: boolean
	onClose: () => void
	onConfirm: (date: string, time: string) => void
	/** Moves these visits together (earliest first): one new day is picked for each, and one time for all of them (`onConfirmAll`). */
	moveAll?: OrderVisit[]
	onConfirmAll?: (dates: string[], time: string) => void
}

export function NursingRescheduleDialog({
	open,
	visit,
	visits,
	policy,
	busy,
	onClose,
	onConfirm,
	moveAll,
	onConfirmAll,
}: RescheduleDialogProps) {
	// The page mounts the dialog only while it is open, so each opening starts from here.
	const [date, setDate] = useState<string | null>(null)
	// moving all: the new days, one for each visit
	const [pickedDays, setPickedDays] = useState<string[]>([])
	const [time, setTime] = useState<string | null>(null)
	const [now, setNow] = useState(() => new Date())

	// the "too soon" slots change as the minutes pass
	useEffect(() => {
		const id = setInterval(() => setNow(new Date()), 15_000)
		return () => clearInterval(id)
	}, [])

	const need = moveAll?.length ?? 0
	const movingIds = new Set((moveAll ?? (visit ? [visit] : [])).map((v) => v.visit_public_id))
	// days other open visits (not part of this move) use
	const usedDays = new Set(
		visits.filter((v) => isOpenVisit(v) && !movingIds.has(v.visit_public_id)).map((v) => v.date.slice(0, 10))
	)
	const blocked = (iso: string) => usedDays.has(iso)

	const dateOf = (iso: string) => {
		const [y, m, d] = iso.slice(0, 10).split('-').map(Number)
		return new Date(y, m - 1, d)
	}
	// the days a time has to work for: the picked days (all), or the one day (single)
	const timeDays = moveAll ? pickedDays : date ? [date] : []
	// the times shown: the whole day's list, without those too soon for a picked day and (one visit) the time it already has
	const slotGroups = slotGroupsFromTimes(ALL_TIMES, undefined, (t) => {
		if (timeDays.length === 0) return true
		if (!moveAll && visit && date === visit.date.slice(0, 10) && minutesOf(t) === minutesOf(visit.start_time))
			return true
		return timeDays.some((d) => slotTooSoon(d, minutesOf(t), policy.assignLeadMinutes, now))
	})
	// moving all: the earliest visit goes to the earliest new day, and so on
	const sortedDays = [...pickedDays].sort()
	// the change, so it can be checked before confirming (all visits: each day to its new day; one visit: day and time, before and after)
	const preview =
		moveAll && sortedDays.length === need && time
			? moveAll.map((v, i) => ({ from: shortDay(v.date), to: shortDay(sortedDays[i]) }))
			: !moveAll && visit && date && time
				? [
						{
							from: `${shortDay(visit.date)}, ${timeLabel(visit.start_time)}`,
							to: `${shortDay(date)}, ${timeLabel(time)}`,
						},
					]
				: []

	const toggleDay = (iso: string) => {
		setTime(null)
		if (!moveAll) {
			setDate(iso)
			return
		}
		setPickedDays((cur) =>
			cur.includes(iso) ? cur.filter((d) => d !== iso) : cur.length < need ? [...cur, iso] : cur
		)
	}
	const ready = moveAll ? pickedDays.length === need && !!time : !!date && !!time

	return (
		<AppDrawer
			open={open && !!visit}
			title={moveAll ? 'Reschedule all visits' : 'Reschedule visit'}
			subtitle={
				visit
					? moveAll
						? `Pick ${need} new days, one for each visit, and a time. Your earliest visit goes to the earliest day you pick, and so on.`
						: `Now: ${dayLabel(visit.date)} · ${timeLabel(visit.start_time)}. The visit keeps its length.`
					: undefined
			}
			confirmLabel="Reschedule"
			cancelLabel="Keep it"
			confirmLoading={busy}
			confirmDisabled={!ready}
			width={440}
			onClose={onClose}
			onConfirm={() => {
				if (!time) return
				if (moveAll) onConfirmAll?.(sortedDays, time)
				else if (date) onConfirm(date, time)
			}}
		>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px' }}>
				{/* the same day strip and time grid as the booking page */}
				<DateSlotPicker
					selectedDate={
						moveAll
							? pickedDays[0]
								? dateOf(pickedDays[0])
								: dateOf(istTodayIso(now))
							: date
								? dateOf(date)
								: dateOf(istTodayIso(now))
					}
					onDateChange={(d) => toggleDay(toIso(d))}
					selectedDates={(moveAll ? pickedDays : date ? [date] : []).map(dateOf)}
					onDateToggle={(d) => toggleDay(toIso(d))}
					selectedTime={time ?? ''}
					onTimeChange={(tm) => {
						if (tm) setTime(tm)
					}}
					dateLabel={moveAll ? `New days · ${pickedDays.length} of ${need} picked` : 'Which day?'}
					timeLabel="What time?"
					rollingDays={14}
					isDateDisabled={(d) => blocked(toIso(d))}
					// India's date, not the browser's: the day grid and the 14-day window must match what the server accepts
					today={dateOf(istTodayIso(now))}
					timeSlotColumns={3}
					hideLegend
					// no times to pick until the day(s) are picked
					availableSlots={
						moveAll ? (pickedDays.length === need ? slotGroups : undefined) : date ? slotGroups : undefined
					}
				/>
				{(moveAll ? pickedDays.length < need : !date) ? (
					<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
						{moveAll ? `Pick ${need} days to see the times.` : 'Pick a day to see the times.'}
					</Box>
				) : null}
				{preview.length > 0 ? (
					<Box
						sx={{
							p: '12px 14px',
							borderRadius: '12px',
							bgcolor: DESK.primaryTint,
							fontSize: 14,
							lineHeight: '22px',
							color: DESK.inkSoft,
						}}
					>
						<b>{moveAll ? `Your visits at ${time ? chipTime(time) : ''}` : 'Your visit will move'}</b>
						{/* three columns (from, arrow, to), so the arrows and the new days line up */}
						<Box
							sx={{
								mt: '6px',
								display: 'grid',
								gridTemplateColumns: 'max-content max-content max-content',
								columnGap: '14px',
								rowGap: '4px',
								alignItems: 'center',
								justifyContent: 'start',
							}}
						>
							{preview.map((row) => (
								<Fragment key={row.from}>
									<Box component="span">{row.from}</Box>
									<Box component="span" sx={{ color: DESK.primary, fontWeight: 700 }}>
										→
									</Box>
									<Box component="b">{row.to}</Box>
								</Fragment>
							))}
						</Box>
					</Box>
				) : null}
			</Box>
		</AppDrawer>
	)
}
