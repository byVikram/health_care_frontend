// src/features/doctor/components/AskPatientRescheduleDialog.tsx
//
// A doctor does not pick a new slot when rescheduling: they ask the PATIENT to choose one (as in the native app). This is the
// confirmation for that ("Ask the patient to reschedule?"): what will happen, an optional reason for the patient, Back / Confirm.
// The page makes the call and closes it.

import { useState, type ChangeEvent } from 'react'
import { Box } from '@mui/material'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import { DESK, DESK_ICONS } from '../../../styles/deskTokens'
import { RESCHEDULE_REASON_MAX_LENGTH } from '../../../services/appointmentService'

interface Props {
	open: boolean
	patientName: string
	/** "Today, 5:30 PM · In-clinic": the slot being given up. */
	slotLabel: string
	busy?: boolean
	onClose: () => void
	/** The reason is trimmed; '' when empty. */
	onConfirm: (reason: string) => void
}

function Body({ patientName, slotLabel, busy = false, onClose, onConfirm }: Omit<Props, 'open'>) {
	const [reason, setReason] = useState('')

	return (
		<DeskDialog
			open
			icon={DESK_ICONS.calendar}
			title="Ask the patient to reschedule?"
			sub={`${patientName} · ${slotLabel}`}
			body="They will be emailed and asked to choose a new time. You will be asked to confirm the time they pick."
			okLabel="Confirm"
			cancelLabel="Back"
			busy={busy}
			onClose={onClose}
			onOk={() => onConfirm(reason.trim())}
		>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
				<Box component="span" sx={{ fontSize: 14, fontWeight: 800, color: DESK.ink }}>
					Reason for the patient
					<Box component="span" sx={{ fontWeight: 400, color: DESK.muted }}>
						{' (optional)'}
					</Box>
				</Box>
				<Box
					component="textarea"
					rows={3}
					value={reason}
					onChange={(e: ChangeEvent<HTMLTextAreaElement>) =>
						setReason(e.target.value.slice(0, RESCHEDULE_REASON_MAX_LENGTH))
					}
					placeholder="A short explanation, e.g. I'm unavailable at this time"
					aria-label="Reason for the patient"
					disabled={busy}
					maxLength={RESCHEDULE_REASON_MAX_LENGTH}
					sx={{
						boxSizing: 'border-box',
						width: '100%',
						p: '10px 14px',
						borderRadius: '12px',
						border: `1px solid ${DESK.lineStrong}`,
						bgcolor: DESK.page,
						fontFamily: 'inherit',
						fontSize: 14,
						lineHeight: '21px',
						color: DESK.ink,
						resize: 'vertical',
						'&::placeholder': { color: DESK.faint },
						'&:focus': { outline: 'none', borderColor: DESK.primary, bgcolor: DESK.raised },
					}}
				/>
				<Box sx={{ fontSize: 12, color: DESK.muted, textAlign: 'right' }}>
					{reason.length}/{RESCHEDULE_REASON_MAX_LENGTH}
				</Box>
			</Box>
		</DeskDialog>
	)
}

// The body is only mounted while the dialog is open, so every opening starts with an empty reason.
export default function AskPatientRescheduleDialog({ open, ...body }: Props) {
	return open ? <Body {...body} /> : null
}
