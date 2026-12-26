// src/features/admin/shared/people/AccountActions.tsx
//
// What the console can do to an account: suspend it with a reason (or lift that) and reset its sign-in code. For a doctor or
// provider this is the column beside their details; for a patient it is the "Account" card of their profile, where the design
// calls suspending "Block".
import { Box, Checkbox } from '@mui/material'
import { useState } from 'react'
import { toast } from 'react-toastify'
import DeskDialog from '../../../../components/common/Modal/DeskDialog'
import { DESK } from '../../../../styles/deskTokens'
import { resetUserOtp } from '../../adminService'
import { BUTTON, CAPS, CARD } from '../../verification/consoleStyles'
import { minutesAgoText } from './peopleFormat'
import { setSuspension } from './peopleService'
import type { AccountState, SuspensionReason } from './peopleTypes'
import { RAISED, SectionCard } from './RecordParts'

export type AccountKind = 'doctor' | 'provider' | 'patient'

const PROFESSIONAL_REASONS: { value: SuspensionReason; label: string }[] = [
	{ value: 'documents_invalid', label: 'Documents invalid' },
	{ value: 'patient_complaints', label: 'Patient complaints' },
	{ value: 'fraud', label: 'Suspected fraud or misuse' },
	{ value: 'requested_break', label: 'Provider asked for a break' },
	{ value: 'other', label: 'Other reason' },
]

const PATIENT_REASONS: { value: SuspensionReason; label: string }[] = [
	{ value: 'fraud', label: 'Suspected fraud or misuse' },
	{ value: 'other', label: 'Other reason' },
]

const WHAT_HAPPENS: Record<AccountKind, string> = {
	doctor: 'They stop getting new bookings right away. They are told by push notification and email, without the reason.',
	provider:
		'They stop getting new requests right away, and visits they had accepted go back to other providers. They are told by push notification and email, without the reason.',
	patient:
		'They can’t use the account while it is suspended. They are told by push notification and email, without the reason.',
}

const WIDE = { ...BUTTON, width: '100%', height: 38, fontSize: 14, fontWeight: 800 }

interface AccountActionsProps {
	kind: AccountKind
	name: string
	account: AccountState
	/** Consults still to happen (doctors): they can be cancelled with the suspension. */
	upcoming?: number
	onChanged: () => void
}

