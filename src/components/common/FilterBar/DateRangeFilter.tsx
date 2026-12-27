// src/components/common/FilterBar/DateRangeFilter.tsx
//
// The date filter of a list: which date to filter by, quick ranges, two months to pick from, and From / To. Nothing changes
// until Apply.
import { Box, Popover } from '@mui/material'
import { useState, type MouseEvent } from 'react'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import DeskIcon from '../Icon/DeskIcon'
import {
	DATE_PRESETS,
	dayOf,
	FORWARD_PRESETS,
	isoDay,
	rangeOf,
	rangeText,
	shortDay,
	WEEK_PRESETS,
	type DatePreset,
	type DateRange,
} from './dateRange'

interface DateRangeFilterProps {
	value: DateRange
	/** Which date the range is about. The chips show when there is more than one. */
	by?: string
	byOptions?: { value: string; label: string }[]
	/** The list has future dates: offers Tomorrow and Next 7 days, and does not grey the days ahead. */
	forward?: boolean
	/** Only these quick ranges, instead of the list's usual ones. */
	only?: DatePreset[]
	/** What the button says for "Any time". */
	emptyText?: string
	onApply: (range: DateRange, by: string) => void
}

const WEEKDAYS = ['Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa', 'Su']

const PLAIN = { font: 'inherit', cursor: 'pointer', border: 0, bgcolor: 'transparent', color: DESK.ink } as const

const chipSx = (on: boolean) => ({
	...PLAIN,
	height: 32,
	px: '12px',
	borderRadius: '999px',
	border: `1px solid ${on ? DESK.primary : DESK.lineStrong}`,
	bgcolor: on ? DESK.primarySoft : DESK.raised,
	color: on ? DESK.primary : DESK.ink,
	fontSize: 13,
	fontWeight: 700,
})

const footButton = {
	...PLAIN,
	height: 36,
	px: '16px',
	borderRadius: '10px',
	border: `1px solid ${DESK.lineStrong}`,
	bgcolor: DESK.raised,
	fontSize: 14,
	fontWeight: 700,
} as const

interface MonthProps {
	first: Date
	range: DateRange
	onPick: (iso: string) => void
	forward: boolean
	onPrev?: () => void
	onNext?: () => void
}

function Arrow({ icon, label, onClick }: { icon: string; label: string; onClick?: () => void }) {
	if (!onClick) return <Box sx={{ width: 28 }} />
	return (
		<Box component="button" type="button" aria-label={label} onClick={onClick} sx={{ ...PLAIN, width: 28, p: 0 }}>
			<DeskIcon d={icon} size={16} />
		</Box>
	)
}

function Month({ first, range, forward, onPick, onPrev, onNext }: MonthProps) {
	const year = first.getFullYear()
	const month = first.getMonth()
	const blanks = (first.getDay() + 6) % 7 // weeks start on Monday
	const length = new Date(year, month + 1, 0).getDate()
	const today = isoDay(new Date())
	const name = first.toLocaleDateString('en-GB', { month: 'long', year: 'numeric' })

	return (
		<Box sx={{ flex: '1 1 240px', minWidth: 224 }}>
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', mb: '8px' }}>
				<Arrow icon={DESK_ICONS.chevronLeft} label="Previous month" onClick={onPrev} />
				<Box sx={{ fontSize: 14, fontWeight: 800 }}>{name}</Box>
				<Arrow icon={DESK_ICONS.chevronRight} label="Next month" onClick={onNext} />
			</Box>
			<Box sx={{ display: 'grid', gridTemplateColumns: 'repeat(7, 1fr)', rowGap: '2px', textAlign: 'center' }}>
				{WEEKDAYS.map((day) => (
					<Box key={day} sx={{ fontSize: 11, fontWeight: 700, color: DESK.faint, py: '4px' }}>
						{day}
					</Box>
				))}
				{Array.from({ length: blanks }, (_, i) => (
					<Box key={`blank-${i}`} />
				))}
				{Array.from({ length }, (_, i) => {
					const iso = isoDay(new Date(year, month, i + 1))
					const end = iso === range.from || iso === range.to
					const inside = !!range.from && !!range.to && iso > range.from && iso < range.to
					return (
						<Box
							key={iso}
							sx={{
								bgcolor: inside || (end && range.from !== range.to) ? DESK.primarySoft : 'transparent',
								borderRadius:
									iso === range.from ? '999px 0 0 999px' : iso === range.to ? '0 999px 999px 0' : 0,
							}}
						>
							<Box
								component="button"
								type="button"
								aria-label={dayOf(iso).toDateString()}
								aria-pressed={end || inside}
								onClick={() => onPick(iso)}
								sx={{
									...PLAIN,
									width: 30,
									height: 30,
									p: 0,
									borderRadius: '999px',
									fontSize: 13,
									fontWeight: end ? 800 : 500,
									border: `1px solid ${iso === today ? DESK.primary : 'transparent'}`,
									bgcolor: end ? DESK.primary : 'transparent',
									color: end ? DESK.raised : !forward && iso > today ? DESK.fainter : DESK.ink,
								}}
							>
								{i + 1}
							</Box>
						</Box>
					)
				})}
			</Box>
		</Box>
	)
}

