// src/components/common/AuthModal/AuthModalForms.tsx
//
// The two steps of the sign-in pop-up in the desktop design: "Log in" (mobile number) and "Create your patient account". The register
// step is for patients only; a doctor or another provider is sent to the full /register page to choose their role.
import { Box } from '@mui/material'
import axios from 'axios'
import { useState, type ChangeEvent, type KeyboardEvent, type ReactNode } from 'react'
import DeskButton from '../Button/DeskButton'
import DeskIcon from '../Icon/DeskIcon'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { createUser, sendOtp } from '../../../features/auth/authService'
import { EMAIL_ERROR, MOBILE_ERROR, isValidEmail, isValidMobile } from '../../../utils/regex'

const messageOf = (err: unknown, fallback: string) =>
	axios.isAxiosError(err) ? ((err.response?.data as { message?: string } | undefined)?.message ?? fallback) : fallback

interface FieldProps {
	label: string
	value: string
	onChange: (value: string) => void
	placeholder: string
	error?: string
	type?: string
	inputMode?: 'text' | 'numeric' | 'email'
	prefix?: string
	autoFocus?: boolean
	onEnter?: () => void
}

function Field({
	label,
	value,
	onChange,
	placeholder,
	error,
	type = 'text',
	inputMode,
	prefix,
	autoFocus,
	onEnter,
}: FieldProps) {
	return (
		<Box component="label" sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
			<Box component="span" sx={{ fontSize: 13, fontWeight: 700, color: DESK.inkSoft }}>
				{label}
			</Box>
			<Box
				sx={{
					height: 46,
					display: 'flex',
					alignItems: 'center',
					borderRadius: '12px',
					border: `1.5px solid ${error ? DESK.danger : DESK.field}`,
					bgcolor: DESK.raised,
					overflow: 'hidden',
					'&:focus-within': { borderColor: error ? DESK.danger : DESK.primary },
				}}
			>
				{prefix ? (
					<Box
						component="span"
						sx={{
							px: '14px',
							height: '100%',
							display: 'flex',
							alignItems: 'center',
							bgcolor: DESK.page,
							borderRight: `1px solid ${DESK.lineStrong}`,
							fontSize: 15,
							fontWeight: 700,
							color: DESK.inkSoft,
						}}
					>
						{prefix}
					</Box>
				) : null}
				<Box
					component="input"
					type={type}
					inputMode={inputMode}
					value={value}
					autoFocus={autoFocus}
					placeholder={placeholder}
					onChange={(e: ChangeEvent<HTMLInputElement>) => onChange(e.target.value)}
					onKeyDown={(e: KeyboardEvent) => {
						if (e.key === 'Enter') onEnter?.()
					}}
					sx={{
						flexGrow: 1,
						minWidth: 0,
						height: '100%',
						px: '14px',
						border: 0,
						outline: 0,
						bgcolor: 'transparent',
						fontFamily: 'inherit',
						fontSize: 15,
						color: DESK.ink,
						'&::placeholder': { color: DESK.fainter },
					}}
				/>
			</Box>
			{error ? (
				<Box component="span" role="alert" sx={{ fontSize: 12, color: DESK.danger }}>
					{error}
				</Box>
			) : null}
		</Box>
	)
}

function TextLink({ children, onClick }: { children: ReactNode; onClick: () => void }) {
	return (
		<Box
			component="button"
			type="button"
			onClick={onClick}
			sx={{
				p: 0,
				border: 0,
				bgcolor: 'transparent',
				color: DESK.primary,
				fontFamily: 'inherit',
				fontSize: 'inherit',
				fontWeight: 800,
				cursor: 'pointer',
				'&:hover': { textDecoration: 'underline' },
			}}
		>
			{children}
		</Box>
	)
}

const footerSx = { textAlign: 'center', fontSize: 14, color: DESK.muted } as const
const termsSx = { fontSize: 12, lineHeight: '18px', color: DESK.faint, textAlign: 'center' } as const
const errorBoxSx = {
	p: '10px 12px',
	borderRadius: '10px',
	bgcolor: DESK.dangerSoft,
	color: DESK.danger,
	fontSize: 13,
} as const

