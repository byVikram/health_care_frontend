// Login / register / OTP in one pop-up, so a signed-out visitor can sign in without leaving the page (same flow the doctor
// page uses when booking). `useLoginPrompt` (own file) is the usual way in: call `prompt(after)` when an action needs a login, render `modal`.
//
// The register step is for patients. Anyone who is a doctor or another provider picks "Choose a different role", which closes the
// pop-up and opens the full /register page.
import { Box, Dialog } from '@mui/material'
import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import DeskIcon from '../Icon/DeskIcon'
import OtpForm from '../../../features/auth/components/OtpForm'
import { ROUTES } from '../../../constants/routes'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { LoginStep, RegisterStep } from './AuthModalForms'

type View = 'login' | 'register' | 'otp'

interface AuthModalProps {
	open: boolean
	onClose: () => void
	onVerified: () => void
	/** Title of the login step, e.g. 'Login to join'. */
	loginTitle?: string
}

const SUBTITLES: Record<View, string> = {
	login: "Enter your mobile number and we'll text you a one-time code.",
	register: 'It takes a minute. We will text you a one-time code to confirm your number.',
	otp: 'Enter the code we sent to your mobile number.',
}

export default function AuthModal({ open, onClose, onVerified, loginTitle = 'Login to continue' }: AuthModalProps) {
	const navigate = useNavigate()
	const [view, setView] = useState<View>('login')
	const [contactNumber, setContactNumber] = useState('')

	const reset = () => {
		setView('login')
		setContactNumber('')
	}
	const close = () => {
		onClose()
		reset()
	}
	const next = (number: string) => {
		setContactNumber(number)
		setView('otp')
	}
	const verified = () => {
		onVerified()
		reset()
	}
	const chooseOtherRole = () => {
		close()
		navigate(ROUTES.AUTH.REGISTER)
	}

	const title =
		view === 'register' ? 'Create your patient account' : view === 'otp' ? 'Verify your number' : loginTitle

	return (
		<Dialog
			open={open}
			onClose={close}
			slotProps={{
				backdrop: { sx: { bgcolor: DESK.scrim } },
				paper: {
					sx: {
						width: view === 'register' ? 500 : 440,
						maxWidth: 'calc(100vw - 32px)',
						m: 2,
						p: view === 'register' ? '18px 22px 20px' : { xs: '22px 20px', sm: '28px' },
						// the register step is compact enough to never scroll
						overflow: view === 'register' ? 'hidden' : undefined,
						borderRadius: '20px',
						boxShadow: DESK.shadowDialog,
					},
				},
			}}
		>
			{view !== 'register' && (
				<Box sx={{ display: 'flex', alignItems: 'flex-start', gap: '14px', mb: '22px' }}>
					<Box
						aria-hidden="true"
						sx={{
							width: 44,
							height: 44,
							flexShrink: 0,
							borderRadius: '9999px',
							bgcolor: DESK.primarySoft,
							color: DESK.primary,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
						}}
					>
						<DeskIcon d={DESK_ICONS.user} size={22} />
					</Box>
					<Box sx={{ flexGrow: 1, minWidth: 0 }}>
						<Box
							component="h2"
							sx={{ m: 0, fontSize: 20, lineHeight: '26px', fontWeight: 800, color: DESK.ink }}
						>
							{title}
						</Box>
						<Box sx={{ mt: '4px', fontSize: 14, lineHeight: '20px', color: DESK.muted }}>
							{SUBTITLES[view]}
						</Box>
					</Box>
					<Box
						component="button"
						type="button"
						onClick={close}
						aria-label="Close"
						sx={{
							width: 32,
							height: 32,
							flexShrink: 0,
							border: 0,
							borderRadius: '9999px',
							bgcolor: DESK.chip,
							color: DESK.inkSoft,
							display: 'flex',
							alignItems: 'center',
							justifyContent: 'center',
							cursor: 'pointer',
						}}
					>
						<DeskIcon d={DESK_ICONS.close} size={14} strokeWidth={2.6} />
					</Box>
				</Box>
			)}
			{view === 'login' && <LoginStep onSent={next} onRegister={() => setView('register')} />}
			{view === 'register' && (
				<RegisterStep
					onSent={next}
					onLogin={() => setView('login')}
					onOtherRole={chooseOtherRole}
					onClose={close}
				/>
			)}
			{view === 'otp' && <OtpForm mode="modal" contactNumber={contactNumber} onVerify={verified} />}
		</Dialog>
	)
}
