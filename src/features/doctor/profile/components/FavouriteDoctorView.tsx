// src/features/doctor/profile/components/FavouriteDoctorView.tsx
//
// A saved doctor opened from the Favourite doctors list: the information column of the patient's booking page (profile card, About,
// Professional Details, Achievements, Location) without the booking panel, with a way back to the list.
import { useEffect, useState } from 'react'
import { Box } from '@mui/material'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import ProfileCard from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../../components/common/ProfileShell/profileIcons'
import { ProfileCardsSkeleton } from '../../../../components/common/ProfileShell/ProfileSkeleton'
import DeskButton from '../../../../components/common/Button/DeskButton'
import { DESK } from '../../../../styles/deskTokens'
import type { DoctorDetailData } from '../../../../types/doctor-detail'
import DoctorDetailInfo from '../../detail/components/DoctorDetailInfo'
import { loadDoctorDetail } from '../../detail/loadDoctorDetail'

interface FavouriteDoctorViewProps {
	doctorId: string
	onBack: () => void
}

export default function FavouriteDoctorView({ doctorId, onBack }: FavouriteDoctorViewProps) {
	const [doctor, setDoctor] = useState<DoctorDetailData | null>(null)
	const [loading, setLoading] = useState(true)
	const [error, setError] = useState<string | null>(null)

	useEffect(() => {
		let active = true
		const controller = new AbortController()
		const load = async () => {
			try {
				const res = await loadDoctorDetail(doctorId, controller.signal, { askForPosition: false })
				if (active) setDoctor(res.data)
			} catch (err) {
				console.error(err)
				if (active) setError('Failed to fetch doctor details')
			} finally {
				if (active) setLoading(false)
			}
		}
		void load()
		return () => {
			active = false
			controller.abort()
		}
	}, [doctorId])

	return (
		<Box sx={{ gridColumn: '1 / -1', minWidth: 0, display: 'flex', flexDirection: 'column', gap: '18px' }}>
			<Box
				component="button"
				type="button"
				onClick={onBack}
				sx={{
					alignSelf: 'flex-start',
					display: 'inline-flex',
					alignItems: 'center',
					gap: '4px',
					p: 0,
					border: 0,
					bgcolor: 'transparent',
					fontFamily: 'inherit',
					fontSize: 13,
					fontWeight: 700,
					color: DESK.primary,
					cursor: 'pointer',
				}}
			>
				<DeskIcon d={PROFILE_ICONS.chevL} size={14} strokeWidth={2.4} />
				Back to favourites
			</Box>

			{loading ? (
				<ProfileCardsSkeleton cards={3} />
			) : error || !doctor ? (
				<ProfileCard>
					<Box sx={{ color: DESK.danger, fontSize: 14 }}>{error ?? 'Failed to fetch doctor details'}</Box>
					<Box>
						<DeskButton label="Back to favourites" kind="secondary" fullWidth={false} onClick={onBack} />
					</Box>
				</ProfileCard>
			) : (
				<DoctorDetailInfo doctor={doctor} alwaysShowAchievements showLocation={false} />
			)}
		</Box>
	)
}
