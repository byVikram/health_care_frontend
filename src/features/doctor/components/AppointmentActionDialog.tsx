// src/features/doctor/components/AppointmentActionDialog.tsx
//
// The confirmation that follows a choice in the appointment's "More" menu (AppointmentActionMenu), after the native app's sheet:
//   cancel     a reason, a "patient is notified" note, Keep it / Cancel visit
//   no_show    the patient no-show policy and Keep it / Mark as no-show. The control stays visible but disabled outside the window
//              (from 60 minutes after the start until 2 days after it), with a short hint under it.
// Both are the shared cancel window (DeskDialog, destructive look). The dialog only collects the choice; the page makes the calls.

import { useState } from 'react'
import { Box } from '@mui/material'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import DialogNotice from '../../../components/common/DialogNotice/DialogNotice'
import ReasonList from '../../../components/common/Modal/ReasonList'
import { DESK } from '../../../styles/deskTokens'
import { CANCEL_REASONS } from '../appointmentRules'

export type ActionMode = 'cancel' | 'no_show'

interface Props {
	open: boolean
	mode: ActionMode
	patientName: string
	/** "Today, 5:30 PM · In-clinic" */
	slotLabel: string
	/** The no-show window is open. */
	noShowCanMark: boolean
	/** Why it is not open ("Can be marked 1 hour after the start"); shown under the disabled control. */
	noShowHint: string
	busy?: boolean
	onClose: () => void
	onConfirmCancel: (reason: string) => void
	onConfirmNoShow: () => void
}

function Body({
	mode,
	patientName,
	slotLabel,
	noShowCanMark,
	noShowHint,
	busy = false,
	onClose,
	onConfirmCancel,
	onConfirmNoShow,
}: Omit<Props, 'open'>) {
	const [reason, setReason] = useState('')
	const cancelling = mode === 'cancel'

	return (
		<DeskDialog
			open
			variant="destructive"
			tone={cancelling ? 'danger' : 'warning'}
			danger
			title={cancelling ? 'Cancel this appointment?' : 'Mark as no-show?'}
			sub={`${patientName} · ${slotLabel}`}
			okLabel={cancelling ? 'Cancel visit' : 'Mark as no-show'}
			cancelLabel="Keep it"
			busy={busy}
			okDisabled={cancelling ? !reason : !noShowCanMark}
			onClose={onClose}
			onOk={() => (cancelling ? onConfirmCancel(reason) : onConfirmNoShow())}
		>
			{cancelling ? (
				<>
					<DialogNotice>{patientName} is notified right away.</DialogNotice>
					<ReasonList reasons={CANCEL_REASONS} value={reason} onChange={setReason} disabled={busy} />
				</>
			) : (
				<>
					<DialogNotice tone="warning">
						{patientName} is emailed and can reply once with a reason. Missed appointments the patient
						cannot explain count towards pausing their online booking.
					</DialogNotice>
					{!noShowCanMark && !!noShowHint ? (
						<Box sx={{ fontSize: 13, fontWeight: 800, color: DESK.muted }}>{noShowHint}</Box>
					) : null}
				</>
			)}
		</DeskDialog>
	)
}

// The body is only mounted while the dialog is open, so every opening starts with nothing chosen.
export default function AppointmentActionDialog({ open, ...body }: Props) {
	return open ? <Body {...body} /> : null
}
