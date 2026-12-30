// features/auth/components/OtpForm.tsx
import { Box, Button, Typography, CircularProgress, IconButton } from '@mui/material'
import ArrowBackIcon from '@mui/icons-material/ArrowBack'
import { useState, useEffect, useRef } from 'react'
import EditOutlinedIcon from '@mui/icons-material/EditOutlined'
import { verifyOtp, sendOtp } from '../authService'
import { setAuth } from '../../../hooks/useAuth'
import { getLookupData } from '../authService'
import { isOtpDigit } from '../../../utils/regex'
import logoImg from '../../../assets/Banner/logo.png'
import bannerImg from '../../../assets/Banner/banner.png'

interface OtpFormProps {
	contactNumber: string
	onVerify: () => void
	mode?: 'page' | 'modal'
	// Optional: if provided, this is called instead of the default auth verifyOtp.
	// Receives the 6-digit OTP string. Return true = success, false = failure.
	onCustomVerify?: (otp: string) => Promise<boolean>
	onEdit?: () => void
	// Optional: shows a back arrow next to the page heading (page mode) so the user can return to the
	// previous step, e.g. to change the number they entered.
	onBack?: () => void
	// Optional visual variant. 'light' (default) keeps the original look used across
	// booking/consultation OTP modals. 'dark' is used on surfaces with a dark
	// background (e.g. the Admin Login OTP screen) so text/inputs stay legible.
	variant?: 'light' | 'dark'
}

