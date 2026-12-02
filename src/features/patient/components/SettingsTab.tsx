// src/features/patient/profile/components/PatientSettingTab.tsx

import { useState } from 'react'
import { Box, Typography } from '@mui/material'


import { useNavigate } from 'react-router-dom'

import { toast } from 'react-toastify'
import 'react-toastify/dist/ReactToastify.css'
import AppSwitch from '../../../components/common/Switch/AppSwitch'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import DeskIcon from '../../../components/common/Icon/DeskIcon'
import ProfileCard, { ProfileGrid } from '../../../components/common/ProfileShell/ProfileCard'
import { PROFILE_ICONS } from '../../../components/common/ProfileShell/profileIcons'
import { DESK } from '../../../styles/deskTokens'

export default function PatientSettingTab() {
	const [openDialog, setOpenDialog] = useState(false)

	const navigate = useNavigate()

	// Notification toggles
	const [notifyAppointmentReminder, setNotifyAppointmentReminder] = useState(true)

	const [notifyDoctorUpdates, setNotifyDoctorUpdates] = useState(false)

	const [notifyOffers, setNotifyOffers] = useState(true)

	const handleDeleteClick = () => setOpenDialog(true)

	const handleCancel = () => setOpenDialog(false)

	const handleConfirmDelete = () => {
		toast.success('Account deleted successfully')

		setOpenDialog(false)

		navigate('/login')
	}

	const infoRows = [
		{
			icon: PROFILE_ICONS.help,
			label: 'About Whisper ai',
		},

		{
			icon: PROFILE_ICONS.heart,
			label: 'Rate us on app store',
		},

		{
			icon: PROFILE_ICONS.ext,
			label: 'Share the app with family & friends',
		},
	]

	const notifRows = [
		{
			label: 'Get reminders for upcoming appointments',
			value: notifyAppointmentReminder,
			setter: setNotifyAppointmentReminder,
		},

		{
			label: 'Get notified when appointment status changes',
			value: notifyDoctorUpdates,
			setter: setNotifyDoctorUpdates,
		},

		{
			label: 'Receive health tips and wellness update',
			value: notifyOffers,
			setter: setNotifyOffers,
		},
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
				okLabel="Yes, Delete"
				danger
				width={400}
				onClose={handleCancel}
				onOk={handleConfirmDelete}
			/>
		</>
	)
}