// src/features/doctor/profile/components/DoctorSettingTab.tsx
import { useState } from 'react'
import { Box, Typography } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import ApiService from '../../../../services/apiService'
import { API_ENDPOINTS } from '../../../../constants/apiUrls'
import { clearAuth } from '../../../../hooks/useAuth'
import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import AppSwitch from '../../../../components/common/Switch/AppSwitch'
import DeskDialog from '../../../../components/common/Modal/DeskDialog'
import DeskIcon from '../../../../components/common/Icon/DeskIcon'
import ProfileCard, { ProfileGrid } from '../../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../../components/common/ProfileShell/profileIcons'
import { DESK } from '../../../../styles/deskTokens'

export default function DoctorSettingTab() {
	const [openDialog, setOpenDialog] = useState(false)
	const [isDeleting, setIsDeleting] = useState(false)
	const navigate = useNavigate()

	// Notification toggles
	const [notifyCancellation, setNotifyCancellation] = useState(true)
	const [notifyReferral, setNotifyReferral] = useState(false)
	const [notifyBooking, setNotifyBooking] = useState(true)

	const handleDeleteClick = () => setOpenDialog(true)
	const handleCancel = () => setOpenDialog(false)

	const handleConfirmDelete = async () => {
		setIsDeleting(true)
		try {
			await ApiService.delete(API_ENDPOINTS.DOCTOR_PROFILE.DELETE_ACCOUNT)
			toast.success('Account deleted successfully')
			setOpenDialog(false)
			clearAuth()
			setTimeout(() => {
				navigate('/login', { replace: true })
			}, 1000)
		} catch (err) {
			console.error('Failed to deactivate the account:', err)
			toast.error('Failed to deactivate account. Please try again.')
		} finally {
			setIsDeleting(false)
		}
	}

	const infoRows = [
		{ icon: PROFILE_ICONS.help, label: 'About Whisper ai' },
		{ icon: PROFILE_ICONS.heart, label: 'Rate us on app store' },
		{
			icon: PROFILE_ICONS.ext,
			label: 'Share the app with family & friends',
		},
	]

	const notifRows = [
		{
			label: 'Get notifications when the patient cancels the appointment',
			value: notifyCancellation,
			setter: setNotifyCancellation,
		},
		{ label: 'Get notification when other doctors refer you', value: notifyReferral, setter: setNotifyReferral },
		{ label: 'Get notification when patient books an appointment', value: notifyBooking, setter: setNotifyBooking },
	]

	return (
		<>
			<ProfileGrid>
				<ProfileCard title="Notifications" sub="Choose what you want to be told about." span={1}>
					<Box sx={{ display: 'flex', flexDirection: 'column' }}>
						{notifRows.map((row, i) => (
							<Box
								key={row.label}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '16px',
									py: '12px',
									borderTop: i === 0 ? 'none' : `1px solid ${DESK.lineSoft}`,
								}}
							>
								<Typography sx={{ fontSize: 14, fontWeight: 600, flex: 1 }}>{row.label}</Typography>
								<AppSwitch checked={row.value} onChange={(e) => row.setter(e.target.checked)} />
							</Box>
						))}
					</Box>
				</ProfileCard>

				<ProfileCard title="Privacy & help" span={1}>
					<Box sx={{ display: 'flex', flexDirection: 'column' }}>
						{infoRows.map((row, i) => (
							<Box
								key={row.label}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '12px',
									py: '12px',
									cursor: 'pointer',
									borderTop: i === 0 ? 'none' : `1px solid ${DESK.lineSoft}`,
								}}
							>
								<Box sx={{ color: DESK.primary, display: 'flex' }}>
									<DeskIcon d={row.icon} size={18} />
								</Box>
								<Typography sx={{ fontSize: 14, fontWeight: 600, flex: 1 }}>{row.label}</Typography>
								<Box sx={{ color: DESK.muted, display: 'flex' }}>
									<DeskIcon d={PROFILE_ICONS.chevR} size={16} />
								</Box>
							</Box>
						))}
					</Box>
				</ProfileCard>

				<ProfileCard title="Account" span={2}>
					<Box
						component="button"
						type="button"
						onClick={handleDeleteClick}
						sx={{
							display: 'flex',
							alignItems: 'center',
							gap: '12px',
							width: '100%',
							p: 0,
							bgcolor: 'transparent',
							border: 'none',
							fontFamily: 'inherit',
							textAlign: 'left',
							cursor: 'pointer',
							color: DESK.danger,
						}}
					>
						<DeskIcon d={PROFILE_ICONS.trash} size={18} />
						<Typography sx={{ fontSize: 14, fontWeight: 700, flex: 1, color: 'inherit' }}>Deactivate the Account</Typography>
						<DeskIcon d={PROFILE_ICONS.chevR} size={16} />
					</Box>
				</ProfileCard>
			</ProfileGrid>

			{/* ── Confirmation Dialog ── */}
			<DeskDialog
				open={openDialog}
				title="Are you sure?"
				body="You want to delete your account"
				okLabel={isDeleting ? 'Deleting...' : 'Yes, Delete'}
				busy={isDeleting}
				danger
				width={400}
				onClose={handleCancel}
				onOk={handleConfirmDelete}
			/>
		</>
	)
}
