// src/features/doctor/detail/components/DoctorProfileCard.tsx
//
// The top card of the doctor page: photo tile, name + Verified, speciality and experience, qualifications, registration number, languages
// and the facts row. Favourite and share stay as they were. Only data the doctor API returns is shown (no patient count or rating).
import { useEffect, useState } from 'react'
import { Box, Snackbar, Tooltip } from '@mui/material'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import FavoriteIcon from '@mui/icons-material/Favorite'
import ShareIcon from '@mui/icons-material/Share'
import { toast } from 'react-toastify'
import AvatarTile from '../../../../components/common/Avatar/AvatarTile'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import { useAuth } from '../../../../hooks/useAuth'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import type { DoctorDetailData } from '../../../../types/doctor-detail'
import { buildS3Url } from '../../../../utils/s3'
import { BOOKING_CARD } from '../../../booking/bookingStyles'
import { getPatientFavouriteDoctors, togglePatientFavouriteDoctor } from '../../doctorService'
import { degreesOf } from '../doctorDetailHelpers'

interface DoctorProfileCardProps {
	doctor: DoctorDetailData
}

const initialsOf = (name: string) =>
	name
		.replace(/^dr\.?\s+/i, '')
		.split(/\s+/)
		.slice(0, 2)
		.map((part) => part.charAt(0).toUpperCase())
		.join('')

const iconButtonSx = {
	width: 38,
	height: 38,
	border: `1px solid ${DESK.lineStrong}`,
	borderRadius: '10px',
	bgcolor: DESK.raised,
	color: DESK.muted,
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	cursor: 'pointer',
	'&:hover': { color: DESK.primary, borderColor: DESK.primary },
} as const

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<Box
			sx={{
				minWidth: 140,
				p: '14px 18px',
				borderRadius: '12px',
				bgcolor: DESK.page,
				display: 'flex',
				flexDirection: 'column',
				gap: '2px',
			}}
		>
			<Box component="span" sx={{ fontSize: 13, color: DESK.muted }}>
				{label}
			</Box>
			<Box component="b" sx={{ fontSize: 20 }}>
				{value}
			</Box>
		</Box>
	)
}

