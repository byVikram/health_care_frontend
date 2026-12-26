// src/features/admin/ancillary-visits/RescheduleVisitDialog.tsx
//
// Support moves a visit. A provider who had accepted it is released and it is offered again.
import { Box } from '@mui/material'
import { useState } from 'react'
import { toast } from 'react-toastify'
import DeskDialog from '../../../components/common/Modal/DeskDialog'
import { DESK } from '../../../styles/deskTokens'
import { dateKey } from '../appointments/appointmentFormat'
import { rescheduleVisit } from './careVisitsService'
import type { VisitDetail } from './types'

/** The server takes visits from today to 13 days ahead. */
const WINDOW_DAYS = 13

const field = {
	boxSizing: 'border-box',
	width: '100%',
	height: 42,
	px: '12px',
	borderRadius: '10px',
	border: `1px solid ${DESK.lineStrong}`,
	fontFamily: 'inherit',
	fontSize: 15,
	color: DESK.ink,
} as const

interface RescheduleVisitDialogProps {
	/** The visit to move; null closes the window. */
	visit: VisitDetail | null
	onClose: () => void
	onDone: () => void
}

function Form({ visit, onClose, onDone }: RescheduleVisitDialogProps & { visit: VisitDetail }) {
	const [date, setDate] = useState(visit.date ?? dateKey(new Date()))
	const [time, setTime] = useState(visit.start_time?.slice(0, 5) ?? '')
	const [busy, setBusy] = useState(false)
	const last = new Date()
	last.setDate(last.getDate() + WINDOW_DAYS)
	const unchanged = date === visit.date && time === visit.start_time?.slice(0, 5)

	const save = async () => {
		setBusy(true)
		try {
			const result = await rescheduleVisit(visit.visit_id, { date, start_time: time })
			toast.success(result.released ? 'Visit moved and offered to providers again.' : 'Visit moved.')
			onDone()
		} catch {
			// the request layer has already shown the server's reason
		} finally {
			setBusy(false)
		}
	}

	return (
		<DeskDialog
			open
			title="Move this visit"
			sub={`${visit.service} · ${visit.patient_name}`}
			okLabel="Move visit"
			busy={busy}
			okDisabled={!date || !time || unchanged}
			onClose={onClose}
			onOk={() => void save()}
		>
			<Box sx={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
				<Box component="label" sx={{ fontSize: 13, fontWeight: 600, color: DESK.inkSoft }}>
					Date
					<Box
						component="input"
						type="date"
						value={date}
						min={dateKey(new Date())}
						max={dateKey(last)}
						onChange={(e: React.ChangeEvent<HTMLInputElement>) => setDate(e.target.value)}
						sx={{ ...field, mt: '6px' }}
					/>
				</Box>
				<Box component="label" sx={{ fontSize: 13, fontWeight: 600, color: DESK.inkSoft }}>
					Start time
					<Box
						component="input"
						type="time"
						value={time}
						step={900}
						onChange={(e: React.ChangeEvent<HTMLInputElement>) => setTime(e.target.value)}
						sx={{ ...field, mt: '6px' }}
					/>
				</Box>
			</Box>
			<Box
				sx={{
					p: '12px 14px',
					borderRadius: '12px',
					bgcolor: DESK.primaryTint,
					fontSize: 14,
					color: DESK.inkSoft,
				}}
			>
				{visit.provider_name
					? `${visit.provider_name} will be released from this visit and told. It is then offered to providers for the new time, and this does not count as their cancellation.`
					: 'The visit moves to the new time and is offered to providers as usual.'}{' '}
				The patient is told.
			</Box>
		</DeskDialog>
	)
}

export default function RescheduleVisitDialog(props: RescheduleVisitDialogProps) {
	// remounted for each visit, so the fields start from its own date and time
	return props.visit ? <Form key={props.visit.visit_id} {...props} visit={props.visit} /> : null
}
