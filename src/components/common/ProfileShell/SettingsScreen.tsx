// src/components/common/ProfileShell/SettingsScreen.tsx
//
// The Settings screen of a patient, a doctor and an ICU care partner, the same groups and wording as the app's Settings screen: Notifications (a switch
// per kind of message), Preferences (the app language), Privacy & help and "Delete account" (asks first; the account is soft-deleted
// and every session is logged out). The notification switches and the language are not saved yet, as in the app, except the ICU
// care partner's "Bed update reminders".
import { useEffect, useState } from 'react'
import { Box } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import { toast } from 'react-toastify'
import AppSwitch from '../Switch/AppSwitch'
import AppSelect from '../Select/AppSelect'
import DeskDialog from '../Modal/DeskDialog'
import DeskIcon from '../Icon/DeskIcon'
import ProfileCard, { ProfileGrid, Notice } from './ProfileCard'
import { PROFILE_ICONS } from './profileIcons'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { ROUTES } from '../../../constants/routes'
import { clearAuth } from '../../../hooks/useAuth'
import { deleteMyAccount } from '../../../features/auth/authService'
import { fetchMyIcuHospital, icuErrorMessage, saveIcuBedReminders } from '../../../services/icuService'
import { LANGUAGE_CHOICES, SETTINGS_CONFIG } from '../../../features/account/settingsConfig'

