// src/features/doctor/search/components/DoctorResultCard.tsx
//
// One doctor of the search list, as a wide row: photo tile, name + Verified, speciality and experience, qualifications, clinic and
// distance, languages and the visit types on the left; the consultation fee, the next free times and the booking buttons on the right.
// Everything comes from the search response (GET /api/doctors with include_slots): the fee, languages and clinic from the database, and
// `next_slots`, the doctor's first free times at the clinic shown. A line with no value is left out.
//
// Booking from the card: pressing a time opens the doctor page with that clinic, day and time already chosen (and still changeable);
// there the patient presses "Book appointment", accepts the consent form and goes on to payment. "Book clinic visit" / "Video consult"
// open the same page on that visit type.
import { Box } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import AvatarTile from '../../../../components/common/Avatar/AvatarTile'
import DeskButton from '../../../../components/common/Button/DeskButton'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import SlotPill from '../../../../components/common/DateSlotPicker/SlotPill'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import type { DoctorSearchItem } from '../../../../types/doctor-search'
import { formatINR } from '../../../../utils/Utils'
import { buildS3Url } from '../../../../utils/s3'
import { BOOKING_CARD } from '../../../booking/bookingStyles'
import { slotLong } from '../../detail/doctorDetailHelpers'

interface DoctorResultCardProps {
	doctor: DoctorSearchItem
	/** The consult-type filter: decides which fee is shown first. */
	mode: 'all' | 'clinic' | 'video'
	/** Position in the list: picks the tint behind the photo. */
	index: number
}

const TINTS = [
	{ bg: DESK.lilacSoft, ink: DESK.lilac },
	{ bg: DESK.infoSoft, ink: DESK.info },
	{ bg: '#FDE8DC', ink: DESK.sand },
]

const initialsOf = (name: string) =>
	name
		.replace(/^dr\.?\s+/i, '')
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part.charAt(0).toUpperCase())
		.join('')

const chipSx = (bg: string, fg: string) =>
	({
		height: 24,
		px: '10px',
		borderRadius: '9999px',
		bgcolor: bg,
		color: fg,
		fontSize: 12,
		fontWeight: 800,
		display: 'flex',
		alignItems: 'center',
	}) as const

/** "mbbs" -> "MBBS" (short degree codes are capital letters), "fellowship in diabetology" -> "Fellowship in diabetology". */
const degreeText = (text: string) => {
	const t = text.trim()
	if (/^[a-z.]{2,6}$/i.test(t)) return t.toUpperCase()
	return t.charAt(0).toUpperCase() + t.slice(1)
}

/** "english" -> "English": the data is typed by hand, the cards read the same whatever was typed. */
const titleCase = (text: string) => text.trim().replace(/(^|\s)\S/g, (c) => c.toUpperCase())

/** 'YYYY-MM-DD' as a local date. */
const dateOf = (iso: string) => {
	const [y, m, d] = iso.split('-').map(Number)
	return new Date(y, m - 1, d)
}

