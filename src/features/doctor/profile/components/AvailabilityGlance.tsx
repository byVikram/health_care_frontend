// src/features/doctor/profile/components/AvailabilityGlance.tsx
//
// "Your week at a glance": one row per weekday with the doctor's blocks of every clinic on a shared time axis, so clashes show at once.
// The chosen clinic is drawn solid, the others lighter.
import { Box } from '@mui/material'
import ProfileCard from '../../../../components/common/ProfileShell/ProfileCard'
import { DESK } from '../../../../styles/deskTokens'
import type { DoctorHospitalHours } from '../../../../types/doctor-profile'

/** The axis: 7 AM to 9 PM. */
const AXIS_START = 7 * 60
const AXIS_END = 21 * 60
const SPAN = AXIS_END - AXIS_START
const TICKS = ['7 AM', '9 AM', '11 AM', '1 PM', '3 PM', '5 PM', '7 PM', '9 PM']
const DAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']
/** A colour per clinic, in the order the clinics are listed. */
const CLINIC_COLOURS = [DESK.primary, DESK.info, DESK.lilac, DESK.warning, '#A0306B']

const toMinutes = (time: string) => {
	const [h, m] = time.split(':')
	return Number(h) * 60 + Number(m ?? 0)
}

const clock = (minutes: number) => {
	const h = Math.floor(minutes / 60)
	const m = minutes % 60
	return `${h % 12 === 0 ? 12 : h % 12}:${String(m).padStart(2, '0')} ${h >= 12 ? 'PM' : 'AM'}`
}

interface AvailabilityGlanceProps {
	clinics: { id: string; name: string; hours?: DoctorHospitalHours }[]
	selectedId: string
}

export default function AvailabilityGlance({ clinics, selectedId }: AvailabilityGlanceProps) {
	const coloured = clinics.map((c, i) => ({ ...c, colour: CLINIC_COLOURS[i % CLINIC_COLOURS.length] }))

	return (
		<ProfileCard title="Your week at a glance" sub="All places together, so you can spot clashes. 7 AM – 9 PM." span={2}>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
				{DAYS.map((name, day) => (
					<Box key={name} sx={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
						<Box component="span" sx={{ width: 32, fontSize: 12, fontWeight: 800, color: DESK.inkSoft }}>
							{name}
						</Box>
						<Box sx={{ position: 'relative', flex: 1, height: 18, borderRadius: '6px', bgcolor: DESK.lineSoft, overflow: 'hidden' }}>
							{coloured.flatMap((clinic) =>
								Object.values(clinic.hours?.availability?.[day] ?? {}).flatMap((mode) =>
									Object.values(mode.sections)
										.flat()
										.map((block, i) => {
											const start = Math.max(toMinutes(block.start), AXIS_START)
											const end = Math.min(toMinutes(block.end), AXIS_END)
											if (end <= start) return null
											return (
												<Box
													key={`${clinic.id}-${day}-${block.start}-${i}`}
													title={`${clinic.name} · ${clock(toMinutes(block.start))} – ${clock(toMinutes(block.end))}`}
													sx={{
														position: 'absolute',
														top: 0,
														bottom: 0,
														left: `${((start - AXIS_START) / SPAN) * 100}%`,
														width: `${((end - start) / SPAN) * 100}%`,
														bgcolor: clinic.colour,
														opacity: clinic.id === selectedId ? 1 : 0.4,
														borderRadius: '4px',
													}}
												/>
											)
										})
								)
							)}
						</Box>
					</Box>
				))}
				<Box sx={{ display: 'flex', justifyContent: 'space-between', pl: '42px', fontSize: 11, color: DESK.faint }}>
					{TICKS.map((t) => (
						<span key={t}>{t}</span>
					))}
				</Box>
			</Box>
			<Box sx={{ display: 'flex', gap: '16px', flexWrap: 'wrap' }}>
				{coloured.map((c) => (
					<Box key={c.id} sx={{ display: 'inline-flex', alignItems: 'center', gap: '6px', fontSize: 12, color: DESK.inkSoft }}>
						<Box component="span" sx={{ width: 10, height: 10, borderRadius: '3px', bgcolor: c.colour }} />
						{c.name}
					</Box>
				))}
			</Box>
		</ProfileCard>
	)
}
