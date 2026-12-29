// src/features/referrals/ReferralNotesDialog.tsx
import { useState } from 'react'
import { Box, Typography, Avatar, TextField } from '@mui/material'
import DeskDialog from '../../components/common/Modal/DeskDialog'
import { DESK_ICONS } from '../../styles/deskTokens'
import { createReferral } from '../../services/referralService'
import { toast } from 'react-toastify'

const MAX_NOTES_LENGTH = 500

interface SelectedDoctor {
	id: string
	name: string
	avatar_s3_key: string | null
	specialities: string[]
}

interface Props {
	open: boolean
	onClose: () => void
	/** The appointment being referred (public_id from the API) */
	appointmentId: string
	/** The doctor selected from the favourites list */
	doctor: SelectedDoctor | null
	/** Called after successful referral creation */
	onSuccess: () => void
}

/**
 * Step 2 of the referral flow.
 * Opened after Doctor 1 selects a favourite doctor.
 * Allows entering optional notes before submitting the referral.
 */
export default function ReferralNotesDialog({ open, onClose, appointmentId, doctor, onSuccess }: Props) {
	const [notes, setNotes] = useState('')
	const [submitting, setSubmitting] = useState(false)

	const handleClose = () => {
		if (submitting) return
		setNotes('')
		onClose()
	}

	const handleSubmit = async () => {
		if (!doctor || !appointmentId) return
		setSubmitting(true)
		try {
			await createReferral({
				appointment_id: appointmentId,
				referred_doctor_id: doctor.id,
				notes: notes.trim() || undefined,
			})
			toast.success(`Patient successfully referred to ${doctor.name}`)
			setNotes('')
			onSuccess()
		} catch {
			// Global toast from ApiService interceptor handles the error message.
		} finally {
			setSubmitting(false)
		}
	}

	if (!doctor) return null

	const specialty = doctor.specialities?.[0] ?? 'General Physician'

	return (
		<DeskDialog
			open={open}
			icon={DESK_ICONS.refer}
			title="Refer patient"
			sub={`To ${doctor.name} · ${specialty}`}
			okLabel="Refer"
			busy={submitting}
			okDisabled={!appointmentId || !doctor}
			width={520}
			onClose={handleClose}
			onOk={handleSubmit}
		>
			{/* Selected doctor preview */}
			<Box
				sx={{
					display: 'flex',
					alignItems: 'center',
					gap: 1.5,
					p: 1.5,
					borderRadius: '12px',
					bgcolor: '#f0f9f9',
					border: '1px solid rgba(12,124,124,0.2)',
					mb: 2,
				}}
			>
				<Avatar
					src={doctor.avatar_s3_key ?? undefined}
					alt={doctor.name}
					sx={{
						width: 44,
						height: 44,
						bgcolor: 'primary.main',
						fontSize: 16,
						fontWeight: 700,
						flexShrink: 0,
					}}
				>
					{doctor.name.charAt(0)}
				</Avatar>
				<Box>
					<Typography fontSize={14} fontWeight={700} color="text.primary">
						{doctor.name}
					</Typography>
					<Typography variant="caption" color="text.secondary">
						{specialty}
					</Typography>
				</Box>
			</Box>

			{/* Notes field */}
			<Typography fontSize={13} fontWeight={600} color="text.primary" mb={0.8}>
				Referral Notes{' '}
				<Typography component="span" variant="caption" color="text.secondary">
					(optional)
				</Typography>
			</Typography>
			<TextField
				multiline
				rows={4}
				fullWidth
				placeholder="Add any clinical notes, reason for referral, or special instructions..."
				value={notes}
				onChange={(e) => setNotes(e.target.value.slice(0, MAX_NOTES_LENGTH))}
				disabled={submitting}
				size="small"
				sx={{
					'& .MuiOutlinedInput-root': {
						borderRadius: '12px',
						fontSize: 13,
						bgcolor: 'background.default',
						'& fieldset': { borderColor: 'divider' },
						'&:hover fieldset': { borderColor: 'primary.main' },
						'&.Mui-focused fieldset': { borderColor: 'primary.main' },
					},
				}}
			/>
			<Typography variant="caption" color="text.disabled" sx={{ display: 'block', textAlign: 'right', mt: 0.5 }}>
				{notes.length}/{MAX_NOTES_LENGTH}
			</Typography>
		</DeskDialog>
	)
}