export default function DoctorResultCard({ doctor, mode, index }: DoctorResultCardProps) {
	const navigate = useNavigate()

	const speciality = doctor.specialities?.[0] || 'General physician'
	const qualification = (doctor.qualifications ?? []).filter(Boolean).map(degreeText).join(', ')
	const clinic = doctor.hospital?.name || doctor.location || ''
	const avatar = buildS3Url(doctor.avatar_s3_key) || undefined
	const tint = TINTS[index % TINTS.length]
	const languages = (doctor.languages ?? []).filter(Boolean).map(titleCase)

	const clinicFee = Number(doctor.hospital?.offline_consultation_fee) || 0
	const videoFee = Number(doctor.hospital?.video_consultation_fee) || 0
	const fee = mode === 'video' ? videoFee || clinicFee : clinicFee || videoFee

	// The free times the database gave for the clinic shown, and which visit type they are for
	const next = doctor.next_slots && doctor.next_slots.times.length ? doctor.next_slots : null
	const slotVisit: 'clinic' | 'video' | null = next
		? next.appointment_mode === 'video_call'
			? 'video'
			: 'clinic'
		: null
	// a visit type is offered when it has a fee, or when the clinic has free times for it (a fee of 0 can still be booked)
	const modes = doctor.visit_modes ?? []
	const offersClinic = clinicFee > 0 || modes.includes('clinic_visit') || slotVisit === 'clinic'
	const offersVideo = videoFee > 0 || modes.includes('video_call') || slotVisit === 'video'

	const whenText = (() => {
		if (!next) return ''
		const today = new Date()
		const days = Math.round(
			(dateOf(next.date).getTime() - new Date(today.getFullYear(), today.getMonth(), today.getDate()).getTime()) /
				86400000
		)
		if (days <= 0) return 'Available today'
		if (days === 1) return 'Next available tomorrow'
		const d = dateOf(next.date)
		return `Next available ${d.toLocaleDateString('en-GB', { weekday: 'short' })}, ${d.getDate()} ${d.toLocaleDateString('en-GB', { month: 'short' })}`
	})()

	/** Opens the doctor page on a visit type; with a time, that clinic, day and time are chosen there. */
	const open = (visit?: 'clinic' | 'video', time?: string) => {
		const params = new URLSearchParams()
		if (visit) params.set('mode', visit)
		if (doctor.hospital?.id) params.set('hospital', doctor.hospital.id)
		if (next && time) {
			params.set('date', next.date)
			params.set('time', time)
		}
		const query = params.toString()
		navigate(`/doctors/${doctor.id}${query ? `?${query}` : ''}`)
	}

	return (
		<Box
			component="article"
			onClick={() => open()}
			sx={{
				cursor: 'pointer',
				alignItems: { md: 'flex-start' },
				...BOOKING_CARD,
				borderRadius: '12px',
				p: '20px',
				display: 'flex',
				flexDirection: { xs: 'column', md: 'row' },
				gap: '20px',
				transition: 'box-shadow 0.2s',
				'&:hover': { boxShadow: '0 8px 24px #12373E1A' },
			}}
		>
			<Box sx={{ flexShrink: 0 }}>
				<AvatarTile
					src={avatar}
					alt={doctor.name}
					initials={initialsOf(doctor.name)}
					size={140}
					radius={12}
					bg={tint.bg}
					ink={tint.ink}
				/>
			</Box>

			<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '7px' }}>
				<Box sx={{ display: 'flex', alignItems: 'center', flexWrap: 'wrap', gap: '6px 10px' }}>
					<Box
						component="button"
						type="button"
						sx={{
							p: 0,
							border: 0,
							bgcolor: 'transparent',
							color: DESK.ink,
							fontFamily: 'inherit',
							fontSize: 22,
							lineHeight: '28px',
							fontWeight: 800,
							textAlign: 'left',
							cursor: 'pointer',
							'&:hover': { color: DESK.primary },
						}}
					>
						{doctor.name}
					</Box>
					{doctor.is_verified ? (
						<Box
							component="span"
							sx={{
								display: 'flex',
								alignItems: 'center',
								gap: '4px',
								fontSize: 13,
								fontWeight: 800,
								color: DESK.success,
							}}
						>
							<DeskIcon d={DESK_ICONS.check} size={14} strokeWidth={2.6} />
							Verified
						</Box>
					) : null}
				</Box>
				<Box component="span" sx={{ fontSize: 16, lineHeight: '24px', fontWeight: 700 }}>
					{speciality}
					{doctor.experience_years ? ` · ${doctor.experience_years} yrs experience` : ''}
				</Box>
				{qualification ? (
					<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
						{qualification}
					</Box>
				) : null}
				{clinic ? (
					<Box
						component="span"
						sx={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 14, color: DESK.inkSoft }}
					>
						<Box component="span" sx={{ display: 'flex', color: DESK.primary }}>
							<DeskIcon d={DESK_ICONS.clinic} size={16} />
						</Box>
						<span>
							{clinic}
							{doctor.distance !== undefined && doctor.distance !== null ? (
								<>
									{' · '}
									<b>{doctor.distance} km</b>
								</>
							) : null}
						</span>
					</Box>
				) : null}
				{languages.length ? (
					<Box
						component="span"
						sx={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: 14, color: DESK.inkSoft }}
					>
						<Box component="span" sx={{ display: 'flex', color: DESK.primary }}>
							<DeskIcon d={DESK_ICONS.globe} size={16} />
						</Box>
						{languages.join(', ')}
					</Box>
				) : null}
				{offersClinic || offersVideo ? (
					<Box sx={{ mt: '4px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
						{offersClinic ? (
							<Box component="span" sx={chipSx(DESK.primarySoft, DESK.primary)}>
								Clinic visit
							</Box>
						) : null}
						{offersVideo ? (
							<Box component="span" sx={chipSx(DESK.infoSoft, DESK.info)}>
								Video consult
							</Box>
						) : null}
					</Box>
				) : null}
			</Box>

			<Box
				sx={{
					flexShrink: 0,
					alignSelf: 'stretch',
					width: { xs: '100%', md: 360 },
					boxSizing: 'border-box',
					display: 'flex',
					flexDirection: 'column',
					gap: '7px',
					pl: { md: '20px' },
					borderLeft: { md: `1px dashed ${DESK.lineStrong}` },
				}}
			>
				{offersClinic || offersVideo ? (
					<Box
						sx={{
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'space-between',
							minHeight: 28,
							mt: '-2px',
						}}
					>
						<Box component="span" sx={{ fontSize: 14, lineHeight: '28px', color: DESK.muted }}>
							Consultation fee
						</Box>
						<Box component="b" sx={{ fontSize: 24, lineHeight: '28px' }}>
							{formatINR(fee).replace(/\.00$/, '')}
						</Box>
					</Box>
				) : null}
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
					{whenText ? (
						<Box
							component="span"
							sx={{
								fontSize: 14,
								lineHeight: '24px',
								fontWeight: 800,
								color: whenText === 'Available today' ? DESK.success : DESK.warning,
							}}
						>
							{whenText}
						</Box>
					) : null}
					{next ? (
						<Box
							role="group"
							aria-label="Free times"
							onClick={(e) => e.stopPropagation()}
							sx={{ display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: '8px' }}
						>
							{next.times.map((time) => (
								<SlotPill
									key={time}
									label={slotLong(time)}
									onClick={() => open(slotVisit ?? 'clinic', time)}
								/>
							))}
						</Box>
					) : null}
					{!next ? (
						<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
							No free times in the next two weeks
						</Box>
					) : null}
				</Box>
				<Box
					onClick={(e) => e.stopPropagation()}
					sx={{ mt: 'auto', display: 'flex', flexDirection: 'column', gap: '8px', cursor: 'default' }}
				>
					{offersClinic || !offersVideo ? (
						<DeskButton
							label={offersClinic ? 'Book clinic visit' : 'Book appointment'}
							kind="primary"
							size="sm"
							onClick={() => open(offersClinic ? 'clinic' : undefined)}
						/>
					) : null}
					{offersVideo ? (
						<DeskButton
							label="Video consult"
							kind="secondary"
							size="sm"
							icon={DESK_ICONS.video}
							disabled
							onClick={() => open('video')}
						/>
					) : null}
				</Box>
			</Box>
		</Box>
	)
}