export function LoginStep({ onSent, onRegister }: { onSent: (number: string) => void; onRegister: () => void }) {
	const [mobile, setMobile] = useState('')
	const [error, setError] = useState('')
	const [apiError, setApiError] = useState('')
	const [loading, setLoading] = useState(false)

	const submit = async () => {
		const number = mobile.trim()
		if (!number) return setError('Mobile number is required')
		if (!isValidMobile(number)) return setError(MOBILE_ERROR)
		setApiError('')
		setLoading(true)
		try {
			const res = await sendOtp(number)
			if (res.success) onSent(number)
			else setApiError(res.message ?? 'Failed to send OTP. Please try again.')
		} catch (err) {
			setApiError(messageOf(err, 'Something went wrong'))
		} finally {
			setLoading(false)
		}
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
			<Field
				label="Mobile number"
				prefix="+91"
				placeholder="10-digit mobile number"
				inputMode="numeric"
				value={mobile}
				autoFocus
				error={error}
				onChange={(v) => {
					setMobile(v.replace(/\D/g, '').slice(0, 10))
					setError('')
					setApiError('')
				}}
				onEnter={() => void submit()}
			/>
			{apiError ? <Box sx={errorBoxSx}>{apiError}</Box> : null}
			<DeskButton label="Send OTP" kind="primary" loading={loading} onClick={() => void submit()} />
			<Box sx={termsSx}>By continuing, you agree to our Terms &amp; Conditions</Box>
			<Box sx={{ ...footerSx, pt: '14px', borderTop: `1px solid ${DESK.lineSoft}` }}>
				New to Whisper ai? <TextLink onClick={onRegister}>Create an account</TextLink>
			</Box>
		</Box>
	)
}

interface RegisterStepProps {
	onSent: (number: string) => void
	onLogin: () => void
	/** Another role (doctor, nurse, ...): leaves the pop-up for the full register page. */
	onOtherRole: () => void
	/** The cross at the top right. */
	onClose: () => void
}

export function RegisterStep({ onSent, onLogin, onOtherRole, onClose }: RegisterStepProps) {
	const [name, setName] = useState('')
	const [email, setEmail] = useState('')
	const [mobile, setMobile] = useState('')
	const [errors, setErrors] = useState<{ name?: string; email?: string; mobile?: string }>({})
	const [apiError, setApiError] = useState('')
	const [loading, setLoading] = useState(false)

	const submit = async () => {
		const next: typeof errors = {}
		if (!name.trim()) next.name = 'Name is required'
		if (!email.trim()) next.email = 'Email is required'
		else if (!isValidEmail(email.trim())) next.email = EMAIL_ERROR
		if (!mobile.trim()) next.mobile = 'Mobile number is required'
		else if (!isValidMobile(mobile.trim())) next.mobile = MOBILE_ERROR
		setErrors(next)
		if (Object.keys(next).length) return
		setApiError('')
		setLoading(true)
		try {
			const res = await createUser({
				role_id: '',
				name: name.trim(),
				email: email.trim(),
				contact_number: mobile.trim(),
			})
			if (res.success) onSent(mobile.trim())
			else setApiError(res.message || 'Failed to create user')
		} catch (err) {
			setApiError(messageOf(err, 'Failed to create user'))
		} finally {
			setLoading(false)
		}
	}

	const clear = (key: keyof typeof errors) => {
		setErrors((e) => ({ ...e, [key]: undefined }))
		setApiError('')
	}

	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
			<Box sx={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '12px' }}>
				<Box
					sx={{
						height: 26,
						px: '12px',
						borderRadius: '9999px',
						bgcolor: DESK.primaryTint,
						border: `1px solid ${DESK.primarySoft}`,
						color: DESK.primary,
						fontSize: 12,
						fontWeight: 800,
						display: 'flex',
						alignItems: 'center',
					}}
				>
					Registering as a patient
				</Box>
				<Box
					component="button"
					type="button"
					onClick={onClose}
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
			<Field
				label="Full name"
				placeholder="Your name"
				value={name}
				autoFocus
				error={errors.name}
				onChange={(v) => {
					setName(v)
					clear('name')
				}}
			/>
			<Box sx={{ display: 'grid', gridTemplateColumns: '1fr', gap: '12px' }}>
				<Field
					label="Email address"
					placeholder="you@example.com"
					type="email"
					inputMode="email"
					value={email}
					error={errors.email}
					onChange={(v) => {
						setEmail(v)
						clear('email')
					}}
				/>
				<Field
					label="Mobile number"
					prefix="+91"
					placeholder="10-digit mobile number"
					inputMode="numeric"
					value={mobile}
					error={errors.mobile}
					onChange={(v) => {
						setMobile(v.replace(/\D/g, '').slice(0, 10))
						clear('mobile')
					}}
					onEnter={() => void submit()}
				/>
			</Box>
			{apiError ? <Box sx={errorBoxSx}>{apiError}</Box> : null}
			<DeskButton label="Create account" kind="primary" loading={loading} onClick={() => void submit()} />
			<Box sx={termsSx}>By continuing, you agree to our Terms &amp; Conditions</Box>
			<Box
				sx={{
					p: '10px 14px',
					borderRadius: '12px',
					bgcolor: DESK.page,
					border: `1px solid ${DESK.lineSoft}`,
					fontSize: 13,
					lineHeight: '19px',
					color: DESK.inkSoft,
				}}
			>
				Are you a doctor or another healthcare provider?{' '}
				<TextLink onClick={onOtherRole}>Choose a different role</TextLink>
			</Box>
			<Box sx={footerSx}>
				Already have an account? <TextLink onClick={onLogin}>Log in</TextLink>
			</Box>
		</Box>
	)
}
