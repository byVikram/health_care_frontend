// src/features/doctor/detail/components/DoctorDetailInfo.tsx
//
// The information column of a doctor's page: the profile card (photo, hospitals, distance, availability, experience), About,
// Professional Details, Achievements and Location. The patient's booking page shows it beside the booking panel; the doctor's
// Favourite doctors screen shows it on its own.
import { useState } from 'react'
import { Box, Typography } from '@mui/material'
import PlaceOutlinedIcon from '@mui/icons-material/PlaceOutlined'
import DoctorProfileCard from './DoctorProfileCard'
import { EducationCard, ServicesCard } from './ProfessionalDetailsSection'
import AchievementCard, { type AchievementCardData } from '../../../../components/common/Card/AchievementCard'
import HorizontalCardCarousel from '../../../../components/common/Carousel/HorizontalCardCarousel'
import AchievementDetailsModal from '../../../../components/common/Modal/AchievementDetailsModal'
import { customCardStyle } from '../../../../styles/commonStyles'
import type { DoctorDetailData } from '../../../../types/doctor-detail'

interface DoctorDetailInfoProps {
	doctor: DoctorDetailData
	/** The hospital the profile card and the location show (the primary one when none is given). */
	selectedHospitalId?: string
	/** Show the Achievements card even when the doctor has none (with a short note). */
	alwaysShowAchievements?: boolean
	/** Show the Location card (the hospital and its map). On by default. */
	showLocation?: boolean
}

export default function DoctorDetailInfo({
	doctor,
	selectedHospitalId = '',
	alwaysShowAchievements = false,
	showLocation = true,
}: DoctorDetailInfoProps) {
	const [showFullAbout, setShowFullAbout] = useState(false)
	const [selectedAchievement, setSelectedAchievement] = useState<AchievementCardData | null>(null)
	const [detailsModalOpen, setDetailsModalOpen] = useState(false)

	const primaryHospital =
		doctor.hospitals.find((h) => h.is_primary) || (doctor.hospitals.length ? doctor.hospitals[0] : null)
	const hospitalId = selectedHospitalId || primaryHospital?.hospital.id || ''
	const selectedHospitalEntry = doctor.hospitals.find((h) => h.hospital.id === hospitalId) || primaryHospital

	const aboutText = (() => {
		const about = doctor.details?.about
		if (!about) return 'No description available.'
		if (showFullAbout) return about
		return about.length > 120 ? `${about.slice(0, 120)}...` : about
	})()

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
			<DoctorProfileCard doctor={doctor} />
			<Box sx={{ ...customCardStyle, p: 3 }}>
				<Typography variant="h5" sx={{ mb: 1.5 }}>
					About
				</Typography>
				<Typography variant="body2">
					{aboutText}
					<Typography
						component="span"
						onClick={() => setShowFullAbout(!showFullAbout)}
						sx={{
							color: 'primary.main',
							fontWeight: 600,
							cursor: 'pointer',
							ml: 0.5,
							fontSize: '14px',
						}}
					>
						{showFullAbout ? 'Show less' : 'Read more'}
					</Typography>
				</Typography>
			</Box>
			<ServicesCard doctor={doctor} />
			<EducationCard doctor={doctor} />
			{(alwaysShowAchievements || (doctor.achievements && doctor.achievements.length > 0)) && (
				<Box sx={{ ...customCardStyle, p: 3 }}>
					<Typography variant="h5" sx={{ mb: 2 }}>
						Achievements
					</Typography>
					{!doctor.achievements || doctor.achievements.length === 0 ? (
						<Typography variant="body2" sx={{ color: 'text.secondary' }}>
							No achievements added yet.
						</Typography>
					) : (
						<HorizontalCardCarousel gap={2} ariaLabel="doctor-achievements">
							{doctor.achievements.map((achievement) => (
								<AchievementCard
									key={achievement.id}
									achievement={achievement}
									onClick={(ach) => {
										setSelectedAchievement(ach)
										setDetailsModalOpen(true)
									}}
								/>
							))}
						</HorizontalCardCarousel>
					)}
				</Box>
			)}

			{/* Location */}
			{showLocation && (
				<Box sx={{ ...customCardStyle, p: 3 }}>
					<Typography variant="h5" sx={{ mb: 2 }}>
						Location
					</Typography>
					{selectedHospitalEntry?.hospital ? (
						<Box sx={{ display: 'flex', flexDirection: 'column', gap: 2 }}>
							<Box sx={{ display: 'flex', gap: 1.5, alignItems: 'flex-start' }}>
								<Box
									sx={{
										bgcolor: 'rgba(43,111,113,0.08)',
										color: 'primary.main',
										p: 1,
										borderRadius: '8px',
										display: 'flex',
										alignItems: 'center',
										justifyContent: 'center',
										flexShrink: 0,
									}}
								>
									<PlaceOutlinedIcon sx={{ fontSize: 22 }} />
								</Box>
								<Box>
									<Typography
										variant="subtitle1"
										sx={{ fontWeight: 600, color: 'text.primary', mb: 0.5 }}
									>
										{selectedHospitalEntry.hospital.name}
									</Typography>
									<Typography variant="body2" sx={{ color: 'text.secondary', lineHeight: 1.6 }}>
										{selectedHospitalEntry.hospital.address || 'No address details available.'}
									</Typography>
								</Box>
							</Box>

							{/* Embedded map */}
							<Box
								sx={{
									width: '100%',
									height: 250,
									borderRadius: '12px',
									overflow: 'hidden',
									border: '1px solid',
									borderColor: 'divider',
									bgcolor: 'action.hover',
								}}
							>
								<iframe
									title={`Map of ${selectedHospitalEntry.hospital.name}`}
									width="100%"
									height="100%"
									style={{ border: 0 }}
									src={
										selectedHospitalEntry.hospital.latitude &&
										selectedHospitalEntry.hospital.longitude
											? `https://maps.google.com/maps?q=${selectedHospitalEntry.hospital.latitude},${selectedHospitalEntry.hospital.longitude}&z=15&output=embed`
											: `https://maps.google.com/maps?q=${encodeURIComponent(
													selectedHospitalEntry.hospital.address ||
														selectedHospitalEntry.hospital.name
												)}&z=15&output=embed`
									}
									allowFullScreen
									loading="lazy"
								/>
							</Box>
						</Box>
					) : (
						<Typography variant="body2" sx={{ color: 'text.secondary', fontStyle: 'italic' }}>
							No location details available. Please select a hospital.
						</Typography>
					)}
				</Box>
			)}

			<AchievementDetailsModal
				open={detailsModalOpen}
				onClose={() => setDetailsModalOpen(false)}
				achievement={selectedAchievement}
			/>
		</Box>
	)
}
