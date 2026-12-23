// src/features/doctor/profile/components/BlockedTimeConfirmDialog.tsx
//
// Shown before a leave, a break or changed hours is saved, when bookings fall inside the time that gets blocked: the accepted appointments and
// the booking requests that will be cancelled. The patients are notified. The doctor confirms or goes back; nothing is cancelled before that.
import { Box, Dialog } from '@mui/material'
import dayjs from 'dayjs'
import DeskButton from '../../../../components/common/Button/DeskButton'
import { DESK } from '../../../../styles/deskTokens'
import type { SlotOverridePreview, SlotOverridePreviewItem } from '../../doctorService'
import { formatTime } from '../availabilityOverrides'

interface BlockedTimeConfirmDialogProps {
	open: boolean
	/** YYYY-MM-DD; null when the lists cover several dates (each row then shows its own). */
	date: string | null
	preview: SlotOverridePreview | null
	busy: boolean
	onClose: () => void
	onConfirm: () => void
}

function BookingList({
	title,
	note,
	items,
	showDates,
}: {
	title: string
	note: string
	items: SlotOverridePreviewItem[]
	showDates: boolean
}) {
	if (items.length === 0) return null
	return (
		<Box sx={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
			<Box>
				<Box sx={{ fontSize: 14, fontWeight: 800 }}>
					{title} ({items.length})
				</Box>
				<Box sx={{ fontSize: 12, color: DESK.muted }}>{note}</Box>
			</Box>
			<Box
				component="ul"
				sx={{
					m: 0,
					p: 0,
					listStyle: 'none',
					border: `1px solid ${DESK.line}`,
					borderRadius: '12px',
					overflow: 'hidden',
					maxHeight: 180,
					overflowY: 'auto',
				}}
			>
				{items.map((item) => (
					<Box
						component="li"
						key={item.id}
						sx={{
							display: 'flex',
							justifyContent: 'space-between',
							gap: '12px',
							p: '10px 14px',
							fontSize: 13,
							borderBottom: `1px solid ${DESK.lineSoft}`,
							'&:last-child': { borderBottom: 'none' },
						}}
					>
						<Box component="span" sx={{ fontWeight: 700 }}>
							{item.patient_name ?? 'Patient'}
						</Box>
						<Box component="span" sx={{ color: DESK.muted, whiteSpace: 'nowrap' }}>
							{showDates ? `${dayjs(item.date).format('D MMM')}, ` : ''}
							{formatTime(item.start_time)} – {formatTime(item.end_time)}
						</Box>
					</Box>
				))}
			</Box>
		</Box>
	)
}

export default function BlockedTimeConfirmDialog({
	open,
	date,
	preview,
	busy,
	onClose,
	onConfirm,
}: BlockedTimeConfirmDialogProps) {
	// patients who have already checked in are never cancelled: when they are the only ones, the dialog is a heads-up
	const cancelling = (preview?.accepted.length ?? 0) + (preview?.requests.length ?? 0) > 0
	const dateText = date ? dayjs(date).format('dddd, D MMMM') : 'these dates'
	const showDates = date === null
	return (
		<Dialog
			open={open}
			onClose={busy ? undefined : onClose}
			maxWidth="sm"
			fullWidth
			slotProps={{ paper: { sx: { borderRadius: '20px', boxShadow: '0 24px 64px rgba(0,0,0,0.12)' } } }}
		>
			<Box sx={{ display: 'flex', flexDirection: 'column', gap: '16px', p: '28px' }}>
				<Box>
					<Box sx={{ fontSize: 20, fontWeight: 800 }}>
						{cancelling ? 'These bookings will be cancelled' : 'A patient has already checked in'}
					</Box>
					<Box sx={{ fontSize: 13, color: DESK.muted, mt: '4px' }}>
						{cancelling
							? `You are not available on ${dateText} at these times. Saving cancels them, and each patient is notified.`
							: `You are not available on ${dateText} at these times, but the patient below is already at the clinic. Nothing is cancelled.`}
					</Box>
				</Box>
				<BookingList
					title="Accepted appointments"
					note="Already confirmed. They will be cancelled."
					items={preview?.accepted ?? []}
					showDates={showDates}
				/>
				<BookingList
					title="Booking requests"
					note="Not confirmed yet. They will be cancelled too, so the patient can book another time."
					items={preview?.requests ?? []}
					showDates={showDates}
				/>
				<BookingList
					title="Already checked in"
					note="At the clinic now, so not cancelled. Please see them, or cancel the visit yourself."
					items={preview?.checked_in ?? []}
					showDates={showDates}
				/>
				<Box sx={{ display: 'flex', justifyContent: 'flex-end', gap: '8px' }}>
					<DeskButton label="Go back" kind="secondary" fullWidth={false} disabled={busy} onClick={onClose} />
					<DeskButton
						label={cancelling ? 'Cancel bookings and save' : 'Save'}
						kind={cancelling ? 'danger' : 'primary'}
						fullWidth={false}
						loading={busy}
						onClick={onConfirm}
					/>
				</Box>
			</Box>
		</Dialog>
	)
}