export default function OtpForm({
	contactNumber,
	onVerify,
	mode = 'page',
	onCustomVerify,
	onEdit,
	onBack,
	variant = 'light',
}: OtpFormProps) {
	const [otp, setOtp] = useState<string[]>(Array(6).fill(''))
	const [error, setError] = useState('')
	const [apiError, setApiError] = useState('')
	const [loading, setLoading] = useState(false)
	const [timer, setTimer] = useState(29)
	const inputRefs = useRef<(HTMLInputElement | null)[]>([])

	const isDark = variant === 'dark'
	const textPrimaryColor = isDark ? '#f8fafc' : undefined
	const textSecondaryColor = isDark ? '#94a3b8' : '#666'
	const resendLinkColor = isDark ? '#f8fafc' : '#000'
	const resendDisabledColor = isDark ? '#64748b' : '#999'
	const inputBg = isDark ? '#0f172a' : '#ffffff'
	const inputTextColor = isDark ? '#f8fafc' : '#000'
	const inputBorderColor = isDark ? '#334155' : '#ccc'

	// -- Countdown -------------------------------------------------------------
	useEffect(() => {
		if (timer <= 0) return
		const interval = setInterval(() => setTimer((t) => t - 1), 1000)
		return () => clearInterval(interval)
	}, [timer])

	// -- OTP input handlers ----------------------------------------------------
	const handleOtpChange = (index: number, value: string) => {
		if (!isOtpDigit(value)) return
		const updated = [...otp]
		updated[index] = value
		setOtp(updated)
		if (error) setError('')
		if (apiError) setApiError('')
		if (value && index < 5) inputRefs.current[index + 1]?.focus()
	}

	const handleKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
		if (e.key === 'Backspace' && !otp[index] && index > 0) {
			inputRefs.current[index - 1]?.focus()
		}
		if (e.key === 'Enter') handleVerify()
	}

	const handlePaste = (e: React.ClipboardEvent) => {
		const pasted = e.clipboardData.getData('text').replace(/\D/g, '').slice(0, 6)
		if (pasted.length === 6) {
			setOtp(pasted.split(''))
			inputRefs.current[5]?.focus()
		}
		e.preventDefault()
	}

	// -- Validation -------------------------------------------------------------
	const validate = (): boolean => {
		const joined = otp.join('')
		if (joined.length < 6) {
			setError('Please enter the 6-digit OTP')
			return false
		}
		setError('')
		return true
	}

	// -- Verify -----------------------------------------------------------------
	const handleVerify = async () => {
		if (!validate()) return

		setApiError('')
		setLoading(true)

		try {
			// If a custom verify function is provided (e.g. consultation OTP), use it
			if (onCustomVerify) {
				const success = await onCustomVerify(otp.join(''))
				if (success) {
					onVerify()
				} else {
					setApiError('Invalid OTP. Please try again.')
				}
				return
			}

			// Default: auth login OTP flow
			// const res = await verifyOtp(contactNumber, otp.join(''))
			const res = await verifyOtp({
				contact_number: contactNumber,
				otp: otp.join(''),
				device_type: 'web',
				device_name: navigator.userAgent,
				fcm_token: null,
				device_metadata: {
					browser: navigator.userAgent,
					platform: navigator.platform,
				},
			})
			if (res.success) {
				const { user, access_token, refresh_token, notification_prompt_shown } = res.data

				localStorage.setItem('access_token', access_token)

				const lookupData = await getLookupData()

				setAuth(
					user.role,
					{
						id: user.id,
						name: user.name,
						email: user.email,
						avatar: user.avatar,
						showQr: user.role === 'patient',
						profilePath: '/profile',
					},
					access_token,
					refresh_token,
					lookupData.data,
					notification_prompt_shown ?? false
				)

				onVerify()
			} else {
				setApiError(res.message ?? 'Invalid OTP. Please try again.')
			}
		} catch {
			setApiError('Something went wrong. Please try again.')
		} finally {
			setLoading(false)
		}
	}

	// -- Resend -----------------------------------------------------------------
	const handleResend = async () => {
		if (timer > 0) return
		try {
			await sendOtp(contactNumber)
			setTimer(180)
			setOtp(Array(6).fill(''))
			setError('')
			setApiError('')
			inputRefs.current[0]?.focus()
		} catch {
			setApiError('Failed to resend OTP. Please try again.')
		}
	}

	// -- OTP Boxes UI (shared between modal and page) ---------------------------
	const otpBoxes = (
		<Box sx={{ display: 'flex', gap: { xs: '8px', sm: '10px' }, marginBottom: '8px' }} onPaste={handlePaste}>
			{otp.map((digit, i) => (
				<input
					key={i}
					ref={(el) => {
						inputRefs.current[i] = el
					}}
					maxLength={1}
					inputMode="numeric"
					autoComplete="one-time-code"
					value={digit}
					onChange={(e) => handleOtpChange(i, e.target.value)}
					onKeyDown={(e) => handleKeyDown(i, e)}
					autoFocus={i === 0}
					style={{
						flex: '1 1 0',
						minWidth: 0,
						maxWidth: '52px',
						aspectRatio: '1 / 1',
						height: 'auto',
						textAlign: 'center',
						fontSize: '18px',
						fontWeight: '500',
						backgroundColor: inputBg,
						border: error ? '1.5px solid #d32f2f' : `1.5px solid ${inputBorderColor}`,
						borderRadius: '8px',
						outline: 'none',
						transition: 'border-color 0.2s',
						color: inputTextColor,
					}}
					onFocus={(e) => (e.target.style.borderColor = error ? '#d32f2f' : '#0d9488')}
					onBlur={(e) => (e.target.style.borderColor = error ? '#d32f2f' : inputBorderColor)}
				/>
			))}
		</Box>
	)

	const resendSection = (
		<>
			<Box sx={{ display: 'flex', justifyContent: 'space-between', marginBottom: '8px', marginTop: '8px' }}>
				<Typography sx={{ fontSize: '13px', color: textSecondaryColor }}>
					Didn&apos;t receive the OTP?{' '}
					<span
						onClick={handleResend}
						style={{
							color: timer > 0 ? resendDisabledColor : resendLinkColor,
							fontWeight: '600',
							cursor: timer > 0 ? 'not-allowed' : 'pointer',
						}}
					>
						Resend
					</span>
				</Typography>
				{timer > 0 && (
					<Typography sx={{ fontSize: '13px', color: '#0d9488', fontWeight: '500' }}>
						00:{timer < 10 ? `0${timer}` : timer}
					</Typography>
				)}
			</Box>
			<Typography
				sx={{
					fontSize: '13px',
					color: isDark ? '#2dd4bf' : '#0d9488',
					cursor: 'pointer',
					marginBottom: '24px',
				}}
			>
				Get OTP on call
			</Typography>
		</>
	)

	// -- Modal mode ------------------------------------------------------------
	if (mode === 'modal') {
		return (
			<Box
				sx={{
					width: '100%',
					bgcolor: isDark ? '#1e293b' : 'transparent',
					borderRadius: isDark ? 3 : 0,
					p: isDark ? 3 : 0,
					boxSizing: 'border-box',
				}}
			>
				<Typography variant="h5" sx={{ mb: 1, color: textPrimaryColor }}>
					OTP Verification
				</Typography>
				<Typography sx={{ fontSize: '14px', color: textSecondaryColor, mb: 3 }}>
					Enter the OTP sent to verify the consultation
				</Typography>
				{otpBoxes}
				{error && <Typography sx={{ color: 'error.main', fontSize: '12px', mb: 1 }}>{error}</Typography>}
				{apiError && <Typography sx={{ color: 'error.main', fontSize: '12px', mb: 1 }}>{apiError}</Typography>}
				{resendSection}
				<Button
					onClick={handleVerify}
					variant="contained"
					fullWidth
					disabled={loading}
					sx={{ backgroundColor: '#0d9488', '&:hover': { backgroundColor: '#0f766e' }, padding: '12px' }}
				>
					{loading ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Verify'}
				</Button>
			</Box>
		)
	}

	// -- Page mode -------------------------------------------------------------
	return (
		<Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, width: '100%', minHeight: '100vh' }}>
			{/* Left Side */}
			<Box
				sx={{
					width: { xs: '100%', md: '50%' },
					background: '#528C91',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'space-between',
					padding: { xs: '20px', md: '40px' },
					boxSizing: 'border-box',
				}}
			>
				<Box
					sx={{
						display: 'flex',
						alignItems: 'center',
						gap: '16px',
						alignSelf: 'center',
						marginLeft: { xs: 0, md: '30px' },
					}}
				>
					<img src={logoImg} alt="Whisper AI" style={{ width: '80px' }} />
					<Box>
						<Typography sx={{ color: 'white', fontWeight: 'bold', fontSize: '30px' }}>
							Whisper ai.
						</Typography>
						<Typography sx={{ color: 'white', fontSize: '12px' }}>Smart Care. Simple Access</Typography>
					</Box>
				</Box>
				<Box
					component="img"
					src={bannerImg}
					alt="Doctor"
					sx={{
						display: { xs: 'none', md: 'block' },
						width: '70%',
						height: '60%',
						objectFit: 'contain',
						marginLeft: '40px',
						marginBottom: '30px',
					}}
				/>
				<Typography sx={{ color: 'white', fontSize: '12px', display: { xs: 'none', md: 'block' } }}>
					&copy; {new Date().getFullYear()} Whisper ai. All rights reserved.
				</Typography>
			</Box>

			{/* Right Side */}
			<Box
				sx={{
					width: { xs: '100%', md: '50%' },
					flex: 1,
					display: 'flex',
					alignItems: { xs: 'flex-start', md: 'center' },
					justifyContent: 'center',
					backgroundColor: '#fff',
					padding: { xs: '28px 20px 40px', md: 0 },
					boxSizing: 'border-box',
				}}
			>
				<Box sx={{ width: '100%', maxWidth: '380px' }}>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 1, marginBottom: '8px' }}>
						{onBack && (
							<IconButton
								onClick={onBack}
								aria-label="Go back and change number"
								edge="start"
								sx={{ color: '#2B6F71' }}
							>
								<ArrowBackIcon />
							</IconButton>
						)}
						<Typography variant="h4" sx={{ fontWeight: '600', fontSize: { xs: '26px', md: '32px' } }}>
							OTP Verification
						</Typography>
					</Box>
					<Box sx={{ display: 'flex', alignItems: 'center', gap: 0.5, mb: 3 }}>
						<Typography sx={{ fontSize: '14px', color: '#666' }}>
							Enter the OTP received on{' '}
							<span style={{ fontWeight: 'bold', color: '#000' }}>+91 {contactNumber}</span>
						</Typography>
						{onEdit && (
							<Box
								component="span"
								onClick={onEdit}
								sx={{
									cursor: 'pointer',
									color: '#2B6F71',
									display: 'inline-flex',
									alignItems: 'center',
									ml: 0.5,
									borderRadius: '50%',
									p: '2px',
									transition: 'background 0.2s',
									'&:hover': { backgroundColor: 'rgba(43,111,113,0.10)' },
								}}
							>
								<EditOutlinedIcon sx={{ fontSize: 16 }} />
							</Box>
						)}
					</Box>
					{otpBoxes}
					{error && <Typography sx={{ color: 'error.main', fontSize: '12px', mb: 1 }}>{error}</Typography>}
					{apiError && (
						<Typography sx={{ color: 'error.main', fontSize: '12px', mb: 1 }}>{apiError}</Typography>
					)}
					{resendSection}
					<Button
						onClick={handleVerify}
						variant="contained"
						fullWidth
						disabled={loading}
						sx={{ backgroundColor: '#0d9488', '&:hover': { backgroundColor: '#0f766e' }, padding: '12px' }}
					>
						{loading ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Verify'}
					</Button>
				</Box>
			</Box>
		</Box>
	)
}
