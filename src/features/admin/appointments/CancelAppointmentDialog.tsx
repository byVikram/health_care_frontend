// src/features/admin/appointments/CancelAppointmentDialog.tsx
//
// "Cancel this booking": support picks one of the fixed reasons.
import ReasonDialog from '../../../components/common/Modal/ReasonDialog'
import type { CancelReason } from './types'

const REASONS: Record<string, CancelReason> = {
	'Patient asked to cancel': 'patient_asked',
	'The doctor cannot make it': 'provider_unavailable',
	'Booked by mistake or twice': 'booked_by_mistake',
	'Problem in the app': 'app_problem',
	'Other reason': 'other',
}

interface CancelAppointmentDialogProps {
	open: boolean
	/** Which booking: id, doctor and time. */
	sub?: string
	busy?: boolean
	onClose: () => void
	onConfirm: (reason: CancelReason) => void
}

export default function CancelAppointmentDialog({
	open,
	sub,
	busy = false,
	onClose,
	onConfirm,
}: CancelAppointmentDialogProps) {
	return (
		<ReasonDialog
			open={open}
			title="Cancel this booking"
			sub={sub}
			reasons={Object.keys(REASONS)}
			reasonRequired
			help="The patient and the doctor are told in the app. This can’t be undone."
			okLabel="Cancel it"
			cancelLabel="Keep as is"
			danger
			busy={busy}
			onClose={onClose}
			onConfirm={(reason) => onConfirm(REASONS[reason])}
		/>
	)
}
