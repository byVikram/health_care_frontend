// src/features/doctor/profile/components/AvailabilityGlance.tsx
//
// "Your week at a glance": one row per weekday (Monday first) with the doctor's blocks of every clinic as coloured chips, the
// day's total hours at the end, and a legend with the hours of each clinic. Blocks that overlap another block are outlined in
// red. Video consultations are not live yet: only a "Coming soon" chip stands in for them.
import { Box } from '@mui/material'
import ProfileCard from '../../../../components/common/ProfileShell/ProfileCard'
import { DESK } from '../../../../styles/deskTokens'
import type { DoctorHospitalHours } from '../../../../types/doctor-profile'

/** Monday first; the number is the weekday the server uses (0 = Sunday). */
const WEEK = [
	{ day: 1, name: 'Monday' },
	{ day: 2, name: 'Tuesday' },
	{ day: 3, name: 'Wednesday' },
	{ day: 4, name: 'Thursday' },
	{ day: 5, name: 'Friday' },
	{ day: 6, name: 'Saturday' },
	{ day: 0, name: 'Sunday' },
]
/** A colour per clinic, in the order the clinics are listed. */
const CLINIC_COLOURS = [DESK.primary, DESK.info, DESK.lilac, DESK.warning, '#A0306B']
const RED = '#C0392B'

const toMinutes = (time: string) => {
	const [h, m] = time.split(':')
	return Number(h) * 60 + Number(m ?? 0)
}

/** "9", "9:30" (the meridiem is added by the caller). */
const hourMinute = (minutes: number) => {
	const h = Math.floor(minutes / 60) % 12 || 12
	const m = minutes % 60
	return m ? `${h}:${String(m).padStart(2, '0')}` : String(h)
}
// 24:00 (a block ending at midnight) is 12 AM
const meridiem = (minutes: number) => (Math.floor(minutes / 60) % 24 >= 12 ? 'PM' : 'AM')

/** "9–10 AM", "11 AM–12 PM": the first meridiem is shown only when it differs from the second. */
const rangeLabel = (start: number, end: number) =>
	`${hourMinute(start)}${meridiem(start) === meridiem(end) ? '' : ` ${meridiem(start)}`}–${hourMinute(end)} ${meridiem(end)}`

/** "3 hrs 30 min", "5 hrs", "45 min". */
const duration = (minutes: number) => {
	const h = Math.floor(minutes / 60)
	const m = minutes % 60
	if (h === 0) return `${m} min`
	return `${h} ${h === 1 ? 'hr' : 'hrs'}${m ? ` ${m} min` : ''}`
}

interface Place {
	key: string
	name: string
	colour: string
}
interface Block {
	place: Place
	start: number
	end: number
}

interface AvailabilityGlanceProps {
	clinics: { id: string; name: string; hours?: DoctorHospitalHours }[]
}