/** The month the right-hand calendar opens on: the range's end, else this month. */
const monthOf = (iso: string) => {
	const date = iso ? dayOf(iso) : new Date()
	return new Date(date.getFullYear(), date.getMonth(), 1)
}

export default function DateRangeFilter({
	value,
	by = '',
	byOptions = [],
	forward = false,
	only,
	emptyText,
	onApply,
}: DateRangeFilterProps) {
	const [anchor, setAnchor] = useState<HTMLElement | null>(null)
	const [draft, setDraft] = useState(value)
	const [draftBy, setDraftBy] = useState(by)
	const [month, setMonth] = useState(() => monthOf(value.to))
	/** A first day was clicked and the range waits for its other end. */
	const [picking, setPicking] = useState(false)
	const active = value.preset !== 'all'

	const open = (event: MouseEvent<HTMLElement>) => {
		setDraft(value)
		setDraftBy(by)
		setMonth(monthOf(value.to))
		setPicking(false)
		setAnchor(event.currentTarget)
	}

	const choose = (preset: DatePreset) => {
		const next = preset === 'custom' ? { ...draft, preset } : rangeOf(preset)
		setDraft(next)
		setMonth(monthOf(next.to))
		setPicking(false)
	}

	const pick = (iso: string) => {
		if (!picking) {
			setDraft({ preset: 'custom', from: iso, to: iso })
			setPicking(true)
			return
		}
		const [from, to] = iso < draft.from ? [iso, draft.from] : [draft.from, iso]
		setDraft({ preset: 'custom', from, to })
		setPicking(false)
	}

	const step = (months: number) => setMonth(new Date(month.getFullYear(), month.getMonth() + months, 1))
	const days =
		draft.from && draft.to
			? Math.round((dayOf(draft.to).getTime() - dayOf(draft.from).getTime()) / 86_400_000) + 1
			: 0
	const byLabel = byOptions.find((option) => option.value === by)?.label ?? 'Date'
	const shown = !active && emptyText ? emptyText : rangeText(value)
	const presets = DATE_PRESETS.filter((preset) =>
		only
			? only.includes(preset.value)
			: !WEEK_PRESETS.includes(preset.value) && (forward || !FORWARD_PRESETS.includes(preset.value))
	)

	return (
		<>
			<Box
				component="button"
				type="button"
				aria-haspopup="dialog"
				aria-expanded={!!anchor}
				aria-label={`${byLabel}: ${shown}`}
				onClick={open}
				sx={{
					...PLAIN,
					height: 40,
					px: '12px',
					borderRadius: '10px',
					border: `1px solid ${active ? DESK.primary : DESK.lineStrong}`,
					bgcolor: active ? DESK.primarySoft : DESK.raised,
					fontSize: 14,
					fontWeight: 600,
					display: 'inline-flex',
					alignItems: 'center',
					gap: '8px',
					whiteSpace: 'nowrap',
				}}
			>
				<DeskIcon d={DESK_ICONS.calendar} size={15} />
				{shown}
				<DeskIcon d={DESK_ICONS.chevronDown} size={14} />
			</Box>
			<Popover
				open={!!anchor}
				anchorEl={anchor}
				onClose={() => setAnchor(null)}
				anchorOrigin={{ vertical: 'bottom', horizontal: 'right' }}
				transformOrigin={{ vertical: 'top', horizontal: 'right' }}
				slotProps={{
					paper: {
						role: 'dialog',
						'aria-label': 'Date range',
						sx: {
							mt: '8px',
							width: 'min(760px, calc(100vw - 32px))',
							borderRadius: '16px',
							border: `1px solid ${DESK.line}`,
							boxShadow: DESK.shadowMenu,
							color: DESK.ink,
						},
					},
				}}
			>
				{byOptions.length > 1 && (
					<Box
						sx={{
							display: 'flex',
							flexWrap: 'wrap',
							alignItems: 'center',
							gap: '8px',
							p: '14px 16px',
							borderBottom: `1px solid ${DESK.lineSoft}`,
						}}
					>
						<Box sx={{ fontSize: 13, fontWeight: 700, color: DESK.muted, mr: '4px' }}>Filter by</Box>
						{byOptions.map((option) => (
							<Box
								key={option.value}
								component="button"
								type="button"
								aria-pressed={draftBy === option.value}
								onClick={() => setDraftBy(option.value)}
								sx={chipSx(draftBy === option.value)}
							>
								{option.label}
							</Box>
						))}
					</Box>
				)}

				<Box sx={{ display: 'flex', flexWrap: 'wrap' }}>
					<Box
						role="listbox"
						aria-label="Quick ranges"
						sx={{
							flex: '0 0 180px',
							p: '10px',
							display: 'flex',
							flexDirection: 'column',
							gap: '2px',
							borderRight: `1px solid ${DESK.lineSoft}`,
						}}
					>
						{presets.map((preset) => {
							const on = draft.preset === preset.value
							return (
								<Box
									key={preset.value}
									component="button"
									type="button"
									role="option"
									aria-selected={on}
									onClick={() => choose(preset.value)}
									sx={{
										...PLAIN,
										height: 34,
										px: '12px',
										borderRadius: '8px',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'space-between',
										fontSize: 14,
										fontWeight: on ? 800 : 500,
										bgcolor: on ? DESK.primarySoft : 'transparent',
										color: on ? DESK.primary : DESK.ink,
									}}
								>
									{preset.label}
									{on && <DeskIcon d={DESK_ICONS.check} size={14} />}
								</Box>
							)
						})}
					</Box>
					<Box sx={{ flex: '1 1 480px', display: 'flex', flexWrap: 'wrap', gap: '24px', p: '14px 18px' }}>
						<Month
							first={new Date(month.getFullYear(), month.getMonth() - 1, 1)}
							range={draft}
							forward={forward}
							onPick={pick}
							onPrev={() => step(-1)}
						/>
						<Month first={month} range={draft} forward={forward} onPick={pick} onNext={() => step(1)} />
					</Box>
				</Box>

				<Box
					sx={{
						display: 'flex',
						flexWrap: 'wrap',
						alignItems: 'center',
						gap: '10px',
						p: '12px 16px',
						borderTop: `1px solid ${DESK.lineSoft}`,
						fontSize: 13,
						color: DESK.muted,
					}}
				>
					{[
						{ label: 'From', iso: draft.from },
						{ label: 'To', iso: draft.to },
					].map((end) => (
						<Box key={end.label} sx={{ display: 'flex', alignItems: 'center', gap: '8px' }}>
							{end.label}
							<Box
								sx={{
									minWidth: 90,
									height: 36,
									px: '12px',
									display: 'flex',
									alignItems: 'center',
									borderRadius: '8px',
									border: `1px solid ${DESK.field}`,
									color: DESK.ink,
									fontSize: 14,
								}}
							>
								{shortDay(end.iso) || '—'}
							</Box>
						</Box>
					))}
					<Box sx={{ flexGrow: 1 }} />
					{days > 0 && (
						<Box>
							{days} {days === 1 ? 'day' : 'days'}
						</Box>
					)}
					<Box component="button" type="button" onClick={() => setAnchor(null)} sx={footButton}>
						Cancel
					</Box>
					<Box
						component="button"
						type="button"
						onClick={() => {
							setAnchor(null)
							onApply(draft, draftBy)
						}}
						sx={{ ...footButton, bgcolor: DESK.primary, borderColor: DESK.primary, color: DESK.raised }}
					>
						Apply
					</Box>
				</Box>
			</Popover>
		</>
	)
}
