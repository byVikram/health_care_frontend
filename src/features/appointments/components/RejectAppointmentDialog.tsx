// src/features/appointments/components/RejectAppointmentDialog.tsx
//
// "Reject this appointment?": the shared cancel window (ReasonDialog) with the doctor's, or the patient's, list of reasons. A reason is
// required. The page makes the call.
import ReasonDialog from '../../../components/common/Modal/ReasonDialog'

// Fixed set of reasons a doctor can choose from when rejecting an appointment.
// Kept here (rather than fetched from the backend) since this is a small,
// stable list defined by product requirements.
export const REJECTION_REASONS = [
	'Doctor is unavailable at the requested time.',
	'The requested appointment slot is no longer available.',
	'The appointment request is not suitable for this specialty.',
	'Required medical information is incomplete.',
] as const

export const PATIENT_REJECTION_REASONS = [
	'The rescheduled appointment time does not work for me.',
	'I am no longer available for this appointment.',
	'I no longer need this appointment.',
	'I want to choose a different doctor or hospital.',
] as const

interface RejectAppointmentDialogProps {
	open: boolean
	onCancel: () => void
	onConfirm: (reason: string) => void
	submitting?: boolean
	reasons?: readonly string[]
}

export default function RejectAppointmentDialog({
	open,
	onCancel,
	onConfirm,
	submitting = false,
	reasons = REJECTION_REASONS,
}: RejectAppointmentDialogProps) {
	// Mounted only while open, so every opening starts with nothing chosen.
	if (!open) return null
	return (
		<ReasonDialog
			open
			title="Reject this appointment?"
			body="The patient is told right away."
			reasons={reasons}
			reasonLabel="Select a reason for rejection"
			reasonRequired
			okLabel="Yes, reject"
			cancelLabel="Keep it"
			danger
			busy={submitting}
			onClose={onCancel}
			onConfirm={(reason) => onConfirm(reason)}
		/>
	)
}