export default function AvailabilityGlance({ clinics }: AvailabilityGlanceProps) {
	const places: Place[] = clinics.map((c, i) => ({
		key: c.id,
		name: c.name,
		colour: CLINIC_COLOURS[i % CLINIC_COLOURS.length],
	}))

	/** Every clinic block of one weekday. */
	const blocksOf = (day: number): Block[] => {
		const blocks: Block[] = []
		clinics.forEach((clinic, i) => {
			Object.values(clinic.hours?.availability?.[day]?.clinic?.sections ?? {})
				.flat()
				.forEach((slot) => {
					const start = toMinutes(slot.start)
					const end = toMinutes(slot.end)
					if (end > start) blocks.push({ place: places[i], start, end })
				})
		})
		return blocks.sort((a, b) => a.start - b.start || a.end - b.end)
	}

	const week = WEEK.map((d) => ({ ...d, blocks: blocksOf(d.day) }))
	const all = week.flatMap((d) => d.blocks)
	const shown = places
		.map((place) => ({
			place,
			minutes: all.filter((b) => b.place.key === place.key).reduce((sum, b) => sum + (b.end - b.start), 0),
		}))
		.filter((p) => p.minutes > 0)
	const totalMinutes = all.reduce((sum, b) => sum + (b.end - b.start), 0)

	const total = (
		<Box
			component="span"
			sx={{
				alignSelf: 'flex-start',
				p: '6px 12px',
				borderRadius: '8px',
				bgcolor: DESK.chip,
				fontSize: 12,
				fontWeight: 700,
				color: DESK.inkSoft,
				whiteSpace: 'nowrap',
			}}
		>
			{duration(totalMinutes)} a week · {shown.length} {shown.length === 1 ? 'place' : 'places'}
		</Box>
	)

	return (
		<ProfileCard
			title="Your week at a glance"
			sub="Every place together, day by day. Overlapping hours are flagged."
			span={2}
			action={total}
		>
			<Box sx={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
				{shown.map(({ place, minutes }) => (
					<Box
						key={place.key}
						sx={{
							display: 'inline-flex',
							alignItems: 'center',
							gap: '6px',
							p: '5px 10px',
							borderRadius: '8px',
							bgcolor: `${place.colour}1A`,
							fontSize: 12,
							color: DESK.muted,
						}}
					>
						<Box
							component="span"
							sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: place.colour }}
						/>
						<Box component="b" sx={{ color: DESK.ink }}>
							{place.name}
						</Box>
						{duration(minutes)} / week
					</Box>
				))}
				<Box
					sx={{
						display: 'inline-flex',
						alignItems: 'center',
						gap: '6px',
						p: '5px 10px',
						borderRadius: '8px',
						bgcolor: DESK.chip,
						fontSize: 12,
						color: DESK.fainter,
					}}
				>
					<Box component="span" sx={{ width: 8, height: 8, borderRadius: '50%', bgcolor: DESK.fainter }} />
					<Box component="b">Video Call</Box>
					Coming soon
				</Box>
			</Box>

			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
				{week.map(({ day, name, blocks }) => {
					const dayMinutes = blocks.reduce((sum, b) => sum + (b.end - b.start), 0)
					return (
						<Box
							key={day}
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '14px',
								p: '12px 14px',
								border: `1px solid ${DESK.line}`,
								borderRadius: '10px',
								minHeight: 48,
							}}
						>
							<Box component="span" sx={{ width: 92, flexShrink: 0, fontSize: 13, fontWeight: 800 }}>
								{name}
							</Box>
							<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
								{blocks.length === 0 ? (
									<Box component="span" sx={{ fontSize: 12, color: DESK.faint }}>
										Not available
									</Box>
								) : (
									blocks.map((b, i) => {
										const clash = blocks.some((o) => o !== b && o.start < b.end && b.start < o.end)
										return (
											<Box
												key={`${b.place.key}-${b.start}-${i}`}
												title={`${b.place.name} · ${rangeLabel(b.start, b.end)}${clash ? ' · overlaps another block' : ''}`}
												sx={{
													display: 'inline-flex',
													alignItems: 'center',
													gap: '5px',
													p: '3px 8px',
													borderRadius: '6px',
													bgcolor: `${b.place.colour}1A`,
													color: b.place.colour,
													fontSize: 11,
													fontWeight: 700,
													whiteSpace: 'nowrap',
													outline: clash ? `1.5px solid ${RED}` : 'none',
												}}
											>
												<Box component="b" sx={{ fontWeight: 800 }}>
													{b.place.name}
												</Box>
												{rangeLabel(b.start, b.end)}
											</Box>
										)
									})
								)}
							</Box>
							<Box
								component="span"
								sx={{
									flexShrink: 0,
									fontSize: 12,
									fontWeight: 800,
									color: blocks.length ? DESK.ink : DESK.faint,
								}}
							>
								{blocks.length ? duration(dayMinutes) : 'Day off'}
							</Box>
						</Box>
					)
				})}
			</Box>
		</ProfileCard>
	)
}
