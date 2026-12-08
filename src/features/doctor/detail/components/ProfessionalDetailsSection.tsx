// src/features/doctor/detail/components/ProfessionalDetailsSection.tsx
//
// The doctor page's "Treats" (treatments and areas of expertise as chips) and "Education" cards. Both show only what the doctor entered;
// a card with nothing to show is left out by the page.
import { Box } from '@mui/material'
import { DESK } from '../../../../styles/deskTokens'
import type { DoctorDetailData } from '../../../../types/doctor-detail'
import { BOOKING_CARD, BOOKING_H2 } from '../../../booking/bookingStyles'
import { degreesOf, servicesOf } from '../doctorDetailHelpers'

const cardSx = { ...BOOKING_CARD, borderRadius: '12px', p: '26px', display: 'flex', flexDirection: 'column', gap: '16px' } as const

const chipSx = {
	height: 38,
	px: '16px',
	borderRadius: '9999px',
	border: `1px solid ${DESK.lineStrong}`,
	bgcolor: DESK.chip,
	fontSize: 14,
	fontWeight: 600,
	display: 'flex',
	alignItems: 'center',
} as const

export function ServicesCard({ doctor }: { doctor: DoctorDetailData }) {
	const services = servicesOf(doctor)
	if (services.length === 0) return null
	return (
		<Box component="section" sx={cardSx}>
			<Box component="h2" sx={BOOKING_H2}>
				Treats
			</Box>
			<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '10px' }}>
				{services.map((label) => (
					<Box key={label} component="span" sx={chipSx}>
						{label}
					</Box>
				))}
			</Box>
		</Box>
	)
}

export function EducationCard({ doctor }: { doctor: DoctorDetailData }) {
	const degrees = degreesOf(doctor)
	if (degrees.length === 0) return null
	return (
		<Box component="section" sx={cardSx}>
			<Box component="h2" sx={BOOKING_H2}>
				Education &amp; training
			</Box>
			<Box
				component="ul"
				sx={{ m: 0, p: 0, listStyle: 'none', display: 'flex', flexDirection: 'column', gap: '16px' }}
			>
				{degrees.map((deg, idx) => (
					<Box key={idx} component="li" sx={{ display: 'flex', gap: '12px' }}>
						<Box
							component="span"
							sx={{
								mt: '8px',
								width: 8,
								height: 8,
								borderRadius: '9999px',
								bgcolor: DESK.mint,
								flexShrink: 0,
							}}
						/>
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: '2px' }}>
							<Box component="b" sx={{ fontSize: 16 }}>
								{deg.degree}
								{deg.specialization ? `, ${deg.specialization}` : ''}
							</Box>
							{deg.college || deg.year_of_passing ? (
								<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
									{[deg.college, deg.year_of_passing].filter(Boolean).join(' · ')}
								</Box>
							) : null}
						</Box>
					</Box>
				))}
			</Box>
		</Box>
	)
}