export default function DoctorProfileCard({ doctor }: DoctorProfileCardProps) {
	const { role, accessToken } = useAuth()
	const [isFavourited, setIsFavourited] = useState(doctor.is_favourited || false)
	const [snackbarOpen, setSnackbarOpen] = useState(false)

	useEffect(() => {
		// Only look the favourites up when signed in as a patient and the doctor is not already known as one
		if (role !== 'patient' || !accessToken || doctor.is_favourited) return
		let active = true
		const checkFavouriteStatus = async () => {
			try {
				const res = await getPatientFavouriteDoctors()
				if (active && res?.data?.favourite_ids?.includes(doctor.id)) setIsFavourited(true)
			} catch {
				// not signed in, or the list is unavailable: the heart just stays empty
			}
		}
		void checkFavouriteStatus()
		return () => {
			active = false
		}
	}, [doctor.id, doctor.is_favourited, role, accessToken])

	const handleFavourite = async () => {
		const newStatus = !isFavourited
		setIsFavourited(newStatus) // optimistic
		try {
			await togglePatientFavouriteDoctor(doctor.id)
			toast.success(newStatus ? 'Doctor added to favourites.' : 'Doctor removed from favourites.')
		} catch (error) {
			setIsFavourited(!newStatus)
			toast.error('Failed to update favourites')
			console.error('Failed to toggle favourite', error)
		}
	}

	const handleShare = async () => {
		try {
			await navigator.clipboard.writeText(`${window.location.origin}/doctors/${doctor.id}`)
			setSnackbarOpen(true)
		} catch {
			toast.error('Could not copy the link')
		}
	}

	const speciality = doctor.specialities?.[0] || 'General physician'
	const experience = doctor.details.experience_years || 0
	const degrees = degreesOf(doctor)
	const qualification = degrees.length
		? degrees
				.map((d) => (d.specialization ? `${d.degree} (${d.specialization})` : d.degree))
				.filter(Boolean)
				.join(', ')
		: ''
	const languages = doctor.details.languages ?? []
	const registration = doctor.details.registration_number
	const offersClinic = doctor.hospitals.some((h) => Number(h.offline_consultation_fee) > 0)
	const offersVideo = doctor.hospitals.some((h) => Number(h.video_consultation_fee) > 0)
	const avatar = buildS3Url(doctor.details.avatar_s3_key) || undefined

	return (
		<>
			<Box
				component="section"
				sx={{ ...BOOKING_CARD, p: '28px', display: 'flex', flexDirection: 'column', gap: '22px' }}
			>
				<Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: '26px' }}>
					<AvatarTile
						src={avatar}
						alt={doctor.name}
						initials={initialsOf(doctor.name)}
						size={140}
						radius={20}
						bg={DESK.lilacSoft}
						ink={DESK.lilac}
					/>
					<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '8px' }}>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '10px', flexWrap: 'wrap' }}>
							<Box
								component="h1"
								sx={{
									m: 0,
									fontSize: 32,
									lineHeight: '38px',
									fontWeight: 800,
									letterSpacing: '-0.01em',
								}}
							>
								{doctor.name}
							</Box>
							{doctor.is_verified ? (
								<Box
									component="span"
									sx={{
										height: 26,
										px: '10px',
										borderRadius: '9999px',
										bgcolor: DESK.successSoft,
										color: DESK.success,
										fontSize: 13,
										fontWeight: 800,
										display: 'flex',
										alignItems: 'center',
										gap: '4px',
									}}
								>
									<DeskIcon d={DESK_ICONS.check} size={13} strokeWidth={2.8} />
									Verified
								</Box>
							) : null}
							<Box sx={{ ml: 'auto', display: 'flex', gap: '8px' }}>
								{role !== 'doctor' && (
									<Tooltip title={isFavourited ? 'Remove from favourites' : 'Add to favourites'}>
										<Box
											component="button"
											type="button"
											aria-label={isFavourited ? 'Remove from favourites' : 'Add to favourites'}
											onClick={() => void handleFavourite()}
											sx={{ ...iconButtonSx, color: isFavourited ? DESK.danger : DESK.muted }}
										>
											{isFavourited ? (
												<FavoriteIcon sx={{ fontSize: 20 }} />
											) : (
												<FavoriteBorderIcon sx={{ fontSize: 20 }} />
											)}
										</Box>
									</Tooltip>
								)}
								<Tooltip title="Copy profile link">
									<Box
										component="button"
										type="button"
										aria-label="Copy profile link"
										onClick={() => void handleShare()}
										sx={iconButtonSx}
									>
										<ShareIcon sx={{ fontSize: 19 }} />
									</Box>
								</Tooltip>
							</Box>
						</Box>
						<Box component="span" sx={{ fontSize: 17, fontWeight: 800 }}>
							{speciality} · {experience} yrs experience
						</Box>
						{qualification ? (
							<Box component="span" sx={{ fontSize: 14, color: DESK.muted }}>
								{qualification}
							</Box>
						) : null}
						{registration ? (
							<Box component="span" sx={{ fontSize: 13, color: DESK.faint }}>
								Reg. no. {registration}
							</Box>
						) : null}
						{offersClinic || offersVideo || languages.length ? (
							<Box sx={{ mt: '4px', display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
								{offersClinic ? (
									<Box
										component="span"
										sx={{
											height: 26,
											px: '10px',
											borderRadius: '9999px',
											bgcolor: DESK.primarySoft,
											color: DESK.primary,
											fontSize: 12,
											fontWeight: 800,
											display: 'flex',
											alignItems: 'center',
										}}
									>
										Clinic visit
									</Box>
								) : null}
								{offersVideo ? (
									<Box
										component="span"
										sx={{
											height: 26,
											px: '10px',
											borderRadius: '9999px',
											bgcolor: DESK.infoSoft,
											color: DESK.info,
											fontSize: 12,
											fontWeight: 800,
											display: 'flex',
											alignItems: 'center',
										}}
									>
										Video consult
									</Box>
								) : null}
								{languages.length ? (
									<Box
										component="span"
										sx={{
											height: 26,
											px: '10px',
											borderRadius: '9999px',
											border: `1px solid ${DESK.lineStrong}`,
											fontSize: 12,
											fontWeight: 800,
											display: 'flex',
											alignItems: 'center',
										}}
									>
										{languages.join(' · ')}
									</Box>
								) : null}
							</Box>
						) : null}
					</Box>
				</Box>
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '12px' }}>
					<Stat label="Experience" value={`${experience} yrs`} />
					<Stat label="Clinics" value={String(doctor.hospitals.length)} />
				</Box>
			</Box>

			<Snackbar
				open={snackbarOpen}
				autoHideDuration={2000}
				onClose={() => setSnackbarOpen(false)}
				message="Link copied to clipboard!"
				anchorOrigin={{ vertical: 'bottom', horizontal: 'center' }}
			/>
		</>
	)
}
