// features/auth/components/LoginForm.tsx
import { useState } from 'react'
import { Box, Button, Typography, CircularProgress } from '@mui/material'
import { useNavigate } from 'react-router-dom'
import AppInput from '../../../components/common/Input/AppInput'
import { sendOtp } from '../authService'
import axios from 'axios'
import { isValidMobile, MOBILE_ERROR } from '../../../utils/regex'
import logoImg from '../../../assets/Banner/logo.png'
import bannerImg from '../../../assets/Banner/banner.png'

interface LoginFormProps {
	onSubmit: (contactNumber: string) => void
	mode?: 'page' | 'modal'
	onSwitchToRegister?: () => void
	// Pre-fills the number field, e.g. when the user comes back from the OTP step to change it.
	initialContactNumber?: string
}

export default function LoginForm({
	onSubmit,
	mode = 'page',
	onSwitchToRegister,
	initialContactNumber = '',
}: LoginFormProps) {
	const navigate = useNavigate()
	// const isMobile = useMediaQuery('(max-width: 600px)') // ← true on phone, false on desktop

	const handleSwitchToRegister = () => {
		if (onSwitchToRegister) {
			onSwitchToRegister()
			return
		}
		navigate('/register')
	}

	const [contactNumber, setContactNumber] = useState(initialContactNumber)
	const [error, setError] = useState('')
	const [apiError, setApiError] = useState('')
	const [loading, setLoading] = useState(false)

	// -- Validation --------------------------------------------------------------
	const validate = (): boolean => {
		if (!contactNumber.trim()) {
			setError('Mobile number is required')
			return false
		}
		if (!isValidMobile(contactNumber.trim())) {
			setError(MOBILE_ERROR)
			return false
		}
		setError('')
		return true
	}

	const handleBlur = () => validate()

	// -- Submit ------------------------------------------------------------------
	const handleSubmit = async () => {
		if (!validate()) return
		setApiError('')
		setLoading(true)
		try {
			const res = await sendOtp(contactNumber.trim())

			if (res.success) {
				onSubmit(contactNumber.trim())
			} else {
				setApiError(res.message ?? 'Failed to send OTP. Please try again.')
			}
		} catch (err) {
			if (axios.isAxiosError(err)) {
				setApiError(err.response?.data?.message || 'Something went wrong')
			} else {
				setApiError('Unexpected error occurred')
			}
		} finally {
			setLoading(false)
		}
	}

	// ── Shared form fields (used in both layouts) ──────────────────────────────
	const formFields = (
		<>
			{mode === 'page' && (
				<Typography variant="h4" sx={{ fontWeight: '600', marginBottom: '32px', fontSize: '32px' }}>
					Login
				</Typography>
			)}

			{/* <Typography sx={{ fontSize: '14px', marginBottom: '8px' }}>Enter your mobile number</Typography> */}

			<AppInput
				placeholder="Mobile Number"
				fullWidth
				value={contactNumber}
				onChange={(e) => {
					setContactNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
					if (error) setError('')
					if (apiError) setApiError('')
				}}
				onBlur={handleBlur}
				error={!!error}
				helperText={error}
				inputProps={{ maxLength: 10 }}
				onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
			/>

			{apiError && <Typography sx={{ color: 'error.main', fontSize: '12px', mt: 1 }}>{apiError}</Typography>}

			<Typography
				variant="caption"
				sx={{ color: '#666', display: 'block', margin: '20px 0', fontSize: '0.85rem' }}
			>
				By continuing, you agree to our{' '}
				<a href="#" style={{ color: '#0d9488' }}>
					Terms & Conditions
				</a>
			</Typography>

			<Typography
				variant="caption"
				sx={{ color: '#666', display: 'block', marginBottom: '16px', fontSize: '0.95rem' }}
			>
				Don&apos;t have an account?{' '}
				<span
					onClick={handleSwitchToRegister}
					style={{ color: '#0d9488', cursor: 'pointer', fontWeight: '600', textDecoration: 'underline' }}
				>
					Register
				</span>
			</Typography>

			<Button
				onClick={handleSubmit}
				variant="contained"
				fullWidth
				disabled={loading}
				sx={{ backgroundColor: '#0d9488', '&:hover': { backgroundColor: '#0f766e' }, padding: '12px' }}
			>
				{loading ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Login'}
			</Button>
		</>
	)

	if (mode === 'modal') {
		return <Box sx={{ width: '100%' }}>{formFields}</Box>
	}

	// ════════════════════════════════════════════════════════════════════════════
	// DESKTOP layout — original Box version, 50 / 50 side-by-side
	// Shown when screen width > 600px  (unchanged from original)
	// ════════════════════════════════════════════════════════════════════════════
	return (
		<Box sx={{ display: 'flex', flexDirection: { xs: 'column', md: 'row' }, width: '100%', minHeight: '100vh' }}>
			{/* Left Side — teal */}
			<Box
				sx={{
					background: '#528C91',
					width: { xs: '100%', md: '50%' },
					minHeight: { xs: 'auto', md: '100vh' },
					gap: { xs: 2, md: 0 },
					p: { xs: 2.5, md: 3 },
					boxSizing: 'border-box',
					display: 'flex',
					flexDirection: 'column',
					alignItems: 'center',
					justifyContent: 'space-between',
					// padding: '40px',
				}}
			>
				<Box sx={{ display: 'flex', alignItems: 'center', gap: '16px', alignSelf: 'flex-start' }}>
					<img
						src={logoImg}
						alt="Whisper AI"
						style={{ width: '80px', height: '80px', objectFit: 'contain' }}
					/>
					<Box>
						<Typography sx={{ color: 'white', fontWeight: 'bold', fontSize: { xs: '20px', md: '30px' } }}>
							Whisper ai.
						</Typography>
						<Typography sx={{ color: 'white', fontSize: '12px' }}>Smart Care. Simple Access</Typography>
					</Box>
				</Box>

				<Box
					component="img"
					src={bannerImg}
					alt="Doctor"
					sx={{ width: { xs: '45%', md: '70%' }, maxHeight: { xs: 180, md: 'none' }, objectFit: 'contain' }}
				/>

				<Typography sx={{ color: 'white', fontSize: '12px', display: { xs: 'none', md: 'block' } }}>
					&copy; {new Date().getFullYear()} Whisper ai. All rights reserved.
				</Typography>
			</Box>

			{/* RIGHT — Form Side */}
			<Box
				sx={{
					backgroundColor: '#fff',
					width: { xs: '100%', md: '50%' },
					flex: 1,
					minHeight: { md: '100vh' },
					display: 'flex',
					alignItems: 'center',
					justifyContent: 'center',
					padding: { xs: '24px 20px 40px', md: '40px' },
					boxSizing: 'border-box',
				}}
			>
				<Box sx={{ width: '100%', maxWidth: '380px' }}>
					<Typography variant="h4" sx={{ fontWeight: '600', marginBottom: '32px', fontSize: '32px' }}>
						Login
					</Typography>

					{/* <Typography sx={{ fontSize: '14px', marginBottom: '8px' }}>Enter your mobile number</Typography> */}

					<AppInput
						placeholder="Mobile Number"
						fullWidth
						value={contactNumber}
						onChange={(e) => {
							setContactNumber(e.target.value.replace(/\D/g, '').slice(0, 10))
							if (error) setError('')
							if (apiError) setApiError('')
						}}
						onBlur={handleBlur}
						error={!!error}
						helperText={error}
						inputProps={{ maxLength: 10 }}
						onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
					/>

					{apiError && (
						<Typography sx={{ color: 'error.main', fontSize: '12px', mt: 1 }}>{apiError}</Typography>
					)}

					{/* <Box sx={{ textAlign: 'right', marginTop: '8px' }}>
						<a href="#" style={{ fontSize: '12px', color: '#0d9488' }}>
							Forgot password?
						</a>
					</Box> */}

					<Typography
						variant="caption"
						sx={{ color: '#666', display: 'block', margin: '20px 0', fontSize: '0.85rem' }}
					>
						By continuing, you agree to our{' '}
						<a href="#" style={{ color: '#0d9488' }}>
							Terms & Conditions
						</a>
					</Typography>

					<Typography
						variant="caption"
						sx={{ color: '#666', display: 'block', marginBottom: '16px', fontSize: '0.95rem' }}
					>
						Don&apos;t have an account?{' '}
						<span
							onClick={() => navigate('/register')}
							style={{
								color: '#0d9488',
								cursor: 'pointer',
								fontWeight: '600',
								textDecoration: 'underline',
							}}
						>
							Register
						</span>
					</Typography>

					<Button
						onClick={handleSubmit}
						variant="contained"
						fullWidth
						disabled={loading}
						sx={{
							backgroundColor: '#0d9488',
							'&:hover': { backgroundColor: '#0f766e' },
							padding: '12px',
						}}
					>
						{loading ? <CircularProgress size={22} sx={{ color: '#fff' }} /> : 'Login'}
					</Button>
				</Box>
			</Box>
		</Box>
	)
}

// ─────────────────────────────────────────────────────────────────────────────
// Grid styles — used ONLY by the mobile layout
// ─────────────────────────────────────────────────────────────────────────────
