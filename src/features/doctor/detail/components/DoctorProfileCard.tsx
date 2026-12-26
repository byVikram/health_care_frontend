// src/features/doctor/detail/components/DoctorProfileCard.tsx
//
// The top card of the doctor page: photo tile, name + Verified, speciality and experience, qualifications, registration number, languages
// and the facts row. Favourite and share stay as they were. Only data the doctor API returns is shown (no patient count or rating).
import { useEffect, useState } from 'react'
import { Box, Snackbar, Tooltip } from '@mui/material'
import FavoriteBorderIcon from '@mui/icons-material/FavoriteBorder'
import FavoriteIcon from '@mui/icons-material/Favorite'
import ShareIcon from '@mui/icons-material/Share'
import InstagramIcon from '@mui/icons-material/Instagram'
import FacebookIcon from '@mui/icons-material/Facebook'
import TwitterIcon from '@mui/icons-material/Twitter'
import { toast } from 'react-toastify'
import AvatarTile from '../../../../components/common/Avatar/AvatarTile'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import { useAuth } from '../../../../hooks/useAuth'
import { DESK, DESK_ICONS } from '../../../../styles/deskTokens'
import type { DoctorDetailData } from '../../../../types/doctor-detail'
import { buildS3Url } from '../../../../utils/s3'
import { formatINR } from '../../../../utils/Utils'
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
	border: 0,
	borderRadius: '8px',
	bgcolor: 'transparent',
	p: 0,
	color: DESK.muted,
	display: 'flex',
	alignItems: 'center',
	justifyContent: 'center',
	cursor: 'pointer',
	'&:hover': { color: DESK.primary },
} as const

const SOCIALS = [
	{ key: 'instagram', label: 'Instagram', base: 'https://instagram.com/', Icon: InstagramIcon },
	{ key: 'facebook', label: 'Facebook', base: 'https://facebook.com/', Icon: FacebookIcon },
	{ key: 'twitter', label: 'Twitter', base: 'https://twitter.com/', Icon: TwitterIcon },
] as const

/** What the doctor typed becomes a link: a full address is kept, a bare handle ("@name") is added to the site's address. */
const socialUrl = (value: string, base: string) => {
	const v = value.trim()
	if (!v) return ''
	if (/^https?:\/\//i.test(v)) return v
	if (/^(www\.)?[\w-]+\.[a-z]{2,}\//i.test(v)) return `https://${v}`
	return `${base}${v.replace(/^@/, '')}`
}

function Stat({ label, value }: { label: string; value: string }) {
	return (
		<Box
			sx={{
				minWidth: 0,
				p: '8px 12px',
				borderRadius: '12px',
				bgcolor: DESK.page,
				display: 'flex',
				flexDirection: 'column',
				gap: '4px',
			}}
		>
			<Box component="span" sx={{ fontSize: 11.5, color: DESK.muted }}>
				{label}
			</Box>
			<Box component="b" sx={{ fontSize: 15 }}>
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
	// Fees of the primary clinic (the same ones the mobile profile shows)
	const primary = doctor.hospitals.find((h) => h.is_primary) ?? doctor.hospitals[0]
	const clinicFee = Number(primary?.offline_consultation_fee) || 0
	const videoFee = Number(primary?.video_consultation_fee) || 0
	const handles = doctor.details.social_media_handles ?? {}
	const socials = SOCIALS.map((x) => ({ ...x, url: socialUrl(handles[x.key] ?? '', x.base) })).filter((x) => x.url)
	const feeText = (fee: number) => (fee > 0 ? formatINR(fee).replace(/\.00$/, '') : '—')

	return (
		<>
				<Box
					component="section"
					sx={{
						...BOOKING_CARD,
						borderRadius: '12px',
						p: '14px',
						display: 'flex',
						flexDirection: 'column',
						gap: '12px',
					}}
				>
					<Box sx={{ display: 'flex', flexDirection: { xs: 'column', sm: 'row' }, gap: '16px' }}>
						<AvatarTile
							src={avatar}
							alt={doctor.name}
							initials={initialsOf(doctor.name)}
							size={104}
							radius={12}
							bg={DESK.lilacSoft}
							ink={DESK.lilac}
						/>
						<Box sx={{ flexGrow: 1, minWidth: 0, display: 'flex', flexDirection: 'column', gap: '4px' }}>
							<Box sx={{ display: 'flex', alignItems: 'center', gap: '8px', flexWrap: 'wrap' }}>
								<Box
									component="h1"
									sx={{
										m: 0,
										fontSize: 22,
										lineHeight: '28px',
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
											height: 22,
											px: '8px',
											borderRadius: '9999px',
											bgcolor: DESK.successSoft,
											color: DESK.success,
											fontSize: 11.5,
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
							<Box component="span" sx={{ fontSize: 14, fontWeight: 800 }}>
								{speciality} · {experience} yrs experience
							</Box>
							{qualification ? (
								<Box component="span" sx={{ fontSize: 12.5, color: DESK.muted }}>
									{qualification}
								</Box>
							) : null}
							{registration || socials.length ? (
								<Box
									sx={{
										display: 'flex',
										alignItems: 'center',
										flexWrap: 'wrap',
										gap: '8px',
										fontSize: 12,
										color: DESK.faint,
									}}
								>
									{registration ? <Box component="span">Reg. no. {registration}</Box> : null}
									{registration && socials.length ? (
										<Box
											component="span"
											aria-hidden
											sx={{ width: '1px', height: 16, bgcolor: DESK.lineStrong }}
										/>
									) : null}
									{socials.length ? (
										<Box sx={{ display: 'flex', gap: '4px' }}>
											{socials.map(({ key, label, url, Icon }) => (
												<Tooltip key={key} title={label}>
													<Box
														component="a"
														href={url}
														target="_blank"
														rel="noopener noreferrer"
														aria-label={`${label} profile`}
														onClick={(e: React.MouseEvent) => e.stopPropagation()}
														sx={{
															...iconButtonSx,
															width: 24,
															height: 24,
															textDecoration: 'none',
														}}
													>
														<Icon sx={{ fontSize: 18 }} />
													</Box>
												</Tooltip>
											))}
										</Box>
									) : null}
								</Box>
							) : null}
							{offersClinic || offersVideo || languages.length ? (
								<Box sx={{ mt: '2px', display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
									{offersClinic ? (
										<Box
											component="span"
											sx={{
												height: 22,
												px: '8px',
												borderRadius: '9999px',
												bgcolor: DESK.primarySoft,
												color: DESK.primary,
												fontSize: 11,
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
												height: 22,
												px: '8px',
												borderRadius: '9999px',
												bgcolor: DESK.infoSoft,
												color: DESK.info,
												fontSize: 11,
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
												height: 22,
												px: '8px',
												borderRadius: '9999px',
												border: `1px solid ${DESK.lineStrong}`,
												fontSize: 11,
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
					<Box
						sx={{
							display: 'grid',
							gridTemplateColumns: { xs: 'repeat(2, 1fr)', md: 'repeat(4, 1fr)' },
							gap: '10px',
						}}
					>
						<Stat label="Experience" value={`${experience} yrs`} />
						<Stat label="Clinics" value={String(doctor.hospitals.length)} />
						<Stat label="Clinic visit" value={feeText(clinicFee)} />
						<Stat label="Video call" value={feeText(videoFee)} />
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