export default function SettingsScreen({ role }: { role: 'patient' | 'doctor' | 'icu' }) {
	const config = SETTINGS_CONFIG[role]
	const navigate = useNavigate()
	const [toggles, setToggles] = useState<Record<string, boolean>>(() =>
		Object.fromEntries(config.toggles.map((t) => [t.key, t.defaultOn]))
	)
	const [language, setLanguage] = useState(LANGUAGE_CHOICES[0])
	const [confirmDelete, setConfirmDelete] = useState(false)
	const [deleting, setDeleting] = useState(false)

	const isIcu = role === 'icu'
	// the saved value of the bed reminder switch: the switch is disabled until it is known
	const [remindersReady, setRemindersReady] = useState(false)
	const [savingReminders, setSavingReminders] = useState(false)

	useEffect(() => {
		if (!isIcu) return
		let active = true
		const load = async () => {
			try {
				const hospital = await fetchMyIcuHospital()
				if (!active) return
				setToggles((cur) => ({ ...cur, reminders: hospital.bed_reminders_enabled }))
				setRemindersReady(true)
			} catch (err) {
				if (active) toast.error(icuErrorMessage(err, "Couldn't load your reminder setting"))
			}
		}
		void load()
		return () => {
			active = false
		}
	}, [isIcu])

	const handleToggle = async (key: string, value: boolean) => {
		setToggles((cur) => ({ ...cur, [key]: value }))
		if (!isIcu || key !== 'reminders') return
		setSavingReminders(true)
		try {
			await saveIcuBedReminders(value)
		} catch (err) {
			setToggles((cur) => ({ ...cur, reminders: !value }))
			toast.error(icuErrorMessage(err, "Couldn't save your reminder setting"))
		} finally {
			setSavingReminders(false)
		}
	}

	const handleDelete = async () => {
		setDeleting(true)
		try {
			await deleteMyAccount()
			toast.success('Your account has been deleted')
			setConfirmDelete(false)
			clearAuth()
			navigate(ROUTES.AUTH.LOGIN, { replace: true })
		} catch (err) {
			console.error('Failed to delete the account:', err)
			toast.error("Couldn't delete your account. Please try again.")
		} finally {
			setDeleting(false)
		}
	}

	const comingSoon = () => toast.info('Coming soon')

	const helpRows = [
		{
			icon: PROFILE_ICONS.lock,
			title: 'Privacy & data sharing',
			subtitle: config.privacySubtitle,
			onClick: comingSoon,
		},
		{
			icon: PROFILE_ICONS.help,
			title: 'Help & support',
			subtitle: 'FAQs, chat with Karolahealth',
			onClick: comingSoon,
		},
		{
			icon: PROFILE_ICONS.file,
			title: 'Terms & privacy policy',
			subtitle: 'Read our policies',
			onClick: () => navigate(ROUTES.PUBLIC.TERMS),
		},
	]

	return (
		<>
			<ProfileGrid>
				<Box sx={{ gridColumn: 'span 2' }}>
					<Notice>
						<Box component="b" sx={{ display: 'block', fontSize: 14 }}>
							{isIcu
								? 'More settings are coming soon'
								: 'Notification and language settings are coming soon'}
						</Box>
						{isIcu
							? 'Only “Bed update reminders” is saved for now.'
							: 'You can look around; changes here aren’t saved yet.'}
					</Notice>
				</Box>

				<ProfileCard title="Notifications" span={1}>
					<Box sx={{ display: 'flex', flexDirection: 'column' }}>
						{config.toggles.map((t, i) => (
							<Box
								key={t.key}
								sx={{
									display: 'flex',
									alignItems: 'center',
									gap: '16px',
									py: '12px',
									borderTop: i === 0 ? 'none' : `1px solid ${DESK.lineSoft}`,
								}}
							>
								<Box sx={{ flex: 1, minWidth: 0 }}>
									<Box component="b" sx={{ display: 'block', fontSize: 14 }}>
										{t.title}
									</Box>
									<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
										{t.subtitle}
									</Box>
								</Box>
								<AppSwitch
									checked={toggles[t.key]}
									disabled={isIcu && t.key === 'reminders' && (!remindersReady || savingReminders)}
									onChange={(e) => void handleToggle(t.key, e.target.checked)}
									inputProps={{ 'aria-label': t.title }}
								/>
							</Box>
						))}
					</Box>
				</ProfileCard>

				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '18px', minWidth: 0 }}>
					<ProfileCard title="Preferences" span={1}>
						<Box sx={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
							<Box
								sx={{
									width: 36,
									height: 36,
									borderRadius: '10px',
									bgcolor: DESK.infoSoft,
									color: DESK.info,
									display: 'flex',
									alignItems: 'center',
									justifyContent: 'center',
									flexShrink: 0,
								}}
							>
								<DeskIcon d={PROFILE_ICONS.ext} size={18} />
							</Box>
							<Box component="b" sx={{ flex: 1, fontSize: 14, whiteSpace: 'nowrap' }}>
								App language
							</Box>
							<Box sx={{ minWidth: 130 }}>
								<AppSelect
									value={language}
									options={LANGUAGE_CHOICES.map((l) => ({ value: l, label: l }))}
									onChange={(e) => setLanguage(e.target.value as string)}
								/>
							</Box>
						</Box>
					</ProfileCard>

					<ProfileCard title="Privacy & help" span={1}>
						<Box sx={{ display: 'flex', flexDirection: 'column' }}>
							{helpRows.map((row, i) => (
								<Box
									key={row.title}
									component="button"
									type="button"
									onClick={row.onClick}
									sx={{
										display: 'flex',
										alignItems: 'center',
										gap: '12px',
										py: '12px',
										px: 0,
										width: '100%',
										bgcolor: 'transparent',
										border: 'none',
										borderTop: i === 0 ? 'none' : `1px solid ${DESK.lineSoft}`,
										fontFamily: 'inherit',
										textAlign: 'left',
										cursor: 'pointer',
									}}
								>
									<Box sx={{ color: DESK.primary, display: 'flex' }}>
										<DeskIcon d={row.icon} size={18} />
									</Box>
									<Box sx={{ flex: 1, minWidth: 0 }}>
										<Box component="b" sx={{ display: 'block', fontSize: 14 }}>
											{row.title}
										</Box>
										<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
											{row.subtitle}
										</Box>
									</Box>
									<Box sx={{ color: DESK.muted, display: 'flex' }}>
										<DeskIcon d={PROFILE_ICONS.chevR} size={16} />
									</Box>
								</Box>
							))}
						</Box>
					</ProfileCard>
				</Box>

				<ProfileCard span={2}>
					<Box
						component="button"
						type="button"
						onClick={() => setConfirmDelete(true)}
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
						<Box component="b" sx={{ flex: 1, fontSize: 14, color: 'inherit' }}>
							Delete account
						</Box>
						<DeskIcon d={PROFILE_ICONS.chevR} size={16} />
					</Box>
				</ProfileCard>
			</ProfileGrid>

			<DeskDialog
				variant="destructive"
				icon={DESK_ICONS.trash}
				open={confirmDelete}
				title="Delete your account?"
				body={config.deleteMessage}
				okLabel="Delete"
				cancelLabel="Keep account"
				danger
				busy={deleting}
				width={420}
				onClose={() => !deleting && setConfirmDelete(false)}
				onOk={() => void handleDelete()}
			/>
		</>
	)
}
