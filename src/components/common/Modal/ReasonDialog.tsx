// src/components/common/Modal/ReasonDialog.tsx
//
// "Cancel this booking?" / "Decline this request?": a DeskDialog with a reason to pick from a list and, optionally, a note. The page
// makes the call; the dialog only collects the choice. The reason list is the page's (a patient's reasons are not a doctor's).
import { Box } from '@mui/material'
import { useState, type ChangeEvent } from 'react'
import DeskDialog from './DeskDialog'
import ReasonList from './ReasonList'
import { DESK } from '../../../styles/deskTokens'

interface ReasonDialogProps {
	open: boolean
	title: string
	sub?: string
	body?: string
	reasons: readonly string[]
	/** The label above the list. */
	reasonLabel?: string
	/** The confirm button waits for a reason (a doctor's decline). Default: a reason is optional, as in the app's cancel sheet. */
	reasonRequired?: boolean
	/** "Prefer another time? Reschedule instead": a link under the reasons that closes this and starts the reschedule. */
	onReschedule?: () => void
	/** A short line under the list ("The patient sees this and is shown other doctors."). */
	help?: string
	/** Shows a free-text box under the list with this label. */
	noteLabel?: string
	notePlaceholder?: string
	okLabel: string
	cancelLabel?: string
	danger?: boolean
	busy?: boolean
	onClose: () => void
	/** `reason` is the chosen text; `note` is what was typed in the note box (empty when none). */
	onConfirm: (reason: string, note: string) => void
}

const labelSx = { fontSize: 13, fontWeight: 600, color: DESK.inkSoft }

export default function ReasonDialog({
	open,
	title,
	sub,
	body,
	reasons,
	reasonLabel = 'Reason',
	reasonRequired = false,
	onReschedule,
	help,
	noteLabel,
	notePlaceholder,
	okLabel,
	cancelLabel = 'Back',
	danger = false,
	busy = false,
	onClose,
	onConfirm,
}: ReasonDialogProps) {
	const [reason, setReason] = useState('')
	const [note, setNote] = useState('')

	const close = () => {
		setReason('')
		setNote('')
		onClose()
	}

	return (
		<DeskDialog
			open={open}
			title={title}
			sub={sub}
			body={body}
			okLabel={okLabel}
			cancelLabel={cancelLabel}
			danger={danger}
			busy={busy}
			okDisabled={reasonRequired && !reason}
			onClose={close}
			onOk={() => onConfirm(reason, note.trim())}
		>
			<ReasonList
				reasons={reasons}
				value={reason}
				onChange={setReason}
				label={reasonLabel}
				optional={!reasonRequired}
				disabled={busy}
			/>
			{help ? (
				<Box component="span" sx={{ fontSize: 12, color: DESK.muted }}>
					{help}
				</Box>
			) : null}
			{onReschedule ? (
				<Box
					sx={{
						p: '12px 14px',
						borderRadius: '12px',
						bgcolor: DESK.primaryTint,
						fontSize: 14,
						color: DESK.inkSoft,
					}}
				>
					{'Prefer another time? '}
					<Box
						component="button"
						type="button"
						disabled={busy}
						onClick={() => {
							close()
							onReschedule()
						}}
						sx={{
							p: 0,
							border: 0,
							bgcolor: 'transparent',
							font: 'inherit',
							fontWeight: 800,
							color: DESK.primary,
							cursor: 'pointer',
						}}
					>
						Reschedule instead
					</Box>
				</Box>
			) : null}
			{noteLabel ? (
				<Box sx={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
					<Box component="span" sx={labelSx}>
						{noteLabel}
					</Box>
					<Box
						component="textarea"
						rows={3}
						value={note}
						onChange={(e: ChangeEvent<HTMLTextAreaElement>) => setNote(e.target.value)}
						placeholder={notePlaceholder}
						aria-label={noteLabel}
						disabled={busy}
						sx={{
							boxSizing: 'border-box',
							width: '100%',
							p: '10px 12px',
							borderRadius: '10px',
							border: `1px solid ${DESK.line}`,
							fontFamily: 'inherit',
							fontSize: 15,
							lineHeight: '22px',
							color: DESK.ink,
							resize: 'vertical',
						}}
					/>
				</Box>
			) : null}
		</DeskDialog>
	)
}