export default function AccountActions({ kind, name, account, upcoming = 0, onChanged }: AccountActionsProps) {
	const [open, setOpen] = useState(false)
	const [reason, setReason] = useState<SuspensionReason | null>(null)
	const [cancelToo, setCancelToo] = useState(false)
	const [reactivating, setReactivating] = useState(false)
	const [busy, setBusy] = useState(false)

	const patient = kind === 'patient'
	const reasons = patient ? PATIENT_REASONS : PROFESSIONAL_REASONS
	const suspendLabel = patient ? 'Block' : 'Suspend'
	const liftLabel = patient ? 'Unblock' : 'Reactivate'

	const close = () => {
		setOpen(false)
		setReason(null)
		setCancelToo(false)
	}

	const suspend = async () => {
		if (!reason) return
		setBusy(true)
		try {
			const result = await setSuspension(account.user_id, {
				suspended: true,
				reason,
				cancel_appointments: cancelToo,
			})
			const extra = [
				result.cancelled_appointments && `${result.cancelled_appointments} consults cancelled`,
				result.released_visits && `${result.released_visits} visits released`,
			]
				.filter(Boolean)
				.join(', ')
			const done = patient ? 'Account blocked' : 'Account suspended'
			toast.success(extra ? `${done}: ${extra}` : done)
			close()
			onChanged()
		} catch {
			// the request layer has already said why
		} finally {
			setBusy(false)
		}
	}

	const reactivate = async () => {
		setBusy(true)
		try {
			await setSuspension(account.user_id, { suspended: false })
			toast.success(patient ? 'Account unblocked' : 'Account reactivated')
			setReactivating(false)
			onChanged()
		} catch {
			// as above
		} finally {
			setBusy(false)
		}
	}

	const resetCode = async () => {
		setBusy(true)
		try {
			await resetUserOtp(account.user_id)
			toast.success('Sign-in code reset. They can ask for a new one.')
		} catch {
			// as above
		} finally {
			setBusy(false)
		}
	}

	// A button of the column is as wide as it; in the patient's card the buttons sit in a row.
	const button = patient ? { ...BUTTON, height: 38, px: '14px', fontSize: 13, fontWeight: 700 } : WIDE

	const banner = account.suspended && (
		<Box sx={{ p: '10px 12px', borderRadius: '12px', bgcolor: DESK.dangerSoft, fontSize: 13 }}>
			<Box sx={{ fontWeight: 800, color: DESK.danger }}>
				{patient ? 'Blocked' : 'Suspended'}
				{account.suspended_minutes_ago !== null &&
					` · ${minutesAgoText(account.suspended_minutes_ago).toLowerCase()}`}
			</Box>
			{account.suspension_reason && <Box>{account.suspension_reason}</Box>}
		</Box>
	)

	const form = open && !account.suspended && (
		<Box
			role="group"
			aria-label={`${suspendLabel} ${name}`}
			sx={{ p: '14px', borderRadius: '12px', border: `1px solid ${DESK.dangerLine}`, bgcolor: '#FFFAF9' }}
		>
			<Box sx={{ fontSize: 14, fontWeight: 800, mb: '10px' }}>
				Why are you {patient ? 'blocking' : 'suspending'} {name}?
			</Box>
			<Box role="radiogroup" sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
				{reasons.map((option) => {
					const on = reason === option.value
					return (
						<Box
							key={option.value}
							component="button"
							type="button"
							role="radio"
							aria-checked={on}
							onClick={() => setReason(option.value)}
							sx={{
								...BUTTON,
								justifyContent: 'flex-start',
								gap: '10px',
								height: 38,
								px: '12px',
								fontSize: 13,
								fontWeight: 700,
								...(on ? { borderColor: DESK.danger } : {}),
							}}
						>
							<Box
								aria-hidden="true"
								sx={{
									width: 16,
									height: 16,
									boxSizing: 'border-box',
									borderRadius: '50%',
									border: on ? `5px solid ${DESK.danger}` : `2px solid ${DESK.faint}`,
								}}
							/>
							{option.label}
						</Box>
					)
				})}
			</Box>

			{kind === 'doctor' && upcoming > 0 && (
				<Box
					component="label"
					sx={{ display: 'flex', gap: '8px', mt: '10px', fontSize: 13, cursor: 'pointer' }}
				>
					<Checkbox
						size="small"
						checked={cancelToo}
						onChange={(event) => setCancelToo(event.target.checked)}
						sx={{ p: 0, alignSelf: 'flex-start' }}
					/>
					<span>
						Also cancel their <b>{upcoming} upcoming</b> {upcoming === 1 ? 'consult' : 'consults'} and tell
						the patients. Reactivating does not bring them back.
					</span>
				</Box>
			)}

			<Box sx={{ fontSize: 12, color: DESK.muted, mt: '10px' }}>{WHAT_HAPPENS[kind]}</Box>

			<Box sx={{ display: 'flex', gap: '8px', mt: '10px' }}>
				<Box
					component="button"
					type="button"
					disabled={busy}
					onClick={close}
					sx={{ ...WIDE, width: 'auto', px: '14px' }}
				>
					Not now
				</Box>
				<Box
					component="button"
					type="button"
					disabled={busy || !reason}
					onClick={() => void suspend()}
					sx={{
						...WIDE,
						width: 'auto',
						px: '14px',
						bgcolor: DESK.danger,
						borderColor: DESK.danger,
						color: DESK.raised,
						'&:disabled': { opacity: 0.55 },
					}}
				>
					{suspendLabel}
				</Box>
			</Box>
		</Box>
	)

	const suspendButton = account.suspended ? (
		<Box
			component="button"
			type="button"
			disabled={busy}
			onClick={() => setReactivating(true)}
			sx={{ ...button, borderColor: DESK.primary, color: DESK.primary }}
		>
			{liftLabel}
		</Box>
	) : (
		<Box
			component="button"
			type="button"
			disabled={busy}
			aria-expanded={open}
			onClick={() => setOpen(true)}
			sx={{ ...button, borderColor: DESK.dangerLine, color: DESK.danger }}
		>
			{suspendLabel}
		</Box>
	)

	const resetButton = (
		<Box component="button" type="button" disabled={busy} onClick={() => void resetCode()} sx={button}>
			Reset sign-in code
		</Box>
	)

	const dialog = (
		<DeskDialog
			open={reactivating}
			title={`${liftLabel} ${name}?`}
			body={
				patient
					? 'They can use the account again.'
					: 'They can take bookings again. Consults or visits that were cancelled or given to others are not brought back.'
			}
			okLabel={liftLabel}
			busy={busy}
			onClose={() => setReactivating(false)}
			onOk={() => void reactivate()}
		/>
	)

	const logged = 'Every action is saved in the admin activity log with your name.'

	if (patient) {
		return (
			<SectionCard title="Account" caps>
				<Box sx={{ fontSize: 14 }}>
					Support can’t see medical records or prescriptions. Ask the user to share them from the app if a
					doctor needs them.
				</Box>
				{banner}
				{form}
				<Box sx={{ display: 'flex', flexWrap: 'wrap', gap: '8px' }}>
					{resetButton}
					{suspendButton}
				</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>{logged}</Box>
				{dialog}
			</SectionCard>
		)
	}

	return (
		<Box
			component="aside"
			aria-label="Actions"
			sx={{ ...CARD, boxShadow: RAISED, p: '18px', display: 'flex', flexDirection: 'column', gap: '14px' }}
		>
			{banner}
			{form}
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
				<Box sx={CAPS}>ACTIONS</Box>
				{suspendButton}
				{resetButton}
				<Box sx={{ fontSize: 12, color: DESK.muted }}>{logged}</Box>
			</Box>
			{dialog}
		</Box>
	)
}
